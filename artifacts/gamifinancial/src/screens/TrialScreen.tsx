import { useEffect, useRef, useState, type ReactNode } from "react";
import { TrialTracking, TrackingError } from "../services/trialTracking";
import {
  STORY_BUILD,
  beginStory,
  chooseStory,
  continueStory,
  controlCard,
  feedback,
  previewAfter,
  storyCard,
} from "../../../../lib/trial-story.mjs";
import { STUDY_PRE_RESPONDER_URL } from "../../../../lib/trial-forms.mjs";
import { getCharacter } from "../data/characters";
import type {
  TrialSession,
  TrialState,
} from "../../../../lib/trial-protocol.mjs";
import { STAT_META, type StatKey } from "../data/kingdomStats";
import "./trial.css";

const studySurvey = (() => {
  try {
    const u = new URL(import.meta.env.VITE_TRIAL_SURVEY_URL ?? "");
    return u.protocol === "https:" &&
      [
        "docs.google.com",
        "forms.gle",
        "www.surveymonkey.com",
        "surveymonkey.com",
      ].includes(u.hostname)
      ? u.href
      : "";
  } catch {
    return "";
  }
})();
const messages: Record<string, string> = {
  invalid_invitation:
    "This invitation is not valid. Please contact the researcher.",
  participation_not_cleared:
    "Your eligibility form answers mean this invitation cannot be used. If this is a mistake, contact the researcher.",
  study_not_open: "The study is not open to participants yet.",
  build_mismatch:
    "This invitation belongs to a different build. Contact the researcher before continuing.",
  survey_confirmation_required:
    "Your first response form must be verified by the researcher before replay is available.",
  time_limit_reached:
    "The ten-minute allowance has ended. Your recorded progress is saved.",
  story_transition_mismatch:
    "The saved story and this request do not match. Stop here and contact the researcher; do not start another attempt.",
  event_sequence_conflict:
    "Another session may have changed this attempt. Close other trial tabs and contact the researcher.",
};

export default function TrialScreen() {
  const [token, setToken] = useState("");
  const [locked, setLocked] = useState(false);
  const [nickname, setNickname] = useState("");
  const [consent, setConsent] = useState({ age: false, info: false, record: false });
  const [session, setSession] = useState<TrialSession | null>(null);
  const survey = session?.is_test
    ? "https://docs.google.com/forms/d/e/1FAIpQLSfvbviIR2E5i3a-nvhxHXEhj5sYjPhGyiw1Iu7egijZa3LqiQ/viewform"
    : studySurvey;
  const [state, setState] = useState<TrialState | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(600);
  const [deltas, setDeltas] = useState<Record<string, number>>({});
  /** Numbers as they were on the last decision screen; changes are shown against them. */
  const baseline = useRef<{
    tiles: Record<string, number>;
    received: string[];
  } | null>(null);
  /** Money that arrived in the wallet since the last decision, shown separately. */
  const [arrivals, setArrivals] = useState<{ label: string; amount: number }[]>(
    [],
  );
  const tracker = useRef<TrialTracking | null>(null);
  const working = useRef(false);
  const visibilityPending = useRef(false);
  useEffect(() => {
    // A newly pasted invitation can change only the fragment of this same route.
    // Reload once so it is validated and claimed as a fresh invitation context.
    const changed = () => {
      if (new URLSearchParams(location.hash.slice(1)).has("invite"))
        location.reload();
    };
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  useEffect(() => {
    try {
      const incoming = new URLSearchParams(location.hash.slice(1)).get(
        "invite",
      );
      if (incoming) {
        history.replaceState(null, "", location.pathname + location.search);
        if (!/^[A-Za-z0-9_-]{43}$/.test(incoming))
          throw new Error("invalid_invitation");
        sessionStorage.setItem("gamifinancial:trial:invitation", incoming);
      }
      const value =
        incoming ?? sessionStorage.getItem("gamifinancial:trial:invitation");
      if (!value) {
        setError(
          "Open the personal trial link supplied by the researcher. Normal game links do not start tracking.",
        );
        return;
      }
      setToken(value);
    } catch {
      setError(
        "This trial needs browser storage enabled and a valid invitation link.",
      );
    }
  }, []);
  useEffect(() => {
    if (!token) return;
    let closed = false;
    let release: (() => void) | undefined;
    if (!navigator.locks) {
      setError(
        "Please use a current desktop Chrome or Edge browser for this trial.",
      );
      return;
    }
    void (async () => {
      const hash = Array.from(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(token),
          ),
        ),
        (n) => n.toString(16).padStart(2, "0"),
      ).join("");
      if (closed) return;
      await navigator.locks.request(
        "gamifinancial-trial-" + hash,
        { ifAvailable: true },
        async (lock) => {
          if (closed) return;
          if (!lock) {
            setError(
              "This trial is already open in another tab. Close that tab, then reload this one.",
            );
            return;
          }
          setLocked(true);
          await new Promise<void>((resolve) => {
            release = resolve;
          });
        },
      );
    })().catch(() =>
      setError(
        "Unable to protect the trial session. Please reload or contact the researcher.",
      ),
    );
    return () => {
      closed = true;
      release?.();
    };
  }, [token]);
  const refresh = () => {
    if (!tracker.current) return;
    try {
      const snap = tracker.current.snapshot;
      setSession(snap.session);
      setState(snap.session.checkpoint);
      setSeconds(Math.ceil(tracker.current.remainingMs / 1000));
    } catch {
      /* Not started yet. */
    }
  };
  const run = async (action: () => Promise<unknown>) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(
        e instanceof TrackingError
          ? (messages[e.code] ??
              `Progress has not advanced. Save status: ${e.code}. Retry the save or contact the researcher.`)
          : "The save could not be confirmed. Keep this tab open and retry when connected.",
      );
    } finally {
      if (visibilityPending.current && tracker.current) {
        visibilityPending.current = false;
        try {
          await tracker.current.visibility(
            document.visibilityState === "visible" ? "visible" : "hidden",
          );
        } catch {
          setError(
            "The latest save could not be confirmed. Retry before continuing.",
          );
        }
      }
      refresh();
      working.current = false;
      setBusy(false);
    }
  };
  useEffect(() => {
    if (!session || session.ended) return;
    const timer = window.setInterval(() => {
      if (!tracker.current || working.current) return;
      const left = tracker.current.remainingMs;
      setSeconds(Math.ceil(left / 1000));
      if (!left) void run(() => tracker.current!.stop("time_limit"));
    }, 1000);
    const visible = () => {
      if (working.current) {
        visibilityPending.current = true;
        return;
      }
      void run(() =>
        tracker.current!.visibility(
          document.visibilityState === "visible" ? "visible" : "hidden",
        ),
      );
    };
    document.addEventListener("visibilitychange", visible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [session?.session_id, session?.ended]);
  useEffect(() => {
    // A new attempt (e.g. an optional replay) starts without carried-over changes.
    baseline.current = null;
    setDeltas({});
    setArrivals([]);
  }, [session?.session_id]);
  useEffect(() => {
    // Show the change caused by the last choice on its result screen. Comparing with
    // the decision-screen baseline (not the previous render) keeps the changes
    // visible when the page refreshes its saved state, e.g. after switching tabs.
    if (!state) return;
    const now: Record<string, number> = Object.fromEntries(
      tiles(state).map((b) => [b.key, b.value]),
    );
    const received = state.receipts
      .filter((r) => r.status === "received")
      .map((r) => r.id);
    if (state.screen === "decision") {
      baseline.current = { tiles: now, received };
      setDeltas({});
      setArrivals([]);
      return;
    }
    const base = baseline.current;
    setDeltas(
      base
        ? Object.fromEntries(
            Object.keys(now).map((k) => [
              k,
              now[k] - (base.tiles[k] ?? now[k]),
            ]),
          )
        : {},
    );
    setArrivals(
      base
        ? state.receipts
            .filter(
              (r) => r.status === "received" && !base.received.includes(r.id),
            )
            .map((r) => ({ label: receiptName(r.id), amount: r.amount }))
        : [],
    );
  }, [state]);
  const start = async (replay = false) => {
    if (!tracker.current)
      tracker.current = new TrialTracking(token, localStorage);
    const t = tracker.current;
    const attemptKey = "gamifinancial:trial:attempt:" + token;
    const attempt = replay
      ? "replay"
      : sessionStorage.getItem(attemptKey) === "replay"
        ? "replay"
        : "first";
    if (replay) t.allowNewReplayRequest();
    const opened = await t.open(nickname, attempt);
    sessionStorage.setItem(attemptKey, attempt);
    if (opened.session.build_version !== STORY_BUILD)
      throw new TrackingError("build_mismatch");
    if (!opened.session.ended && !opened.session.checkpoint) {
      const init = beginStory(opened.session.condition);
      await t.record(init.events, init.state);
    }
  };
  const accept = async (id: string) => {
    if (!session || !state) return;
    const result = chooseStory(
      session.condition,
      state,
      id,
      crypto.randomUUID(),
    );
    await tracker.current!.record(result.events, result.state);
  };
  const next = async () => {
    const result = continueStory(session!.condition, state!);
    await tracker.current!.record(result.events, result.state);
  };
  const retry = async () => {
    if (!tracker.current || !session) {
      await start();
      return;
    }
    await tracker.current.flush();
    if (
      !tracker.current.snapshot.session.ended &&
      !tracker.current.snapshot.session.checkpoint
    ) {
      const init = beginStory(session.condition);
      await tracker.current.record(init.events, init.state);
    }
    if (!tracker.current.remainingMs) await tracker.current.stop("time_limit");
  };
  const card =
    session && state?.screen === "decision" && !session.ended
      ? storyCard(session.condition, state)
      : null;
  const pending =
    session && tracker.current
      ? tracker.current.snapshot.queue.length > 0
      : false;
  const disabled = busy || pending || !locked || seconds <= 0;
  return (
    <main className="trial">
      <div className="trial-wrap">
        <header className="trial-hero">
          <div className="trial-castle" aria-hidden="true">
            🏰
          </div>
          <p className="trial-kicker">
            GamiFynancial · Money Kingdom · Research trial · Ages 18–20
          </p>
          <h1>Money Kingdom</h1>
          <p>
            A short, fictional story about everyday money decisions, narrated
            by Magnus, your Royal Advisor.
          </p>
        </header>
        {!session && (
          <section>
            <Advisor>
              Welcome, ruler. I am Magnus, your Royal Advisor. I will be at
              your side for every choice in this story.
            </Advisor>
            <h2>Before you begin</h2>
            <p>
              There are two versions of this story, A and B. Your personal link
              is assigned to one of them, and you play only that version. Your
              code and version are shown at the top once you start.
            </p>
            <p>
              Use a desktop or laptop. Work independently, choose freely, and
              play your assigned story once until it ends or ten minutes pass.
              The timer continues while you are away from this tab.
            </p>
            <p>
              Your accepted choices, balances where defined, timing, and
              completion status are recorded under your participant code. No
              screen recording is used. You can stop at any time. After the
              story, complete the response form before requesting a replay.
            </p>
            <fieldset className="trial-consent">
              <legend>Before you start, please confirm</legend>
              <label>
                <input
                  type="checkbox"
                  checked={consent.age}
                  onChange={(e) => setConsent({ ...consent, age: e.target.checked })}
                />
                <span>
                  I am aged 18–20, can read English, and have not played or
                  helped build this game before.
                </span>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={consent.info}
                  onChange={(e) => setConsent({ ...consent, info: e.target.checked })}
                />
                <span>
                  I have read the{" "}
                  <a href={STUDY_PRE_RESPONDER_URL} target="_blank" rel="noreferrer">
                    participant information
                  </a>{" "}
                  and filled in the eligibility form, and I agree to take part.
                </span>
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={consent.record}
                  onChange={(e) => setConsent({ ...consent, record: e.target.checked })}
                />
                <span>
                  I agree that my coded choices and timing are recorded as
                  described there.
                </span>
              </label>
            </fieldset>
            <label htmlFor="trial-nickname">
              Player nickname · use a made-up name, not your full name or email
            </label>
            <input
              id="trial-nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              minLength={2}
              maxLength={30}
              autoComplete="off"
            />
            <button
              disabled={
                !locked ||
                busy ||
                !(consent.age && consent.info && consent.record) ||
                nickname.trim().length < 2 ||
                /[@\r\n]/.test(nickname)
              }
              onClick={() => void run(() => start())}
            >
              Start or resume assigned story
            </button>
          </section>
        )}
        {session && (
          <div className="trial-session">
            <span className="trial-id">
              <span className="trial-badge">
                Code <strong>{session.participant_id}</strong>
              </span>
              <span className="trial-badge">
                Version <strong>{session.condition}</strong>
              </span>
              {session.is_test ? (
                <span className="trial-small">Researcher test</span>
              ) : null}
            </span>
            <span>
              {session.ended
                ? "Session ended"
                : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} remaining`}
            </span>
          </div>
        )}
        {error && (
          <section role="alert" className="trial-error">
            <p>{error}</p>
            {locked && error !== messages.survey_confirmation_required && (
              <button
                disabled={busy || !nickname.trim()}
                onClick={() => void run(retry)}
              >
                Retry save / resume
              </button>
            )}
          </section>
        )}
        {session && state && session.condition === "B" && (
          <section aria-label="Financial position">
            <div className="trial-balances">
              {tiles(state).map((b) => (
                <Tile
                  key={b.key}
                  tile={b}
                  delta={deltas[b.key]}
                  arrivals={b.key === "cash" ? arrivals : undefined}
                />
              ))}
            </div>
            <ul className="trial-legend">
              <li>
                <strong>Wallet:</strong> cash you can spend now
              </li>
              <li>
                <strong>Savings:</strong> money set aside for emergencies
              </li>
              <li>
                <strong>You owe:</strong> the total of the payments listed below
              </li>
              <li>
                <strong>Money on the way:</strong> cannot be spent until it
                arrives
              </li>
              <li>All amounts are in coins. ▲ ▼ show the change from your last choice.</li>
            </ul>
            {state.receipts.length > 0 && (
              <>
                <h3>Money coming in</h3>
                <ul>
                  {state.receipts.map((r) => (
                    <li key={r.id}>
                      {receiptName(r.id)}
                      : {r.amount} ·{" "}
                      {r.due_stage === "recovery" ? "day 14" : "day 10"} ·{" "}
                      {r.status}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {state.payments.some((p) => p.status === "pending") && (
              <>
                <h3>What you owe</h3>
                <ul>
                  {state.payments
                    .filter((p) => p.status === "pending")
                    .map((p) => (
                      <li key={p.id}>
                        {paymentName(p.id)}: {p.amount} ·{" "}
                        {p.due_stage === "after_story"
                          ? "due day 90, after the story"
                          : p.due_stage}
                      </li>
                    ))}
                </ul>
              </>
            )}
          </section>
        )}
        {session && state?.kingdom_stats && (
          <section>
            <h2>Kingdom scores</h2>
            <ul className="trial-legend">
              <li>Game scores out of 100, not coins</li>
              <li>Each choice moves some scores up or down</li>
              <li>▲ ▼ show the change from your last choice</li>
            </ul>
            <div className="trial-balances trial-kingdom">
              {tiles(state).map((b) => (
                <Tile key={b.key} tile={b} delta={deltas[b.key]} />
              ))}
            </div>
          </section>
        )}
        {card && (
          <section className="trial-card">
            {session!.condition === "A" ? (
              <Speaker id={controlCard(state!.stage).speaker ?? ""} />
            ) : (
              <Advisor />
            )}
            <div className="trial-icon" aria-hidden="true">
              {cardIcon(session!.condition, state!)}
            </div>
            <h2>{card.title}</h2>
            <p>{card.text}</p>
            <div className="trial-options">
              {card.options.map((o) => (
                <button
                  key={o.id}
                  disabled={disabled}
                  onClick={() => void run(() => accept(o.id))}
                >
                  <strong>{o.label}</strong>
                  <span>{o.detail}</span>
                  {session!.condition === "B" && (
                    <AfterLine state={state!} choiceId={o.id} />
                  )}
                </button>
              ))}
            </div>
          </section>
        )}
        {session?.ended && state && (
          <EndBanner condition={session.condition} state={state} />
        )}
        {state && session && state.screen !== "decision" && (
          <section>
            <Advisor />
            <h2>{session.ended ? "Your choices in review" : "What happened"}</h2>
            {feedback(session.condition, state).map((line, i) => (
              <p key={i}>{line}</p>
            ))}
            {!session.ended && (
              <button disabled={disabled} onClick={() => void run(next)}>
                Continue
              </button>
            )}
          </section>
        )}
        {session && !session.ended && (
          <button
            className="trial-stop"
            disabled={busy}
            onClick={() =>
              void run(() => tracker.current!.stop("explicit_stop"))
            }
          >
            Stop session
          </button>
        )}
        {session?.ended && (
          <section>
            {session.condition === "B" && state && (
              <>
                <h2>How you did</h2>
                <ul className="trial-benchmark">
                {benchmark(state).map((b, i) => (
                  <li key={i} className={b.ok ? "ok" : "warn"}>
                    {b.ok ? "✅ " : "⚠️ "}
                    {b.text}
                  </li>
                  ))}
                </ul>
              </>
            )}
            <h2>Next: your response form</h2>
            <p className="trial-playtime">
              You played for about{" "}
              <strong>{formatDuration(session.elapsed_ms)}</strong> (from start
              to finish).
            </p>
            <p className="trial-answer-key">
              In the form, select code <strong>{session.participant_id}</strong>{" "}
              and version <strong>{session.condition}</strong>.
            </p>
            <p>
              {session.terminal_status === "completed"
                ? "Your assigned story is complete."
                : session.terminal_status === "timed_out"
                  ? "The ten-minute allowance has ended."
                  : "Your session has ended."}{" "}
              Please answer the form before any replay.
            </p>
            {survey ? (
              <a
                href={survey}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => {
                  if (busy || pending) {
                    e.preventDefault();
                    return;
                  }
                  void run(() => tracker.current!.formOpened());
                }}
              >
                Open response form
              </a>
            ) : (
              <p>
                The response form is not connected yet. Researcher testing only;
                contact the researcher for the next step.
              </p>
            )}
            <p className="trial-small">
              Session reference: {session.session_id}. The researcher matches
              this automatically; you do not need to type it.
            </p>
            {session.replay_available ? (
              <button
                disabled={busy || pending}
                onClick={() => void run(() => start(true))}
              >
                Play again (optional)
              </button>
            ) : (
              <p className="trial-small">
                Optional replay: after the researcher checks your response
                form, open this same link again and a "Play again" button will
                appear here. You do not need to replay to finish.
              </p>
            )}
          </section>
        )}
        <footer>
          {busy
            ? "Saving…"
            : pending
              ? "Save pending — retry before continuing"
              : session
                ? "Last action saved"
                : "Invitation required"}{" "}
          · Build {STORY_BUILD}
        </footer>
      </div>
    </main>
  );
}

type TileData = {
  key: string;
  label: string;
  value: number;
  /** null = no change marker (the amount itself already shows what is on the way). */
  goodUp: boolean | null;
};

/** Shared narrator chip (identical in both versions). */
function Advisor({ children }: { children?: ReactNode }) {
  return (
    <div className={children ? "trial-advisor trial-advisor-intro" : "trial-advisor"}>
      <span className="trial-advisor-face" aria-hidden="true">
        🧙‍♂️
      </span>
      <span>
        <span className="trial-advisor-name">Magnus · Royal Advisor</span>
        {children ? <span className="trial-advisor-text">{children}</span> : null}
      </span>
    </div>
  );
}

/** Version A cards keep the speaker from the original game (The Boss, Wise Grandma). */
function Speaker({ id }: { id: string }) {
  const c = getCharacter(id);
  return (
    <div className="trial-advisor">
      <span className="trial-advisor-face" aria-hidden="true">
        {c.emoji}
      </span>
      <span>
        <span className="trial-advisor-name">{c.name}</span>
      </span>
    </div>
  );
}

/** Version B: what the player will have right after this choice, so no mental maths is needed. */
function AfterLine({ state, choiceId }: { state: TrialState; choiceId: string }) {
  let after: { cash: number; reserves: number; debt: number };
  try {
    after = previewAfter(state, choiceId);
  } catch {
    return null;
  }
  return (
    <span className="trial-after">
      After: Wallet {after.cash} · Savings {after.reserves} · You owe {after.debt}
    </span>
  );
}

/** Says clearly that the story is over (both versions always play to the end). */
function EndBanner({
  condition,
  state,
}: {
  condition: string;
  state: TrialState;
}) {
  const last = state.choices[state.choices.length - 1];
  const finished =
    condition === "B"
      ? state.choices.length === 4
      : last?.turn_id === "arc-first-job-c3";
  if (!finished) return null;
  return (
    <section className="trial-endbanner">
      <h2>🏁 You reached the end of the story</h2>
      <p>
        There are no more decisions. Below is a review of your choices, and
        then your response form.
      </p>
    </section>
  );
}

function Tile({
  tile,
  delta,
  arrivals = [],
}: {
  tile: TileData;
  delta?: number;
  arrivals?: { label: string; amount: number }[];
}) {
  // Money arriving is listed on its own line so the main change shows only
  // what the player's choice did (e.g. -350 repair, +200 phone sale arrived).
  if (delta !== undefined)
    delta -= arrivals.reduce((n, a) => n + a.amount, 0);
  return (
    <div>
      {tile.label}
      <strong>{tile.value}</strong>
      {delta && tile.goodUp !== null ? (
        <span
          className={
            (tile.goodUp ? delta > 0 : delta < 0)
              ? "trial-delta up"
              : "trial-delta down"
          }
        >
          {delta > 0 ? "▲ +" : "▼ "}
          {delta}
        </span>
      ) : null}
      {arrivals.map((a) => (
        <span key={a.label} className="trial-delta arrived">
          ▲ +{a.amount} {a.label.toLowerCase()} arrived
        </span>
      ))}
    </div>
  );
}

function receiptName(id: string) {
  return id === "online_sale" ? "Phone sale" : "Repair loan";
}

/** Version B shows coin balances; version A shows its kingdom scores (0–100). */
function tiles(state: TrialState): TileData[] {
  if (state.kingdom_stats)
    return Object.entries(state.kingdom_stats).map(([k, v]) => {
      const meta = STAT_META[k as StatKey];
      return {
        key: k,
        label: `${meta?.emoji ?? ""} ${k[0].toUpperCase()}${k.slice(1)}`,
        value: v,
        goodUp: meta ? meta.goodDirection === "up" : true,
      };
    });
  return balanceTiles(state);
}

function cardIcon(condition: string, state: TrialState) {
  if (condition === "A") return controlCard(state.stage).icon;
  const icons: Record<string, string> = {
    payday: "💵",
    routine: "🧾",
    emergency: "💻",
    recovery: "📱",
  };
  return icons[state.stage] ?? "🏰";
}

function balanceTiles(state: TrialState): TileData[] {
  return [
    { key: "cash", label: "Wallet", value: state.cash ?? 0, goodUp: true },
    { key: "reserves", label: "Savings", value: state.reserves ?? 0, goodUp: true },
    { key: "debt", label: "You owe", value: state.debt ?? 0, goodUp: false },
    {
      key: "incoming",
      label: "Money on the way",
      value: state.receipts
        .filter((r) => r.status === "pending")
        .reduce((n, r) => n + r.amount, 0),
      goodUp: null,
    },
  ];
}

function paymentName(id: string) {
  const names: Record<string, string> = {
    routine_bill: "Card (bus pass and phone)",
    emergency_principal: "Repair loan",
    borrowing_fee: "Repair loan fee",
  };
  return names[id] ?? id.replaceAll("_", " ");
}

function benchmark(state: TrialState) {
  const out: { ok: boolean; text: string }[] = [];
  if (state.choices.some((c) => c.turn_id === "emergency")) {
    const borrowed = state.receipts.some((r) => r.id === "loan_advance");
    out.push(
      borrowed
        ? { ok: false, text: "You had to borrow for the repair and pay a fee." }
        : { ok: true, text: "You paid the repair without borrowing." },
    );
  }
  out.push(
    state.debt
      ? { ok: false, text: `You still owe ${state.debt} coins, due by day 90.` }
      : { ok: true, text: "You owe nothing." },
  );
  out.push(
    state.reserves
      ? { ok: true, text: `Your savings hold ${state.reserves} coins for the next surprise.` }
      : { ok: false, text: "Your savings are empty, so the next surprise would mean borrowing." },
  );
  return out;
}

function formatDuration(ms: number) {
  const total = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return m ? `${m} min ${sec} s` : `${sec} s`;
}
