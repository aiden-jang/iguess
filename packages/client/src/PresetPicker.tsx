import { useId } from "react";
import type { RoomSettings } from "@iguess/shared";
import { Icon } from "./Icon";
import { currentPreset, presetNames, presetPatch } from "./lobbyPresets";

interface Props {
  mode: string;
  settings: RoomSettings;
  onChange: (patch: Partial<RoomSettings>) => void;
  onCustom: () => void;
}

export function PresetPicker({ mode, settings, onChange, onCustom }: Props) {
  const id = useId();
  const active = currentPreset(settings, mode);
  return (
    <div className="preset-picker" role="group" aria-label="Game presets">
      {presetNames.map((name, index) => {
        const patch = presetPatch(name, mode);
        const effects = [
          patch.turnSeconds + "s",
          patch.rounds === 1 ? "1 round" : patch.rounds + " rounds",
          patch.packs && (patch.packs.length ? "Hard mode pack" : "All packs"),
          patch.aiSkill &&
            (patch.aiSkill === "brutal" ? "Scary good AI" : "Normal AI"),
        ];
        return (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-describedby={id + index}
            aria-pressed={name === active}
            onClick={() => onChange(patch)}
          >
            <strong>
              {name} {name === active && <Icon name="check" />}
            </strong>
            <small id={id + index}>{effects.filter(Boolean).join(" · ")}</small>
          </button>
        );
      })}
      <button
        type="button"
        className="custom-preset"
        onClick={onCustom}
        aria-label="Custom"
        aria-current={active === "Custom"}
        aria-describedby={id + "custom"}
      >
        <strong>Custom {active === "Custom" && <Icon name="check" />}</strong>
        <small id={id + "custom"}>Adjust the rules below</small>
      </button>
    </div>
  );
}
