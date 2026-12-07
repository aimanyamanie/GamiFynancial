import type {
  TrialEvent,
  TrialSession,
  TrialState,
} from "../../../../lib/trial-protocol.mjs";
export type EventInput = Omit<
  TrialEvent,
  | "event_id"
  | "event_sequence"
  | "event_time_utc"
  | "elapsed_ms"
  | "visible_elapsed_ms"
> & { event_id?: string };
type Pending = {
  session: TrialSession;
  queue: TrialEvent[];
  checkpoint: TrialState | null;
  last_wall_ms: number;
  elapsed_ms: number;
  visible_elapsed_ms: number;
  request_id: string;
};
export class TrackingError extends Error {
  constructor(public code: string) {
    super(code);
  }
}
// Deliberately opt-in: importing this module never collects ordinary gameplay.
export class TrialTracking {
  private data: Pending | null = null;
  private visible = false;
  private key = "";
  constructor(
    private token: string,
    private storage: Storage,
    private api = "/api/trial",
    private send: typeof fetch = fetch,
  ) {}
  private async call(path: string, body?: unknown) {
    // Browser fetch must not be invoked with this tracker as its receiver.
    const send = this.send;
    const r = await send(this.api + path, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const result = await r.json();
    if (!r.ok) throw new TrackingError(result.error ?? "tracking_unavailable");
    return result;
  }
  private save() {
    try {
      this.storage.setItem(this.key, JSON.stringify(this.data));
    } catch {
      throw new TrackingError("storage_unavailable");
    }
  }
  private tick() {
    if (!this.data) return;
    const now = Date.now();
    const delta = Math.max(0, now - this.data.last_wall_ms);
    this.data.elapsed_ms += delta;
    if (this.visible) this.data.visible_elapsed_ms += delta;
    this.data.last_wall_ms = now;
  }
  async open(nickname: string, attempt_type: "first" | "replay" = "first") {
    // Validate centrally before reading local progress or starting a study attempt.
    const who = await this.call("/invitation");
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(this.token),
    );
    this.key =
      "gamifinancial:trial:v1:" +
      Array.from(new Uint8Array(hash), (v) =>
        v.toString(16).padStart(2, "0"),
      ).join("");
    let previous: Pending | null = null;
    try {
      const text = this.storage.getItem(this.key);
      previous = text ? JSON.parse(text) : null;
      this.storage.setItem(this.key + ":probe", "1");
      this.storage.removeItem(this.key + ":probe");
    } catch {
      throw new TrackingError("storage_unavailable");
    }
    if (previous && previous.session.participant_id !== who.participant_id)
      throw new TrackingError("tracking_conflict");
    if (previous?.queue.length) {
      this.data = previous;
      this.visible = false;
      await this.flush();
      previous = this.data;
    }
    const requestKey = this.key + ":request:" + attempt_type;
    let request_id = this.storage.getItem(requestKey);
    if (!request_id) {
      request_id = crypto.randomUUID();
      this.storage.setItem(requestKey, request_id);
    }
    const result = await this.call("/start", {
      nickname,
      attempt_type,
      request_id,
    });
    const s: TrialSession = result.session;
    const same = previous?.session.session_id === s.session_id;
    // Closed/background gaps contribute to elapsed time, never visible time.
    const elapsed = Math.max(
      s.elapsed_ms,
      same
        ? previous!.elapsed_ms +
            Math.max(0, Date.now() - previous!.last_wall_ms)
        : Date.now() - Date.parse(s.started_at_utc),
      0,
    );
    this.data = {
      session: s,
      queue: [],
      checkpoint: s.checkpoint,
      last_wall_ms: Date.now(),
      elapsed_ms: elapsed,
      visible_elapsed_ms: Math.max(
        s.visible_elapsed_ms,
        same ? previous!.visible_elapsed_ms : 0,
      ),
      request_id,
    };
    this.visible =
      typeof document !== "undefined" && document.visibilityState === "visible";
    this.save();
    if (!result.created && !s.ended) {
      await this.record([{ event_type: "resume" }], s.checkpoint);
    }
    if (!s.ended && this.data.elapsed_ms >= 600000)
      await this.stop("time_limit");
    return this.snapshot;
  }
  get snapshot() {
    if (!this.data) throw new TrackingError("not_started");
    return structuredClone(this.data);
  }
  get remainingMs() {
    this.tick();
    return Math.max(0, 600000 - (this.data?.elapsed_ms ?? 0));
  }
  async record(events: EventInput[], checkpoint: TrialState | null) {
    if (!this.data) throw new TrackingError("not_started");
    if (this.data.queue.length) throw new TrackingError("save_pending");
    if (events.length < 1 || events.length > 50)
      throw new TrackingError("invalid_batch");
    this.tick();
    if (
      this.data.elapsed_ms >= 600000 &&
      events.some((e) =>
        [
          "choice_selected",
          "decision_view",
          "consequence_applied",
          "emergency_reached",
        ].includes(e.event_type),
      )
    ) {
      await this.stop("time_limit");
      throw new TrackingError("time_limit_reached");
    }
    let seq = this.data.session.last_sequence;
    const queue = events.map((e) => ({
      ...e,
      event_id: e.event_id ?? crypto.randomUUID(),
      event_sequence: ++seq,
      event_time_utc: new Date().toISOString(),
      elapsed_ms: this.data!.elapsed_ms,
      visible_elapsed_ms: this.data!.visible_elapsed_ms,
    }));
    this.data.queue = queue;
    this.data.checkpoint = structuredClone(checkpoint);
    // Persist stable IDs before sending. The caller must not advance the scenario
    // until this promise resolves. A failed save is retried, never silently dropped.
    this.save();
    await this.flush();
    return queue;
  }
  async flush() {
    if (!this.data || !this.data.queue.length) return;
    const batch = {
      session_id: this.data.session.session_id,
      events: this.data.queue,
      checkpoint: this.data.checkpoint,
    };
    const result = await this.call("/events", batch);
    if (
      !batch.events.every((e) =>
        result.acknowledged_event_ids.includes(e.event_id),
      )
    )
      throw new TrackingError("incomplete_acknowledgement");
    this.data.session = result.session;
    this.data.queue = [];
    this.save();
  }
  async visibility(state: "visible" | "hidden") {
    this.tick();
    this.visible = state === "visible";
    this.save();
    if (this.data && !this.data.session.ended && !this.data.queue.length)
      await this.record(
        [{ event_type: "visibility_change", visibility: state }],
        this.data.checkpoint,
      );
  }
  async stop(reason: "explicit_stop" | "time_limit" | "technical_failure") {
    await this.flush();
    if (!this.data || this.data.session.ended) return;
    this.tick();
    const actual = this.data.elapsed_ms >= 600000 ? "time_limit" : reason;
    await this.record(
      [{ event_type: "session_end", end_reason: actual }],
      this.data.checkpoint,
    );
  }
  async formOpened() {
    await this.flush();
    if (!this.data?.session.ended) throw new TrackingError("attempt_not_ended");
    await this.record([{ event_type: "form_opened" }], this.data.checkpoint);
  }
  // Call only from an explicit post-survey replay action; the server also gates it.
  allowNewReplayRequest() {
    if (!this.data?.session.ended) throw new TrackingError("attempt_not_ended");
    this.storage.removeItem(this.key + ":request:replay");
  }
}
