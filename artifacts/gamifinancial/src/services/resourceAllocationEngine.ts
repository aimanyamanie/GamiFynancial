import type {
  AllocationChallenge,
  Bucket,
  StatDelta,
  BuildingResult,
} from "../types/interactions";
import type { AgeBand } from "../data/avatars";
import type { StatKey } from "../data/kingdomStats";

export interface AllocationCalcResult {
  statDeltas: StatDelta;
  penalties: StatDelta;
  combinedDeltas: StatDelta;
  buildingResults: BuildingResult[];
}

export function calculateAllocationDeltas(
  challenge: AllocationChallenge,
  allocation: Record<string, number>
): AllocationCalcResult {
  const statDeltas: StatDelta = {};
  const penalties: StatDelta = {};
  const buildingResults: BuildingResult[] = [];

  for (const bucket of challenge.buckets) {
    const allocated = allocation[bucket.id] ?? 0;
    const delta = Math.round(allocated * bucket.multiplier);

    if (delta !== 0) {
      statDeltas[bucket.statKey] =
        (statDeltas[bucket.statKey] ?? 0) + delta;
    }

    if (
      bucket.minThreshold !== undefined &&
      allocated < bucket.minThreshold &&
      bucket.penaltyDelta
    ) {
      for (const [key, val] of Object.entries(bucket.penaltyDelta)) {
        penalties[key as StatKey] =
          (penalties[key as StatKey] ?? 0) + (val ?? 0);
      }
    }

    const ratio = challenge.budget > 0 ? allocated / challenge.budget : 0;
    let status: BuildingResult["status"];
    if (
      bucket.minThreshold !== undefined &&
      allocated < bucket.minThreshold
    ) {
      status = allocated === 0 ? "critical" : "cracked";
    } else if (ratio >= 0.3) {
      status = "thriving";
    } else {
      status = "stable";
    }

    buildingResults.push({ bucketId: bucket.id, status });
  }

  const combinedDeltas: StatDelta = { ...statDeltas };
  for (const [key, val] of Object.entries(penalties)) {
    combinedDeltas[key as StatKey] =
      (combinedDeltas[key as StatKey] ?? 0) + (val ?? 0);
  }

  return { statDeltas, penalties, combinedDeltas, buildingResults };
}

export function adaptAllocationForAgeBand(
  challenge: AllocationChallenge,
  ageBand: AgeBand
): AllocationChallenge {
  const overrides = challenge.ageBandOverrides?.[ageBand];
  if (!overrides) return challenge;
  return {
    ...challenge,
    prompt: overrides.prompt ?? challenge.prompt,
    budget: overrides.budget ?? challenge.budget,
    buckets: overrides.buckets ?? challenge.buckets,
    shortLesson: overrides.shortLesson ?? challenge.shortLesson,
  };
}
