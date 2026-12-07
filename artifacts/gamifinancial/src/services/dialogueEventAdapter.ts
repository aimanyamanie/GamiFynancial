import type { DialogueScene } from "../types/interactions";
import type { AgeBand } from "../data/avatars";

export function adaptDialogueForAgeBand(
  scene: DialogueScene,
  ageBand: AgeBand
): DialogueScene {
  const overrides = scene.ageBandOverrides?.[ageBand];
  if (!overrides) return scene;
  return {
    ...scene,
    lines: overrides.lines ?? scene.lines,
    choices: overrides.choices ?? scene.choices,
  };
}
