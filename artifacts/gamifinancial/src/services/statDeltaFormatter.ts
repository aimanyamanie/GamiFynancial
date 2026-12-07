import type { StatDelta } from "../types/interactions";
import type { StatKey } from "../data/kingdomStats";
import { STAT_META } from "../data/kingdomStats";

export interface FormattedDelta {
  key: StatKey;
  label: string;
  emoji: string;
  value: number;
  direction: "up" | "down";
}

export function formatStatDeltas(delta: StatDelta): FormattedDelta[] {
  const result: FormattedDelta[] = [];
  for (const [key, value] of Object.entries(delta)) {
    if (value === undefined || value === 0) continue;
    const meta = STAT_META[key as StatKey];
    if (!meta) continue;
    result.push({
      key: key as StatKey,
      label: meta.shortLabel,
      emoji: meta.emoji,
      value,
      direction: value > 0 ? "up" : "down",
    });
  }
  return result;
}
