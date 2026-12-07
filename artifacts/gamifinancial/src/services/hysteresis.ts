import { HYSTERESIS_BAND } from "../config/designRules";

export type TriggerDirection = "above" | "below";

export interface TriggerSpec {
  id: string;
  threshold: number;
  direction: TriggerDirection;
}

function isAbove(value: number, threshold: number): boolean {
  return value >= threshold;
}
function isBelow(value: number, threshold: number): boolean {
  return value <= threshold;
}

/**
 * Pure hysteresis evaluator. Given the previous active state and the
 * current value, returns whether the trigger is active now using a
 * 5-point band so values oscillating around the threshold do not flicker.
 *
 *   above-threshold trigger:  enter at value >= T, exit at value <= T - BAND
 *   below-threshold trigger:  enter at value <= T, exit at value >= T + BAND
 */
export function evaluateTrigger(
  spec: TriggerSpec,
  value: number,
  wasActive: boolean,
): boolean {
  if (spec.direction === "above") {
    if (wasActive) {
      return !isBelow(value, spec.threshold - HYSTERESIS_BAND);
    }
    return isAbove(value, spec.threshold);
  }
  if (wasActive) {
    return !isAbove(value, spec.threshold + HYSTERESIS_BAND);
  }
  return isBelow(value, spec.threshold);
}

/** Evaluate a map of triggers against the current values + previous state. */
export function evaluateAll(
  specs: readonly TriggerSpec[],
  values: Record<string, number>,
  prev: Record<string, boolean>,
): Record<string, boolean> {
  const next: Record<string, boolean> = {};
  for (const spec of specs) {
    const v = values[spec.id] ?? 0;
    next[spec.id] = evaluateTrigger(spec, v, !!prev[spec.id]);
  }
  return next;
}
