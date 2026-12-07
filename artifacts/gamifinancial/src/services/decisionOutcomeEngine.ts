import { PLAIN_1820 } from "../data/swipePlain1820";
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
  // Revision 19: ages 18–20 read the plain-language card text (PLAIN_1820). Applied here,
  // at display time, so the authored card data (and the frozen pilot snapshot) stay unchanged.
  const plain = ageBand === "18-20" ? PLAIN_1820[event.id] : undefined;
  const overrides = plain ? { ...event.ageBandOverrides?.[ageBand], ...plain } : event.ageBandOverrides?.[ageBand];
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
