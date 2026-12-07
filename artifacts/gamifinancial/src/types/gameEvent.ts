/**
 * GameEvent — a single discriminated union over every interactive event the
 * turn engine can surface. Screens and the engine switch on `e.kind`.
 *
 * Adding a new event kind:
 *   1. Add the new shape to ../types/interactions.ts with `kind: 'X'`.
 *   2. Add `'X'` to the GameEventKind union and the eventKind() switch.
 *   3. Add an `isX` type guard.
 *   4. Update the turn engine and content linter to handle the new kind.
 */
import type {
  SwipeEvent,
  AllocationChallenge,
  DialogueScene,
} from "./interactions";

export type GameEvent = SwipeEvent | AllocationChallenge | DialogueScene;

export type GameEventKind = GameEvent["kind"];

/**
 * Read the discriminator off any GameEvent. Uses an exhaustive switch so
 * adding a new GameEvent variant produces a compile error here rather than
 * silently flowing through.
 */
export function eventKind(e: GameEvent): GameEventKind {
  switch (e.kind) {
    case "swipe":
      return "swipe";
    case "allocation":
      return "allocation";
    case "dialogue":
      return "dialogue";
    default: {
      const _exhaustive: never = e;
      void _exhaustive;
      throw new Error(`Unknown GameEvent kind: ${(e as { kind: string }).kind}`);
    }
  }
}

export function isSwipeEvent(e: GameEvent): e is SwipeEvent {
  return e.kind === "swipe";
}

export function isAllocationChallenge(e: GameEvent): e is AllocationChallenge {
  return e.kind === "allocation";
}

export function isDialogueScene(e: GameEvent): e is DialogueScene {
  return e.kind === "dialogue";
}
