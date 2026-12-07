import type { SwipeEvent, StatDelta } from "../types/interactions";
import type { AgeBand } from "../data/avatars";

export function resolveSwipeOutcome(
  event: SwipeEvent,
  direction: "left" | "right"
): StatDelta {
  return direction === "right" ? event.rightOutcome : event.leftOutcome;
}

export function adaptSwipeForAgeBand(
  event: SwipeEvent,
  ageBand: AgeBand
): SwipeEvent {
  const overrides = event.ageBandOverrides?.[ageBand];
  if (!overrides) return event;
  return {
    ...event,
    cardText: overrides.cardText ?? event.cardText,
    leftLabel: overrides.leftLabel ?? event.leftLabel,
    rightLabel: overrides.rightLabel ?? event.rightLabel,
    shortLesson: overrides.shortLesson ?? event.shortLesson,
    leftAdvisorReaction:
      overrides.leftAdvisorReaction ?? event.leftAdvisorReaction,
    rightAdvisorReaction:
      overrides.rightAdvisorReaction ?? event.rightAdvisorReaction,
  };
}
