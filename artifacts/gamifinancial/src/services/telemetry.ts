/**
 * Lightweight LocalStorage-backed telemetry shim.
 *
 * Local-only: there is no network call. Events are kept in an in-memory ring
 * buffer (capped at MAX_EVENTS) and mirrored to LocalStorage so the developer
 * can `exportAsJson()` from the console after a play session.
 *
 * Use `track(name, props?)` from any screen or service. A small set of named
 * helpers wraps the most-used events so the call sites stay typo-proof.
 */

export type TelemetryEventName =
  | "session.start"
  | "session.heartbeat"
  | "screen.view"
  | "turn.start"
  | "card.shown"
  | "choice.made"
  | "advisor.equipped"
  | "advisor.unequipped"
  | "pack.opened"
  | "news.shown"
  | "boss.attempted"
  | "boss.completed"
  | "boss.lost"
  | "minigame.accepted"
  | "minigame.skipped"
  | "minigame.completed"
  | "kingdom.reset"
  | "arc.started"
  | "arc.completed"
  // Revision 19 — Kingdom Journal.
  | "journal.answered"
  | "journal.skipped"
  | "arc.abandoned"
  | "prep.chosen"
  | "delayed.fired"
  | "phase4.advisorPack.awarded"
  | "phase4.newsScroll.fired"
  | "phase4.cosmeticChest.awarded"
  | "quest.answered"
  /**
   * Emitted when a toned choice button is rendered on screen.
   * Props: { tone: ActionTone, screen: "swipe" | "quest" }
   * Shim only — no backend. Used to monitor semantic-color coverage
   * and confirm every card/quest has a tone assigned.
   */
  | "action.tone.rendered"
  /**
   * Emitted when a canonical financial term is displayed in the UI.
   * Props: { term: string, ageBand: AgeBand, location: string }
   * Shim only — no backend. Used to track vocabulary exposure per session.
   */
  | "vocab.term.shown"
  /**
   * Emitted when the player's coin balance crosses a tracked boundary upward.
   * Props: { threshold: 100 | 250 | 500 | 1000 | 2500, source: CoinAwardSource, balance: number }
   * Shim only — no backend. Used to tune how long it takes new players to
   * accumulate enough coins to build their first kingdom upgrade.
   */
  | "coins.threshold.crossed"
  /**
   * v3 — emitted when the player opens the Build Kingdom screen.
   * Props: { coins: number, ownedBuildingsCount: number, source: "dashboard" | "tutorial" }
   * Used to measure the funnel from coin earn → screen open → first build.
   */
  | "build.opened"
  /**
   * v3 — emitted when the player successfully purchases a building tier.
   * Props: { buildingId: string, tier: 1|2|3, cost: number, balanceAfter: number,
   *          coinsLifetimeSpent: number, firstEverPurchase: boolean,
   *          source: "card" | "detail_modal" }
   * The single most important conversion event for the Kingdom Upgrade Layer —
   * `firstEverPurchase` lights up the v3 "time to first build" KPI directly.
   * Task #14 — `source` distinguishes purchases made from the grid card vs.
   * the building-detail modal, so the `build.detail_opened` → purchase funnel
   * is measurable.
   */
  | "building.purchased"
  /**
   * v3 Task #13 — emitted when the player opens the building detail view
   * (tap on a building card or its ℹ️ affordance). Props: { buildingId: string,
   *  ownedTier: 0|1|2|3 }. Used to measure how often players inspect the full
   * tier ladder before buying.
   */
  | "build.detail_opened"
  /**
   * v3 Task B — emitted once per turn boundary after passive coin income is
   * applied. Props: { amount: number, sources: Array<{ buildingId, amount }>,
   *                   turn: number, balanceAfter: number }. `amount` may be 0
   * for players with no income-bearing tiers — the event still fires so the
   * turn cadence is visible end-to-end.
   */
  | "passive.income.ticked"
  /**
   * v3 Task C — emitted when each onboarding tutorial step is entered.
   * Props: { step: number, name: string }
   */
  | "onboarding.step"
  /**
   * v3 Task C — emitted when the tutorial pays the 50-coin starter grant
   * because the player has < 50 coins at the first-build step.
   * Props: { granted: number, balanceAfter: number }
   */
  | "onboarding.starter_grant"
  /**
   * v3 Task C — emitted exactly once when the tutorial finishes.
   * Props: { durationMs: number }
   */
  | "onboarding.completed"
  /**
   * v3 Task C — fired every time a coin award triggers the source tooltip
   * and SFX. Props: { amount: number, source: CoinAwardSource }.
   */
  | "coin.award"
  /**
   * Task #20 — emitted when the player taps the Impulse Monster mascot to
   * open the explanation panel. Props: { score: number, mood: string,
   *  hadUnread: boolean }. `hadUnread` is true when a threshold seq was
   * pending (i.e. the dot badge was lit).
   */
  | "impulse.panel.opened"
  /**
   * Task #20 — emitted when an impulsive swipe crosses the impulse-reaction
   * threshold and the mascot bumps its `lastImpulseEvent.seq` with a new
   * taunt line. Props: { line: string, score: number, delta: number, band: AgeBand }.
   */
  | "impulse.taunt.shown"
  /**
   * Task #20 — emitted when a disciplined swipe crosses the impulse-reaction
   * threshold (negative direction) and the mascot bumps its
   * `lastImpulseEvent.seq` with a new sulk line. Props identical to taunt.
   */
  | "impulse.sulk.shown"
  /**
   * Task #21 — emitted when the Magnus verdict chip is shown on the
   * consequence screen. Props: { verdict: "nod" | "eyebrow" | "shake",
   *  eventId: string }. Lets us measure how often each verdict fires
   * across the deck (and spot decks that lean too "shake").
   */
  | "consequence.verdict.shown"
  /**
   * Task #26 — emitted when the player picks (or swaps) their Royal Advisor.
   * Props: { advisorId: "magnus" | "maeve", source: "onboarding" | "settings" }.
   * `source` lets us split first-pick rates from later-game swap rates.
   */
  | "advisor.selected"
  /**
   * Task #31 + Task #33 — emitted the moment the global
   * `KingdomUpgradeReveal` overlay mounts after a successful building
   * purchase. Props:
   *   { buildingId: string, tier: 1|2|3, firstEver: boolean,
   *     maxed: boolean }
   * `maxed` is `tier === 3` and lets us split max-tier reveals out in
   * the funnel (Tier 3 is the cap and gets a milestone flourish).
   * Pairs with `upgradeReveal.dismissed` so we can measure how long
   * players actually watch the celebration vs. tap through.
   */
  | "upgradeReveal.shown"
  /**
   * Task #31 + Task #33 — emitted when the upgrade-reveal overlay is
   * dismissed, either by auto-timeout or a player tap. Props:
   *   { buildingId: string, tier: 1|2|3, firstEver: boolean,
   *     maxed: boolean, durationMs: number, dismissed: "auto" | "tap" }
   */
  | "upgradeReveal.dismissed"
  /**
   * Task #34 — emitted once-ever when the player purchases the final tier
   * of the final building, completing the Kingdom Upgrade Layer. The
   * `kingdomCompleteCelebrated` persisted flag guarantees this fires at
   * most once per save. Props:
   *   { turn: number, coinsLifetimeSpent: number }
   * Used to measure how many players ever reach the cap.
   */
  | "kingdom.completed"
  /**
   * Task #42 — fired exactly once per ISO week the first time the
   * dashboard mounts and the weekly briefing reveal is enqueued.
   * Props: { isoWeek: string, themeId: string, conditionId: string,
   *          amplifiedBuildingIds: string[] }
   */
  | "weekly.briefing.shown"
  /**
   * Task #42 — fired once per passive-income tick that actually applied
   * the weekly perk boost (i.e. at least one source was multiplied).
   * Props: { isoWeek: string, themeId: string, factor: number,
   *          boostedBuildingIds: string[], extraCoins: number }
   */
  | "weekly.briefing.perkBoostApplied"
  /**
   * Task #43 — fired when the real-world flavor overlay successfully
   * overrode the synthetic headline copy for the current week's
   * briefing. Props: { isoWeek: string, themeId: string, sourceDomain: string }.
   * Counts toward the "real-world override applied" KPI; missing
   * events on a week the flag is enabled = silent fallback path
   * (network/404/lint/parse failure on the client or no approved row
   * on the server).
   */
  | "weekly.briefing.realWorldShown"
  | "kingdom.prestiged";

export interface TelemetryEvent {
  /** ms since epoch when the event was recorded. */
  ts: number;
  /** ms since the most recent session.start (best-effort). */
  sessionMs: number;
  name: TelemetryEventName;
  props?: Record<string, unknown>;
}

const STORAGE_KEY = "gamifinancial:telemetry";
const MAX_EVENTS = 500;

let buffer: TelemetryEvent[] = [];
let sessionStart: number = Date.now();

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function loadFromStorage(): TelemetryEvent[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TelemetryEvent[]).slice(-MAX_EVENTS) : [];
  } catch {
    return [];
  }
}

function flushToStorage(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(buffer));
  } catch {
    // Quota exceeded — drop the oldest 25% and try once more.
    buffer = buffer.slice(Math.floor(MAX_EVENTS / 4));
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(buffer));
    } catch {
      // Give up — telemetry is best-effort.
    }
  }
}

// Hydrate on module load so events from prior sessions are visible.
buffer = loadFromStorage();

export function track(name: TelemetryEventName, props?: Record<string, unknown>): void {
  const evt: TelemetryEvent = {
    ts: Date.now(),
    sessionMs: Date.now() - sessionStart,
    name,
    ...(props && Object.keys(props).length ? { props } : {}),
  };
  buffer.push(evt);
  if (buffer.length > MAX_EVENTS) buffer = buffer.slice(-MAX_EVENTS);
  flushToStorage();
}

export function startSession(): void {
  sessionStart = Date.now();
  track("session.start");
}

export function getEvents(): readonly TelemetryEvent[] {
  return buffer;
}

export function clearEvents(): void {
  buffer = [];
  flushToStorage();
}

export function exportAsJson(): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      sessionStart: new Date(sessionStart).toISOString(),
      eventCount: buffer.length,
      events: buffer,
    },
    null,
    2,
  );
}

/** Expose a console-callable snapshot for the developer. Safe to call repeatedly. */
if (typeof window !== "undefined") {
  (window as unknown as { __gamifinancialTelemetry?: unknown }).__gamifinancialTelemetry = {
    get events() {
      return getEvents();
    },
    export: exportAsJson,
    clear: clearEvents,
  };
}
