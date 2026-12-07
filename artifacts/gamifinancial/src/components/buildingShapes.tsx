/**
 * Task #35 — shared per-building SVG shapes.
 *
 * Extracted from KingdomScene so the Build Kingdom screen can render the
 * exact same illustrated silhouette on each card (and as side-by-side
 * current→next tier previews) instead of leaning on a single emoji.
 *
 * Each shape draws relative to origin (0, 0) treated as the bottom-center
 * of the structure, extending UPWARD into negative y. The `BuildingSvg`
 * wrapper supplies a viewBox that fits every tier of every building so the
 * caller only chooses pixel size + optional ghost/locked opacity.
 *
 * Tier evolution rule (matches KingdomScene): T2/T3 must change the
 * silhouette (added flag, bell tower, columns, dome, second smokestack,
 * crown, etc.), not just scale T1. T3 picks up an amber drop-shadow via
 * `TIER_FILTER` so a fully-upgraded slot reads as the gold-tier prize
 * without any perpetual ambient animation (design rule #5).
 */
import type { BuildingId, BuildingTier } from "../data/kingdomBuildings";

export const TIER_FILTER: Record<BuildingTier, string | undefined> = {
  1: undefined,
  2: "drop-shadow(0 1px 1.5px rgba(255,255,255,0.45))",
  3: "drop-shadow(0 0 5px rgba(251,191,36,0.85))",
};

// ViewBox sized to fit every tier-3 silhouette in the catalog. The
// watchtower's flagpole reaches y≈-38; the harbor extends to x≈14. Padding
// added so drop-shadows aren't clipped.
const SHAPE_VIEWBOX = "-18 -42 36 44";

export function renderBuildingShape(id: BuildingId, tier: BuildingTier) {
  switch (id) {
    case "marketStall": return <MarketStallShape tier={tier} />;
    case "watchtower":  return <WatchtowerShape tier={tier} />;
    case "harbor":      return <HarborShape tier={tier} />;
    case "school":      return <SchoolShape tier={tier} />;
    case "workshop":    return <WorkshopShape tier={tier} />;
    case "bank":        return <BankShape tier={tier} />;
    case "temple":      return <TempleShape tier={tier} />;
    case "castleWing":  return <CastleWingShape tier={tier} />;
  }
}

export interface BuildingSvgProps {
  id: BuildingId;
  /**
   * 0 means the slot is unbuilt — renders the T1 silhouette as a faded
   * "ghost" so the card still reads as a buildable plot rather than blank
   * space. 1/2/3 render that tier at full opacity.
   */
  tier: BuildingTier | 0;
  /** Edge length in CSS pixels for the square SVG. Default 56. */
  size?: number;
  /**
   * Optional opacity override (e.g. dim the next-tier preview on a locked
   * card). When omitted, ghost tiers get 0.28 and built tiers get 1.0.
   */
  opacity?: number;
  /**
   * Skip the tier drop-shadow filter. Useful for very small previews where
   * the glow would clip or muddy the silhouette.
   */
  flat?: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * Renders one building at a given tier as an inline SVG sized to the
 * `size` prop. Purely visual — has no animation, so it is reduced-motion
 * safe by construction and obeys the ≤2.0s reveal cap trivially.
 */
export function BuildingSvg({
  id,
  tier,
  size = 56,
  opacity,
  flat,
  className,
  ariaLabel,
}: BuildingSvgProps) {
  const ghost = tier === 0;
  const renderTier: BuildingTier = ghost ? 1 : tier;
  const resolvedOpacity = opacity ?? (ghost ? 0.28 : 1);
  return (
    <svg
      viewBox={SHAPE_VIEWBOX}
      width={size}
      height={size}
      role={ariaLabel ? "img" : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
      className={className}
      style={{
        filter: flat ? undefined : TIER_FILTER[renderTier],
        opacity: resolvedOpacity,
        overflow: "visible",
        userSelect: "none",
      }}
    >
      {renderBuildingShape(id, renderTier)}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Per-building shapes — origin (0,0) = bottom-center of the structure.
// ---------------------------------------------------------------------------

function MarketStallShape({ tier }: { tier: BuildingTier }) {
  return (
    <g>
      {/* Counter */}
      <rect x={-10} y={-9} width={20} height={9} fill="#8b5a2b" />
      <rect x={-10} y={-9} width={20} height={1.5} fill="#a16207" />
      {/* Awning */}
      <polygon points="-12,-9 12,-9 0,-16" fill="#dc2626" />
      {tier >= 2 ? (
        <>
          {/* White stripes on awning */}
          <line x1={-6} y1={-9} x2={-2} y2={-15} stroke="#fff" strokeWidth={1} />
          <line x1={2}  y1={-9} x2={6}  y2={-15} stroke="#fff" strokeWidth={1} />
          {/* Basket of goods on counter */}
          <rect x={-9} y={-12} width={4} height={3} fill="#fbbf24" />
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          {/* Flag pole on top of awning */}
          <line x1={0} y1={-16} x2={0} y2={-22} stroke="#451a03" strokeWidth={1} />
          <polygon points="0,-22 6,-20 0,-18" fill="#fbbf24" />
          {/* Extra crate of goods beside the stall */}
          <rect x={5} y={-12} width={5} height={3} fill="#92400e" stroke="#451a03" strokeWidth={0.4} />
        </>
      ) : null}
    </g>
  );
}

function WatchtowerShape({ tier }: { tier: BuildingTier }) {
  const h = tier === 3 ? 28 : tier === 2 ? 24 : 20;
  const w = tier === 3 ? 12 : 10;
  const hw = w / 2;
  return (
    <g>
      {/* Stone shaft */}
      <rect x={-hw} y={-h} width={w} height={h} fill="#6b7280" />
      <line x1={-hw} y1={-h + 7}  x2={hw} y2={-h + 7}  stroke="#4b5563" strokeWidth={0.5} />
      <line x1={-hw} y1={-h + 14} x2={hw} y2={-h + 14} stroke="#4b5563" strokeWidth={0.5} />
      {/* Door */}
      <rect x={-2} y={-5} width={4} height={5} fill="#1f2937" />
      {/* Crenellations */}
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={-hw + i * (w / 4)}
          y={-h - 3}
          width={w / 4 - 0.6}
          height={3}
          fill="#6b7280"
        />
      ))}
      {tier >= 2 ? (
        <>
          {/* Lit lookout window */}
          <rect x={-2} y={-h + 9} width={4} height={4} fill="#fde68a" />
          {/* Flag */}
          <line x1={0} y1={-h - 3} x2={0} y2={-h - 10} stroke="#451a03" strokeWidth={1} />
          <polygon
            points={`0,${-h - 10} 6,${-h - 8} 0,${-h - 6}`}
            fill="#dc2626"
          />
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          {/* Balcony platform mid-tower */}
          <rect x={-hw - 2} y={-h + 3} width={w + 4} height={1.5} fill="#9ca3af" />
          {/* Spyglass lens orb */}
          <circle cx={0} cy={-h - 6} r={2} fill="#fbbf24" opacity={0.85} />
        </>
      ) : null}
    </g>
  );
}

function HarborShape({ tier }: { tier: BuildingTier }) {
  return (
    <g>
      {/* Dock planks */}
      <rect x={-14} y={-3} width={28} height={3} fill="#78350f" />
      <line x1={-9} y1={-3} x2={-9} y2={0} stroke="#451a03" strokeWidth={0.4} />
      <line x1={-2} y1={-3} x2={-2} y2={0} stroke="#451a03" strokeWidth={0.4} />
      <line x1={5}  y1={-3} x2={5}  y2={0} stroke="#451a03" strokeWidth={0.4} />
      <line x1={11} y1={-3} x2={11} y2={0} stroke="#451a03" strokeWidth={0.4} />
      {/* Bollard */}
      <rect x={-13} y={-6} width={2} height={3} fill="#1c1917" />
      {/* Anchor leaning on the dock */}
      <circle cx={-7} cy={-6} r={1.5} fill="none" stroke="#27272a" strokeWidth={0.8} />
      <line x1={-7} y1={-5} x2={-7} y2={-3} stroke="#27272a" strokeWidth={0.8} />
      {tier >= 2 ? (
        <>
          {/* Small docked boat */}
          <path d="M 0 -3 L 12 -3 L 10 -7 L 2 -7 Z" fill="#7c2d12" />
          <line x1={6} y1={-7} x2={6} y2={-15} stroke="#451a03" strokeWidth={0.8} />
          <polygon points="6,-15 12,-12 6,-9" fill="#f3f4f6" />
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          {/* Lantern post at end of dock */}
          <line x1={13} y1={-3} x2={13} y2={-10} stroke="#1c1917" strokeWidth={0.8} />
          <rect x={11.5} y={-12} width={3} height={3} fill="#fbbf24" />
          {/* Crow's nest pennant on the mast */}
          <circle cx={6} cy={-17} r={1.2} fill="#7c2d12" />
          <line x1={6} y1={-17} x2={6} y2={-21} stroke="#451a03" strokeWidth={0.6} />
          <polygon points="6,-21 10,-20 6,-19" fill="#dc2626" />
        </>
      ) : null}
    </g>
  );
}

function SchoolShape({ tier }: { tier: BuildingTier }) {
  return (
    <g>
      {/* Brick body */}
      <rect x={-8} y={-12} width={16} height={12} fill="#b45309" />
      {/* Roof */}
      <polygon points="-10,-12 10,-12 0,-18" fill="#7c2d12" />
      {/* Door */}
      <rect x={-2} y={-6} width={4} height={6} fill="#451a03" />
      {/* Lit windows */}
      <rect x={-7} y={-10} width={3} height={3} fill="#fde68a" />
      <rect x={4}  y={-10} width={3} height={3} fill="#fde68a" />
      {tier >= 2 ? (
        <>
          {/* Bell tower */}
          <rect x={-2} y={-22} width={4} height={4} fill="#b45309" />
          <polygon points="-3,-22 3,-22 0,-26" fill="#7c2d12" />
          {/* Bell */}
          <circle cx={0} cy={-19.5} r={1.3} fill="#fbbf24" />
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          {/* Flag on the bell tower */}
          <line x1={0} y1={-26} x2={0} y2={-30} stroke="#451a03" strokeWidth={0.8} />
          <polygon points="0,-30 4,-28.5 0,-27" fill="#fbbf24" />
          {/* Second-story dormer window */}
          <rect x={-2} y={-15} width={4} height={2} fill="#fde68a" />
        </>
      ) : null}
    </g>
  );
}

function WorkshopShape({ tier }: { tier: BuildingTier }) {
  return (
    <g>
      {/* Hut body */}
      <rect x={-9} y={-10} width={18} height={10} fill="#7c2d12" />
      {/* Slanted roof */}
      <polygon points="-10,-10 10,-10 6,-15 -6,-15" fill="#451a03" />
      {/* Chimney */}
      <rect x={4} y={-19} width={3} height={5} fill="#3f3f46" />
      {/* Door */}
      <rect x={-2} y={-6} width={4} height={6} fill="#1c1917" />
      {tier >= 2 ? (
        <>
          {/* Glowing forge window */}
          <rect x={-7} y={-8} width={4} height={4} fill="#f97316" />
          {/* Anvil out front */}
          <rect x={-13} y={-3} width={4} height={3} fill="#27272a" />
          <rect x={-12} y={-5} width={2} height={2} fill="#27272a" />
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          {/* Second smokestack */}
          <rect x={-7} y={-19} width={3} height={6} fill="#3f3f46" />
          {/* Tool rack leaning beside */}
          <line x1={10} y1={-2} x2={12} y2={-7} stroke="#a16207" strokeWidth={1} />
          <line x1={12} y1={-2} x2={12} y2={-8} stroke="#a16207" strokeWidth={1} />
        </>
      ) : null}
    </g>
  );
}

function BankShape({ tier }: { tier: BuildingTier }) {
  return (
    <g>
      {/* Stone body */}
      <rect x={-11} y={-14} width={22} height={14} fill="#d4d4d8" />
      {/* Pediment */}
      <polygon points="-12,-14 12,-14 0,-19" fill="#a1a1aa" />
      {/* Door */}
      <rect x={-3} y={-7} width={6} height={7} fill="#3f3f46" />
      {tier >= 2 ? (
        <>
          {/* Columns */}
          {[-8, -4, 4, 8].map((cx) => (
            <rect key={cx} x={cx - 0.6} y={-13} width={1.2} height={13} fill="#e4e4e7" />
          ))}
          {/* Steps */}
          <rect x={-12} y={-1} width={24} height={1.5} fill="#a1a1aa" />
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          {/* Gold dome */}
          <path d="M -7 -19 A 7 7 0 0 1 7 -19 Z" fill="#fbbf24" />
          <rect x={-0.6} y={-26} width={1.2} height={3} fill="#fbbf24" />
          <circle cx={0} cy={-26} r={1} fill="#fde68a" />
          {/* $ insignia on pediment */}
          <text
            x={0}
            y={-15}
            fontSize={4}
            fill="#3f3f46"
            textAnchor="middle"
            fontWeight="bold"
          >
            $
          </text>
        </>
      ) : null}
    </g>
  );
}

function TempleShape({ tier }: { tier: BuildingTier }) {
  return (
    <g>
      {/* Torii posts */}
      <rect x={-7} y={-15} width={2} height={15} fill="#b91c1c" />
      <rect x={5}  y={-15} width={2} height={15} fill="#b91c1c" />
      {/* Top beams */}
      <rect x={-10} y={-18} width={20} height={2.5} fill="#7f1d1d" />
      <rect x={-9}  y={-15} width={18} height={1.5} fill="#b91c1c" />
      {tier >= 2 ? (
        <>
          {/* Small shrine roof rising behind the gate */}
          <rect x={-5} y={-10} width={10} height={10} fill="#fef3c7" opacity={0.9} />
          <polygon points="-7,-10 7,-10 0,-14" fill="#92400e" />
          {/* Shrine door */}
          <rect x={-1.5} y={-5} width={3} height={5} fill="#7c2d12" />
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          {/* Hanging lantern */}
          <line x1={0} y1={-15} x2={0} y2={-12.5} stroke="#451a03" strokeWidth={0.6} />
          <rect x={-2} y={-12.5} width={4} height={4} fill="#fbbf24" />
          {/* Secondary upper roof tier */}
          <polygon points="-8,-14 8,-14 0,-19" fill="#7c2d12" />
        </>
      ) : null}
    </g>
  );
}

function CastleWingShape({ tier }: { tier: BuildingTier }) {
  // Sits on top of the central keep — small turret rising above the
  // existing battlements. Origin (0,0) is the base of the new turret.
  return (
    <g>
      {/* Turret body */}
      <rect x={-4} y={-14} width={8} height={14} fill="#a78bfa" />
      {/* Conical roof */}
      <polygon points="-5,-14 5,-14 0,-22" fill="#7c3aed" />
      {/* Window */}
      <rect x={-1.5} y={-10} width={3} height={3} fill="#fde68a" opacity={0.9} />
      {tier >= 2 ? (
        <>
          {/* Flag pole on the cone */}
          <line x1={0} y1={-22} x2={0} y2={-28} stroke="#451a03" strokeWidth={1} />
          <polygon points="0,-28 6,-26 0,-24" fill="#fbbf24" />
        </>
      ) : null}
      {tier >= 3 ? (
        <>
          {/* Gold trim band around the turret */}
          <rect x={-5} y={-15.5} width={10} height={1.5} fill="#fbbf24" />
          {/* Crown emblem above the window */}
          <polygon
            points="-3,-7 -3,-4 -1.5,-5.5 0,-4 1.5,-5.5 3,-4 3,-7"
            fill="#fbbf24"
          />
        </>
      ) : null}
    </g>
  );
}
