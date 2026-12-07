import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { KingdomStats, StatKey } from "../data/kingdomStats";
import { evaluateAll, type TriggerSpec } from "../services/hysteresis";
import {
  prefersReducedMotion as readReducedMotion,
} from "../services/userPreferences";
import {
  MAX_PARTICLE_DURATION_MS,
  REDUCED_MOTION_TRANSITION_MS,
} from "../config/designRules";
import {
  KINGDOM_BUILDINGS,
  type BuildingDef,
  type BuildingId,
  type BuildingSceneSlot,
  type BuildingTier,
} from "../data/kingdomBuildings";
import { renderBuildingShape, TIER_FILTER } from "./buildingShapes";

/**
 * Phase 2 — Visceral kingdom scene.
 *
 * Each visual element below is wired to one stat via a hysteresis-banded
 * threshold (±5 points) so values oscillating around the line do not
 * flicker. When a trigger toggles ON we spawn a short, localized particle
 * burst (≤500ms, capped) and animate the element in over 600–900ms.
 * `prefers-reduced-motion` shortens transitions to 200ms and disables
 * particles entirely.
 */

export interface KingdomSceneProps {
  stats: KingdomStats;
  /** Layout preset — `compact` is for the dashboard, `tall` for demo. */
  variant?: "compact" | "tall";
  /**
   * Phase 2 fix — per-swipe reaction channel.
   *
   * `lastDeltas` is the per-stat change from the most recent swipe; the scene
   * pulses the matching element each time `lastDeltasSeq` increments. This
   * guarantees a visible reaction within ~1s of every swipe even when no
   * threshold band was crossed (acceptance: "every swipe produces visible
   * kingdom reaction within 1 second"). Bumping the seq is what re-triggers
   * the pulse, since a same-direction repeat would otherwise look identical.
   */
  lastDeltas?: Partial<Record<StatKey, number>> | null;
  lastDeltasSeq?: number;
  /**
   * Phase 4 — equipped cosmetics. Pure visual decoration with zero stat
   * impact. Strings are emoji glyphs already resolved by the dashboard so
   * the scene doesn't need to import the cosmetics catalog.
   */
  equippedFlagEmoji?: string;
  equippedBannerEmoji?: string;
  equippedBadgeEmoji?: string;
  /**
   * Phase 4 — equipped building skin emoji. Floats above the keep as a
   * small "skin tag" so all four cosmetic categories (flag/banner/badge/
   * buildingSkin) actually surface visually on the dashboard.
   */
  equippedBuildingSkinEmoji?: string;
  /**
   * Task #31 — the player's owned buildings keyed by id with their
   * current tier. The scene renders each of the 8 slots: a faded T0
   * silhouette when unowned and a tier-scaled emoji (T1 small → T2
   * medium → T3 large with amber glow) when owned. The T0 silhouette
   * tells the player "this slot can be built" without forcing them to
   * open the Build Kingdom screen to discover it.
   */
  ownedBuildings?: Partial<Record<BuildingId, BuildingTier>>;
  /**
   * Task #31 — id of the most recently purchased building, used to play
   * a one-shot ring highlight at that slot when the reveal opens. Pair
   * with `highlightSeq` so a repeat upgrade with the same id still
   * retriggers the highlight.
   */
  highlightBuildingId?: BuildingId | null;
  /** Monotonic seq that bumps each purchase; retriggers the highlight. */
  highlightSeq?: number;
}

interface ElementSpec extends TriggerSpec {
  /** Stat key driving this element (kept separate so demo can map back). */
  stat: keyof KingdomStats;
  label: string;
}

const ELEMENT_SPECS: readonly ElementSpec[] = [
  { id: "treasury",  stat: "cash",        label: "Treasury full",   threshold: 60, direction: "above" },
  { id: "cracks",    stat: "debt",        label: "Walls cracking",  threshold: 50, direction: "above" },
  { id: "peasant",   stat: "mood",        label: "Citizens cheer",  threshold: 60, direction: "above" },
  { id: "garden",    stat: "opportunity", label: "Garden blooms",   threshold: 55, direction: "above" },
  { id: "ship",      stat: "investment",  label: "Ship sets sail",  threshold: 50, direction: "above" },
  { id: "sky",       stat: "health",      label: "Sky brightens",   threshold: 60, direction: "above" },
  { id: "storm",     stat: "risk",        label: "Storm gathers",   threshold: 55, direction: "above" },
  { id: "banner",    stat: "savings",     label: "Banner flies",    threshold: 50, direction: "above" },
  { id: "workshop",  stat: "business",    label: "Workshop hums",   threshold: 50, direction: "above" },
] as const;

const MAIN_TRANSITION_MS = 750;

interface BurstSpec {
  id: number;
  elementId: string;
  emoji: string;
  count: number;
}
const BURST_EMOJI: Record<string, string> = {
  treasury: "🪙", cracks: "🩹", peasant: "✨", garden: "🌸",
  ship: "💨", sky: "☀️", storm: "⚡", banner: "🎉", workshop: "🔧",
};

// Maps a stat key to the scene element that visually represents it. Used
// by the per-swipe pulse channel to find which element should react when
// a given stat changed on the latest swipe.
const STAT_TO_ELEMENT: Partial<Record<StatKey, string>> = {
  cash: "treasury",
  debt: "cracks",
  mood: "peasant",
  opportunity: "garden",
  investment: "ship",
  health: "sky",
  risk: "storm",
  savings: "banner",
  business: "workshop",
};

export function KingdomScene({
  stats,
  variant = "compact",
  lastDeltas,
  lastDeltasSeq = 0,
  equippedFlagEmoji,
  equippedBannerEmoji,
  equippedBadgeEmoji,
  equippedBuildingSkinEmoji,
  ownedBuildings,
  highlightBuildingId,
  highlightSeq = 0,
}: KingdomSceneProps) {
  const [active, setActive] = useState<Record<string, boolean>>(() => ({}));
  const [bursts, setBursts] = useState<BurstSpec[]>([]);
  // Per-element pulse counter — increments each time the per-swipe channel
  // fires for that element. Used as a `key` on a transient overlay so the
  // animation always replays even when the same element pulses twice in a row.
  const [pulses, setPulses] = useState<Record<string, number>>({});
  const burstSeq = useRef(0);
  const reducedMotion = useReducedMotion();
  const isFirst = useRef(true);
  const lastSeqSeen = useRef(lastDeltasSeq);

  // Recompute trigger state on every stat change. Hysteresis lives in the
  // pure helper so this hook stays tiny.
  const valueMap = useMemo(() => {
    const out: Record<string, number> = {};
    for (const spec of ELEMENT_SPECS) out[spec.id] = stats[spec.stat] ?? 0;
    return out;
  }, [stats]);

  useEffect(() => {
    setActive((prev) => {
      const next = evaluateAll(ELEMENT_SPECS, valueMap, prev);
      if (!isFirst.current && !reducedMotion) {
        // Only spawn bursts for newly-activated elements (rising edges).
        const newlyOn = ELEMENT_SPECS.filter((s) => next[s.id] && !prev[s.id]);
        if (newlyOn.length > 0) {
          const additions = newlyOn.map((s): BurstSpec => ({
            id: ++burstSeq.current,
            elementId: s.id,
            emoji: BURST_EMOJI[s.id] ?? "✨",
            count: 6,
          }));
          setBursts((b) => [...b, ...additions]);
          window.setTimeout(() => {
            const ids = new Set(additions.map((a) => a.id));
            setBursts((b) => b.filter((x) => !ids.has(x.id)));
          }, MAX_PARTICLE_DURATION_MS);
        }
      }
      isFirst.current = false;
      return next;
    });
  }, [valueMap, reducedMotion]);

  // Per-swipe pulse channel — fires on every seq bump, regardless of whether
  // a threshold band was crossed. We pulse the element tied to the stat with
  // the largest |delta| from this swipe so the reaction is targeted. If no
  // deltas were recorded (rare net-zero swipe), pulse the treasury as a
  // default heartbeat so the scene still acknowledges the action.
  useEffect(() => {
    if (lastDeltasSeq === lastSeqSeen.current) return;
    lastSeqSeen.current = lastDeltasSeq;
    if (lastDeltasSeq === 0) return; // initial mount, no real swipe yet

    let targetElement = "treasury";
    let bestMag = -1;
    if (lastDeltas) {
      for (const [k, v] of Object.entries(lastDeltas)) {
        const mag = Math.abs(v ?? 0);
        const el = STAT_TO_ELEMENT[k as StatKey];
        if (el && mag > bestMag) {
          bestMag = mag;
          targetElement = el;
        }
      }
    }
    setPulses((p) => ({ ...p, [targetElement]: (p[targetElement] ?? 0) + 1 }));
  }, [lastDeltasSeq, lastDeltas]);

  const transitionDur = (reducedMotion ? REDUCED_MOTION_TRANSITION_MS : MAIN_TRANSITION_MS) / 1000;
  const heightClass = variant === "tall" ? "h-72" : "h-56";

  return (
    <div
      className={`relative ${heightClass} w-full overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-indigo-900 via-purple-900 to-violet-950`}
      aria-label="Kingdom scene"
      role="img"
    >
      {/* Phase 4 — equipped banner drapes across the top of the scene. */}
      {equippedBannerEmoji ? (
        <div
          className="absolute top-1 left-0 right-0 flex justify-center pointer-events-none text-xl select-none z-10"
          aria-hidden="true"
        >
          <span>{equippedBannerEmoji} {equippedBannerEmoji} {equippedBannerEmoji}</span>
        </div>
      ) : null}
      {/* Phase 4 — equipped badge sits in the bottom-right corner. */}
      {equippedBadgeEmoji ? (
        <div
          className="absolute bottom-1.5 right-1.5 pointer-events-none text-xl select-none z-10"
          aria-hidden="true"
        >
          {equippedBadgeEmoji}
        </div>
      ) : null}
      <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full">
        <defs>
          <linearGradient id="sky-bright" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="sun-glow">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Sky brightens — gradient overlay fades in when health is high. */}
        <motion.rect
          x="0" y="0" width="400" height="120" fill="url(#sky-bright)"
          initial={false}
          animate={{ opacity: active.sky ? 1 : 0 }}
          transition={{ duration: transitionDur }}
        />
        <motion.circle
          cx="320" cy="40" r="40" fill="url(#sun-glow)"
          initial={false}
          animate={{ opacity: active.sky ? 0.9 : 0 }}
          transition={{ duration: transitionDur }}
        />

        {/* Storm — dark cloud + lightning when risk is high. */}
        <motion.g
          initial={false}
          animate={{ opacity: active.storm ? 1 : 0, y: active.storm ? 0 : -20 }}
          transition={{ duration: transitionDur }}
        >
          <ellipse cx="100" cy="40" rx="55" ry="18" fill="#1e1b4b" />
          <ellipse cx="135" cy="32" rx="40" ry="14" fill="#312e81" />
          <polygon points="105,55 95,75 110,75 100,95" fill="#fbbf24" opacity="0.85" />
        </motion.g>

        {/* Hill / ground */}
        <path d="M0 170 Q 100 140 200 165 T 400 160 L 400 220 L 0 220 Z" fill="#4c1d95" />
        <path d="M0 185 Q 120 165 240 180 T 400 175 L 400 220 L 0 220 Z" fill="#5b21b6" />

        {/* Castle keep */}
        <g>
          <rect x="160" y="105" width="80" height="65" fill="#a78bfa" />
          <rect x="155" y="95" width="90" height="14" fill="#c4b5fd" />
          {/* battlements */}
          {[0,1,2,3,4,5].map(i => (
            <rect key={i} x={155 + i * 15} y="88" width="9" height="10" fill="#c4b5fd" />
          ))}
          <rect x="190" y="130" width="20" height="40" fill="#312e81" />
          {/* Banner — flies when savings cushion is healthy */}
          <line x1="200" y1="88" x2="200" y2="60" stroke="#fbbf24" strokeWidth="2" />
          <motion.polygon
            points="200,60 230,68 200,76"
            fill="#fbbf24"
            initial={false}
            animate={{
              opacity: active.banner ? 1 : 0.25,
              scaleX: active.banner ? 1 : 0.8,
            }}
            style={{ transformOrigin: "200px 68px" }}
            transition={{ duration: transitionDur }}
          />
          {/* Phase 4 — equipped flag emoji flies from the keep's pole. */}
          {equippedFlagEmoji ? (
            <text x="218" y="72" fontSize="18" textAnchor="middle">
              {equippedFlagEmoji}
            </text>
          ) : null}
          {/* Phase 4 — equipped building skin tag floats above the keep. */}
          {equippedBuildingSkinEmoji ? (
            <text x="200" y="118" fontSize="20" textAnchor="middle">
              {equippedBuildingSkinEmoji}
            </text>
          ) : null}
        </g>

        {/* Cracks — etched onto the keep when debt is high */}
        <motion.g
          initial={false}
          animate={{ opacity: active.cracks ? 0.85 : 0 }}
          transition={{ duration: transitionDur }}
          stroke="#7f1d1d"
          strokeWidth="1.5"
          fill="none"
        >
          <path d="M170 115 L 178 130 L 172 145 L 180 165" />
          <path d="M225 110 L 218 125 L 226 140" />
        </motion.g>

        {/* Treasury — coin pile that emerges in front of the keep */}
        <motion.g
          initial={false}
          animate={{ opacity: active.treasury ? 1 : 0, y: active.treasury ? 0 : 8 }}
          transition={{ duration: transitionDur }}
        >
          <ellipse cx="245" cy="170" rx="22" ry="6" fill="#92400e" />
          <circle cx="240" cy="162" r="6" fill="#fbbf24" />
          <circle cx="250" cy="164" r="5" fill="#f59e0b" />
          <circle cx="245" cy="155" r="5" fill="#fde68a" />
        </motion.g>

        {/* Workshop — small forge to the left when business is healthy */}
        <motion.g
          initial={false}
          animate={{ opacity: active.workshop ? 1 : 0.15 }}
          transition={{ duration: transitionDur }}
        >
          <rect x="40" y="135" width="50" height="35" fill="#7c2d12" />
          <polygon points="40,135 65,118 90,135" fill="#9a3412" />
          <rect x="58" y="148" width="14" height="22" fill="#fbbf24" />
          {/* smoke puff — pulsing opacity (we avoid animating SVG cy attrs
              directly, which framer-motion can briefly resolve to undefined).
              Reduced-motion: hold a steady opacity instead of looping. */}
          <motion.circle
            cx="65" cy="108" r="4" fill="#e5e7eb"
            animate={{
              opacity: active.workshop
                ? (reducedMotion ? 0.6 : [0.6, 0, 0.6])
                : 0,
            }}
            transition={{
              duration: 1.6,
              repeat: active.workshop && !reducedMotion ? Infinity : 0,
            }}
          />
        </motion.g>

        {/* Garden — flowers that bloom when opportunity is high */}
        <motion.g
          initial={false}
          animate={{ opacity: active.garden ? 1 : 0.2 }}
          transition={{ duration: transitionDur }}
        >
          {[110, 125, 140].map((x, i) => (
            <g key={x}>
              <line x1={x} y1="180" x2={x} y2="172" stroke="#16a34a" strokeWidth="1.5" />
              <circle cx={x} cy="170" r="3" fill={["#f472b6","#fb7185","#facc15"][i]} />
            </g>
          ))}
        </motion.g>

        {/* Peasant — small figure waving when mood is high */}
        <motion.g
          initial={false}
          animate={{
            opacity: active.peasant ? 1 : 0.4,
            y: active.peasant ? 0 : 2,
          }}
          transition={{ duration: transitionDur }}
        >
          <circle cx="300" cy="160" r="4" fill="#fde68a" />
          <rect x="297" y="164" width="6" height="10" fill="#7c3aed" />
          {/* Waving arm — rotated via transform so we don't animate SVG
              endpoint attrs (which can briefly resolve to undefined).
              Reduced-motion: hold the arm in raised position instead of
              looping the wave. */}
          <motion.line
            x1="300" y1="165" x2="307" y2="160"
            stroke="#fde68a" strokeWidth="1.5"
            style={{ transformOrigin: "300px 165px" }}
            animate={{
              rotate: active.peasant
                ? (reducedMotion ? -15 : [0, -15, 0])
                : 0,
            }}
            transition={{
              duration: 0.9,
              repeat: active.peasant && !reducedMotion ? Infinity : 0,
            }}
          />
        </motion.g>

        {/* Ship — sails on a horizon line when investment is meaningful */}
        <motion.g
          initial={false}
          animate={{ opacity: active.ship ? 1 : 0, x: active.ship ? 0 : -30 }}
          transition={{ duration: transitionDur }}
        >
          <path d="M340 175 L 380 175 L 376 182 L 344 182 Z" fill="#1f2937" />
          <line x1="360" y1="175" x2="360" y2="155" stroke="#1f2937" strokeWidth="1.5" />
          <polygon points="360,155 360,175 374,170" fill="#f3f4f6" />
        </motion.g>

        {/* Task #31 — owned buildings layer. Per-slot emoji glyphs scaled by
            tier so the kingdom visibly fills up as the player builds. Lives
            above the stat-driven scene elements so each new build reads as a
            structural change, not a stat fluctuation. */}
        <OwnedBuildingsLayer
          ownedBuildings={ownedBuildings ?? {}}
          highlightBuildingId={highlightBuildingId ?? null}
          highlightSeq={highlightSeq}
          reducedMotion={reducedMotion}
        />
      </svg>

      {/* Particle bursts — absolutely positioned over the scene. Each burst
          lives ≤ MAX_PARTICLE_DURATION_MS (500ms) and is removed by a timer. */}
      <AnimatePresence>
        {bursts.map((b) => (
          <BurstOverlay key={b.id} burst={b} />
        ))}
      </AnimatePresence>

      {/* Per-swipe pulse rings — one short ring overlay per element that
          received a pulse on the latest swipe. Keyed by the per-element
          counter so a same-element repeat replays cleanly. Capped at
          MAX_PARTICLE_DURATION_MS and skipped under reduced motion. */}
      {!reducedMotion && Object.entries(pulses).map(([elementId, count]) => (
        <PulseRing key={`${elementId}:${count}`} elementId={elementId} />
      ))}

      {/* Caption strip — names the active triggers in plain words for
          accessibility and at-a-glance comprehension. `aria-live=polite` so
          screen readers announce when an element toggles on/off. */}
      <div
        className="absolute bottom-1 left-2 right-2 flex flex-wrap gap-1"
        aria-live="polite"
      >
        {ELEMENT_SPECS.filter((s) => active[s.id]).slice(0, 4).map((s) => (
          <span
            key={s.id}
            className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/40 text-white/85 border border-white/15"
          >
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function useReducedMotion(): boolean {
  const [val, setVal] = useState<boolean>(() => readReducedMotion());
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handler = () => setVal(mq.matches);
    if (mq.addEventListener) mq.addEventListener("change", handler);
    else mq.addListener(handler);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", handler);
      else mq.removeListener(handler);
    };
  }, []);
  return val;
}

const ELEMENT_ANCHORS: Record<string, { x: number; y: number }> = {
  treasury: { x: 62, y: 75 },
  cracks: { x: 50, y: 60 },
  peasant: { x: 75, y: 72 },
  garden: { x: 32, y: 80 },
  ship: { x: 88, y: 80 },
  sky: { x: 50, y: 18 },
  storm: { x: 28, y: 25 },
  banner: { x: 50, y: 30 },
  workshop: { x: 16, y: 70 },
};

function PulseRing({ elementId }: { elementId: string }) {
  const anchor = ELEMENT_ANCHORS[elementId] ?? { x: 50, y: 50 };
  return (
    <motion.div
      className="pointer-events-none absolute rounded-full border-2 border-white/70"
      style={{
        left: `${anchor.x}%`,
        top: `${anchor.y}%`,
        width: 24,
        height: 24,
        marginLeft: -12,
        marginTop: -12,
      }}
      initial={{ scale: 0.4, opacity: 0.9 }}
      animate={{ scale: 2.4, opacity: 0 }}
      transition={{ duration: MAX_PARTICLE_DURATION_MS / 1000, ease: "easeOut" }}
    />
  );
}

// ---------------------------------------------------------------------------
// Task #31 — owned-buildings rendering layer
// ---------------------------------------------------------------------------

/**
 * Coordinates inside the 400×220 viewBox for each of the 8 scene slots.
 * Hand-picked to avoid colliding with the existing stat-driven SVG art
 * (keep, workshop forge, garden, peasant, ship, storm cloud) while still
 * spreading the buildings around the perimeter so a fully-built kingdom
 * reads as "full" rather than "stacked in one corner".
 */
const SCENE_SLOT_POSITIONS: Record<BuildingSceneSlot, { x: number; y: number }> = {
  plaza:  { x: 205, y: 210 },
  tower:  { x: 380, y: 100 },
  harbor: { x: 355, y: 212 },
  walls:  { x: 20,  y: 105 },
  fields: { x: 18,  y: 212 },
  gate:   { x: 132, y: 212 },
  inner:  { x: 265, y: 105 },
  keep:   { x: 200, y: 82  },
};

// Per-tier drop-shadow (`TIER_FILTER`) and the per-building shape renderers
// live in `./buildingShapes` so the Build Kingdom screen can render the same
// illustrated silhouette on each card (Task #35).

interface OwnedBuildingsLayerProps {
  ownedBuildings: Partial<Record<BuildingId, BuildingTier>>;
  highlightBuildingId: BuildingId | null;
  highlightSeq: number;
  reducedMotion: boolean;
}

function OwnedBuildingsLayer({
  ownedBuildings,
  highlightBuildingId,
  highlightSeq,
  reducedMotion,
}: OwnedBuildingsLayerProps) {
  // Always iterate the full catalog so we can render T0 placeholders for
  // unowned slots alongside the player's owned buildings.
  const highlightSlot = useMemo(() => {
    if (!highlightBuildingId) return null;
    const b = KINGDOM_BUILDINGS.find((x) => x.id === highlightBuildingId);
    return b ? SCENE_SLOT_POSITIONS[b.sceneSlot] : null;
  }, [highlightBuildingId]);

  return (
    <g aria-hidden="true">
      {KINGDOM_BUILDINGS.map((building) => {
        const tier = ownedBuildings[building.id];
        return (
          <BuildingGlyph
            key={building.id}
            building={building}
            tier={tier ?? 0}
          />
        );
      })}
      {/* Highlight ring at the just-purchased slot — one-shot, retriggered
          via the `highlightSeq` key so repeat upgrades animate again. */}
      {highlightSlot && highlightSeq > 0 && !reducedMotion ? (
        <motion.circle
          key={`hl-${highlightSeq}-${highlightBuildingId}`}
          cx={highlightSlot.x}
          cy={highlightSlot.y - 6}
          r={6}
          fill="none"
          stroke="rgb(251,191,36)"
          strokeWidth={2}
          initial={{ r: 6, opacity: 0.9 }}
          animate={{ r: 26, opacity: 0 }}
          // <= MAX_PARTICLE_DURATION_MS (500) and one-shot.
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      ) : null}
    </g>
  );
}

function BuildingGlyph({
  building,
  tier,
}: {
  building: BuildingDef;
  /** 0 means the slot is unbuilt; renders as a faded placeholder. */
  tier: BuildingTier | 0;
}) {
  const pos = SCENE_SLOT_POSITIONS[building.sceneSlot];
  // T0 placeholder — same emoji, faded + small, so the player sees
  // "something can go here" without it competing with the built
  // structures. Per design-rule #5 we do not run a perpetual ambient
  // loop on tiered glyphs either; T3 stays visually distinct via its
  // amber glow.
  if (tier === 0) {
    return (
      <text
        x={pos.x}
        y={pos.y}
        fontSize={12}
        textAnchor="middle"
        dominantBaseline="alphabetic"
        style={{ opacity: 0.22, userSelect: "none" }}
      >
        {building.emoji}
      </text>
    );
  }
  // Owned slots render a per-building SVG that visually evolves with tier
  // (added flag, lit window, expanded structure, etc.) instead of just
  // scaling up the emoji. Origin (0,0) of each shape is treated as the
  // bottom-center / anchor point — translate to the slot position.
  return (
    <g
      transform={`translate(${pos.x}, ${pos.y})`}
      style={{ filter: TIER_FILTER[tier], userSelect: "none" }}
    >
      {renderBuildingShape(building.id, tier)}
    </g>
  );
}


function BurstOverlay({ burst }: { burst: BurstSpec }) {
  const anchor = ELEMENT_ANCHORS[burst.elementId] ?? { x: 50, y: 50 };
  const particles = Array.from({ length: burst.count });
  return (
    <div
      className="pointer-events-none absolute select-none"
      style={{ left: `${anchor.x}%`, top: `${anchor.y}%`, transform: "translate(-50%, -50%)" }}
    >
      {particles.map((_, i) => {
        const angle = (i / burst.count) * Math.PI * 2;
        const dx = Math.cos(angle) * 28;
        const dy = Math.sin(angle) * 22;
        return (
          <motion.div
            key={i}
            initial={{ x: 0, y: 0, opacity: 1, scale: 0.6 }}
            animate={{ x: dx, y: dy, opacity: 0, scale: 1 }}
            transition={{ duration: MAX_PARTICLE_DURATION_MS / 1000, ease: "easeOut" }}
            className="absolute text-base"
            style={{ transform: "translate(-50%, -50%)" }}
          >
            {burst.emoji}
          </motion.div>
        );
      })}
    </div>
  );
}
