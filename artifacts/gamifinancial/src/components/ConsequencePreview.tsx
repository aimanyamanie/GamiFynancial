import { STAT_META, STAT_ORDER, type StatKey } from "../data/kingdomStats";
import { useGame } from "../context/GameContext";

// Post-pilot revision 4: each score change on a choice ("Debt +20") is coloured by
// whether it is good for that score, not by its sign. +20 Debt shows red; -5 Risk
// shows green. Text that does not match "Label ±N" is shown as before.

const BY_LABEL: Record<string, StatKey> = Object.fromEntries(
  STAT_ORDER.flatMap((k) => [
    [STAT_META[k].shortLabel.toLowerCase(), k],
    [k.toLowerCase(), k],
  ]).concat([["invest", "investment"]]),
) as Record<string, StatKey>;

type Part = { text: string; good: boolean | null; key?: StatKey };

export function parseConsequencePreview(preview: string): Part[] {
  return preview
    .split(/\s*[,·]\s*/)
    .filter(Boolean)
    .map((raw) => {
      const m = raw.match(/^([A-Za-z]+)\s*([+\-−]\s*\d+)$/) ?? raw.match(/^([+\-−]\s*\d+)\s*([A-Za-z]+)$/);
      if (!m) return { text: raw, good: null };
      const [label, num] = /^[A-Za-z]/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]];
      const key = BY_LABEL[label.toLowerCase()];
      const value = Number(num.replace("−", "-").replace(/\s/g, ""));
      if (!key || !Number.isFinite(value) || value === 0) return { text: raw, good: null };
      const good = value > 0 === (STAT_META[key].goodDirection === "up");
      return { text: `${STAT_META[key].shortLabel} ${value > 0 ? "+" : "−"}${Math.abs(value)}`, good, key };
    });
}

export function ConsequencePreview({ preview, align }: { preview: string; align: "start" | "end" }) {
  const parts = parseConsequencePreview(preview);
  // Revision 17: show the stat's current value so players know what it changes from.
  const stats = useGame().state.player.stats as Partial<Record<StatKey, number>> | undefined;
  return (
    <span className={`flex flex-wrap gap-x-1.5 gap-y-0.5 text-[10px] font-semibold ${align === "end" ? "justify-end" : ""}`}>
      {parts.map((p, i) => (
        <span
          key={i}
          className={
            p.good === null ? "opacity-70" : p.good ? "text-emerald-300" : "text-rose-300"
          }
        >
          {p.text}
          {p.key && typeof stats?.[p.key] === "number" && (
            <span className="opacity-70 font-normal"> (now {Math.round(stats[p.key]!)})</span>
          )}
        </span>
      ))}
    </span>
  );
}
