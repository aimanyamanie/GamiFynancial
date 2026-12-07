/**
 * GAMIFINANCIAL — HARD DESIGN RULES (v2 refactor)
 * ============================================================================
 * These five rules are non-negotiable. They exist because Gamifinancial is an
 * app for ages 10–20 and any reward/reveal feature must be safe, fair, and
 * non-manipulative. Reference these rules in PR descriptions for any reward
 * feature, and read them aloud to yourself before writing one.
 *
 *   1. NO BLIND PURCHASES
 *      No box, pack, scroll, or chest is ever purchasable with real money or
 *      premium currency. All are earned through gameplay only.
 *
 *   2. VISIBLE GUARANTEED MINIMUM
 *      Every reveal has a visible guaranteed minimum value before opening
 *      (e.g. "duplicate auto-converts to 25 coins").
 *
 *   3. NO RARITY TIER LANGUAGE
 *      No "rare / epic / legendary" tier words anywhere in the codebase or
 *      UI. Use neutral descriptors (e.g. "Advisor #4 of 12").
 *
 *   4. NO DUPLICATE PUNISHMENT
 *      Duplicates auto-convert to coins or XP with a clear in-UI message.
 *
 *   5. REVEAL ANIMATIONS ≤ 2.0s
 *      All reveal animations max out at 2.0 seconds. Hard cap. No build-up
 *      loops, no near-miss animations, no escalating sound design.
 * ============================================================================
 */

/** Hard ceiling for any reward / loot reveal animation, including chained sub-animations. */
export const MAX_REVEAL_DURATION_MS = 2000;

/** Hard ceiling for short audio SFX (coin clink, thud, chime). */
export const MAX_SFX_DURATION_MS = 300;

/** Hard ceiling for localized particle bursts on the kingdom scene. */
export const MAX_PARTICLE_DURATION_MS = 500;

/** Stat-trigger hysteresis band: enter at threshold, exit at threshold ∓ this. */
export const HYSTERESIS_BAND = 5;

/** Reduced-motion fallback duration for transitions that would normally exceed this. */
export const REDUCED_MOTION_TRANSITION_MS = 200;

/** Default coin value when a duplicate Advisor Pack is auto-converted. */
export const DUPLICATE_ADVISOR_COIN_VALUE = 25;

/**
 * Buffs from equipped advisors are intentionally tiny so no combo dominates.
 * Cap any numeric advisor effect at ±this fraction (e.g. 0.03 == ±3%).
 * Prefer purely qualitative buffs (animation flair, narrative flavor) instead.
 */
export const MAX_ADVISOR_BUFF_FRACTION = 0.03;

/**
 * Words banned from any user-facing string. Surface this list in the content
 * linter so a CI fail prevents tier language from sneaking into copy.
 *
 * "rare" is included per the brief's hard rule, even though it collides with
 * everyday English ("a rare event"). Authors should rephrase to "unusual",
 * "uncommon-in-the-data", "infrequent", etc. when describing real-world
 * frequency, so the loot-tier word stays out of the codebase entirely.
 *
 * "common" and "uncommon" are intentionally NOT in the list — they collide
 * too aggressively with neutral English ("a common mistake"). Reviewers
 * still hand-check that no copy uses them as item-tier labels paired with
 * "card / pack / drop / item".
 *
 * Keep the list lowercase; the linter does case-insensitive whole-word matching.
 */
export const BANNED_TIER_WORDS: readonly string[] = [
  "rare",
  "ultra-rare",
  "ultra rare",
  "epic",
  "legendary",
  "mythic",
  "mythical",
  "exotic",
] as const;

/**
 * Semantic action tones for financial choice buttons.
 *
 * Every choice button in the game (swipe card tap-buttons and quest option
 * buttons) is styled according to what the action *means*, not where it sits
 * on screen:
 *
 *   save / invest → emerald / teal  (green family — positive wealth action)
 *   spend / buy   → amber           (neutral caution — money going out)
 *   borrow        → rose            (red family — debt-creating action)
 *   danger        → red             (high-risk / harmful choice)
 *   neutral       → white/slate     (no strong financial signal)
 *
 * Import `ActionTone` as the type and `ACTION_TONE` as the lookup record.
 * Never hardcode `bg-rose-` or `bg-emerald-` on a choice button — always
 * resolve through this map so the palette is easy to tune globally.
 */
export type ActionTone = "save" | "invest" | "spend" | "buy" | "borrow" | "danger" | "neutral";

export const ACTION_TONE: Record<
  ActionTone,
  { bg: string; text: string; border: string; focusRing: string; overlay: string; emoji: string }
> = {
  save:    { bg: "bg-emerald-500/20", text: "text-emerald-200", border: "border-emerald-400/30", focusRing: "focus-visible:ring-emerald-300", overlay: "from-emerald-500/40", emoji: "🏦" },
  invest:  { bg: "bg-teal-500/20",    text: "text-teal-200",    border: "border-teal-400/30",    focusRing: "focus-visible:ring-teal-300",    overlay: "from-teal-500/40",    emoji: "📈" },
  spend:   { bg: "bg-amber-500/20",   text: "text-amber-200",   border: "border-amber-400/30",   focusRing: "focus-visible:ring-amber-300",   overlay: "from-amber-500/40",   emoji: "🛒" },
  buy:     { bg: "bg-amber-500/20",   text: "text-amber-200",   border: "border-amber-400/30",   focusRing: "focus-visible:ring-amber-300",   overlay: "from-amber-500/40",   emoji: "🛒" },
  borrow:  { bg: "bg-rose-500/20",    text: "text-rose-200",    border: "border-rose-400/30",    focusRing: "focus-visible:ring-rose-300",    overlay: "from-rose-500/40",    emoji: "💳" },
  danger:  { bg: "bg-red-500/20",     text: "text-red-200",     border: "border-red-400/30",     focusRing: "focus-visible:ring-red-300",     overlay: "from-red-500/40",     emoji: "⚠️" },
  neutral: { bg: "bg-white/10",       text: "text-white/80",    border: "border-white/20",        focusRing: "focus-visible:ring-white/50",    overlay: "from-white/20",       emoji: "" },
} as const;

/** Hard caps from the Reigns swipe-card brief. */
export const SWIPE_PROMPT_MAX_CHARS = 160;

/**
 * Maximum number of **words** in a swipe choice label (left or right).
 * Emoji glyphs do NOT count as words — a label like "🪙 Save up" is
 * 2 words, not 3. The semantic-tone emoji prefix added by the UI is
 * therefore free and never counted against this limit.
 */
export const SWIPE_CHOICE_LABEL_MAX_WORDS = 4;

/** Required age band variants for every authored event/quest. */
export const REQUIRED_AGE_BANDS = ["10-13", "14-17", "18-20"] as const;

/**
 * Task #42 — Weekly Royal Briefing feature flag. When true, the first
 * dashboard visit per ISO week fires a deterministic weekly briefing in
 * addition to the existing turn-based news scroll. Task #43 builds the
 * follow-on calendar UI on top of the same flag.
 */
export const WEEKLY_BRIEFING_ENABLED = true;

/**
 * Task #43 — real-world flavor overlay. When `true`, the client attempts a
 * single fetch to `GET /api/weekly-briefing/current?isoWeek=...` on every
 * weekly-briefing fire. On a 2xx with an approved payload, ONLY the
 * `headlinePerBand` copy is overridden — the deterministic synthetic
 * theme/conditionId/amplifier/perk boost are untouched, so the
 * engine math stays owned by the client. On ANY failure (network, 404,
 * parse, schema mismatch) we fall back silently to the synthetic
 * headline. Defaults `false` so the kill switch is the absence of a
 * deploy-time flip, not a code change. Pair with the server-side
 * approval gate — the endpoint only ever returns approved rows.
 */
export const WEEKLY_BRIEFING_REAL_WORLD_ENABLED = false;

/**
 * Task #43 — request timeout in ms for the real-world headline fetch.
 * Generous enough that a warm server replies easily; small enough that
 * a cold or down server doesn't block the dashboard reveal. On
 * timeout the synthetic fallback fires.
 */
export const WEEKLY_BRIEFING_REAL_WORLD_FETCH_TIMEOUT_MS = 2500;

/**
 * Task #43 — endpoint path (relative). The proxy routes `/api/*` to the
 * Express api-server in both dev and production.
 */
export const WEEKLY_BRIEFING_REAL_WORLD_ENDPOINT =
  "/api/weekly-briefing/current";
