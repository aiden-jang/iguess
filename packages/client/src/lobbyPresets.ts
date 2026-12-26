import type { RoomSettings } from "@iguess/shared";
import { usesVision } from "./gameModes";

const PRESETS = {
  "Quick game": { rounds: 1, turnSeconds: 30 },
  Classic: { rounds: 3, turnSeconds: 60 },
  Party: { rounds: 5, turnSeconds: 90 },
  Chaos: { rounds: 3, turnSeconds: 30 },
};
type Preset = keyof typeof PRESETS;
export const presetNames = Object.keys(PRESETS) as Preset[];

// Leave customWords out of the patch, including when a save is still in flight.
export function presetPatch(name: Preset, mode: string) {
  const chaos = name === "Chaos";
  return {
    ...PRESETS[name],
    scoreTarget: 0,
    ...(mode !== "ai-drawer" && { packs: chaos ? ["hard mode"] : [] }),
    ...(usesVision(mode) && { aiSkill: chaos ? "brutal" : "normal" }),
  } satisfies Partial<RoomSettings>;
}

export function currentPreset(settings: RoomSettings, mode: string) {
  return (
    presetNames.find((name) => {
      const patch = presetPatch(name, mode);
      return (
        patch.turnSeconds === settings.turnSeconds &&
        patch.rounds === settings.rounds &&
        patch.scoreTarget === settings.scoreTarget &&
        (!patch.aiSkill || patch.aiSkill === settings.aiSkill) &&
        (!patch.packs ||
          (settings.packs.length === patch.packs.length &&
            settings.packs[0] === patch.packs[0]))
      );
    }) ?? "Custom"
  );
}

export function wordSummary(settings: RoomSettings, mode: string) {
  if (mode === "ai-drawer") return "Curated doodles";
  const { packs, customWords } = settings;
  const packLabel =
    packs.length === 0
      ? "All packs"
      : packs.length === 1
        ? packs[0]
        : packs.length + " packs";
  return (
    packLabel +
    (customWords.length ? " + " + customWords.length + " custom" : "")
  );
}
