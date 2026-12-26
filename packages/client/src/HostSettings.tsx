import { useEffect, useId, useRef, useState } from "react";
import {
  SETTINGS_LIMITS,
  teamWinTarget,
  type RoomSettings,
} from "@iguess/shared";
import { PACK_NAMES } from "@iguess/shared/words";
import { customWordDraft } from "./customWords";
import { Icon } from "./Icon";
import { gameLengthLabel } from "./labels";
import { usesVision } from "./gameModes";
import { PresetPicker } from "./PresetPicker";

interface HostSettingsProps {
  settings: RoomSettings;
  /** Only the host's changes reach the server, so everyone else sees these disabled. */
  youAreHost: boolean;
  connected?: boolean;
  mode: string;
  onChange: (patch: Partial<RoomSettings> & { togglePack?: string }) => void;
}

export function HostSettings({
  settings,
  youAreHost,
  connected = true,
  mode,
  onChange,
}: HostSettingsProps) {
  const teamBattle = mode === "team-battle";
  const details = useRef<HTMLDetailsElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const turnTime = useRef<HTMLSelectElement>(null);
  const readOnly = !youAreHost || !connected;
  const wordsLabel = useId();
  const wordsHint = useId();
  const customWords = settings.customWords.join(", ");
  const [draftWords, setDraftWords] = useState(customWords);
  const currentDraft = useRef(customWords);
  const dirty = useRef(false);
  const preview = customWordDraft(draftWords);
  const saveWords = () => {
    if (!dirty.current || preview.error || readOnly) return;
    if (preview.words.join(", ") === customWords) {
      dirty.current = false;
      currentDraft.current = customWords;
      setDraftWords(customWords);
    }
    onChange({ customWords: preview.words });
  };
  useEffect(() => {
    const latest = customWordDraft(currentDraft.current);
    const acknowledged =
      !latest.error && latest.words.join(", ") === customWords;
    // A delayed acknowledgement must not replace edits made after saving.
    if (dirty.current && youAreHost && !acknowledged) return;
    dirty.current = false;
    currentDraft.current = customWords;
    setDraftWords(customWords);
  }, [customWords, youAreHost]);
  return (
    <details
      className="host-settings"
      ref={details}
      onToggle={(event) => {
        if (event.currentTarget.open) dialog.current?.showModal();
        else dialog.current?.close();
      }}
    >
      <summary aria-haspopup="dialog">
        <span>Game settings</span> <Icon name="chevron" />
        <small className="sr-only">
          {settings.turnSeconds}s / {gameLengthLabel(settings, teamBattle)}
        </small>
      </summary>
      <dialog
        className="settings-dialog"
        ref={dialog}
        aria-labelledby={title}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onClose={() => {
          if (!details.current) return;
          details.current.open = false;
          details.current
            .querySelector("summary")
            ?.focus({ preventScroll: true });
        }}
      >
        <div className="settings-fields">
          <div className="settings-title">
            <h2 id={title}>The house rules.</h2>
            <button
              type="button"
              aria-label="Close settings"
              onClick={() => dialog.current?.close()}
            >
              <Icon name="close" />
            </button>
          </div>
          <p className="settings-guidance">
            {!connected
              ? "Reconnecting. Changes are paused."
              : !youAreHost
                ? "The host chooses these rules. You can review them here."
                : mode === "ai-drawer"
                  ? "Presets switch to timed rounds. The AI draws from its doodle collection."
                  : "Presets switch to timed rounds and keep your custom words."}
          </p>
          {!readOnly && (
            <PresetPicker
              mode={mode}
              settings={settings}
              onChange={onChange}
              onCustom={() => turnTime.current?.focus()}
            />
          )}
          <p className="settings-summary" role="status">
            {settings.turnSeconds}s turns ·{" "}
            {gameLengthLabel(settings, teamBattle)}
          </p>
          <div className="settings-grid">
            <label>
              Turn time
              <select
                ref={turnTime}
                disabled={readOnly}
                value={settings.turnSeconds}
                onChange={(e) =>
                  onChange({ turnSeconds: Number(e.target.value) })
                }
              >
                {[30, 45, 60, 90, 120].map((n) => (
                  <option key={n} value={n}>
                    {n}s
                  </option>
                ))}
              </select>
            </label>
            <label>
              Game length
              <select
                disabled={readOnly || settings.scoreTarget > 0}
                value={settings.scoreTarget > 0 ? "" : `r${settings.rounds}`}
                onChange={(e) =>
                  onChange({ rounds: Number(e.target.value.slice(1)) })
                }
              >
                {settings.scoreTarget > 0 && (
                  <option value="">
                    Up to {SETTINGS_LIMITS.rounds.max} rounds
                  </option>
                )}
                {[1, 2, 3, 4, 5, 6, 8].map((n) => (
                  <option key={n} value={`r${n}`}>
                    {n} {n === 1 ? "round" : "rounds"}
                  </option>
                ))}
              </select>
            </label>
            {usesVision(mode) && (
              <label>
                AI skill
                <select
                  disabled={readOnly}
                  value={settings.aiSkill}
                  onChange={(e) =>
                    onChange({
                      aiSkill: e.target.value as typeof settings.aiSkill,
                    })
                  }
                >
                  <option value="easy">Blindfolded</option>
                  <option value="normal">Normal</option>
                  <option value="brutal">Scary good</option>
                </select>
              </label>
            )}
            <label>
              Play until
              <select
                disabled={readOnly}
                value={settings.scoreTarget}
                onChange={(e) =>
                  onChange({ scoreTarget: Number(e.target.value) })
                }
              >
                <option value="0">All rounds played</option>
                {(teamBattle ? [300, 500, 800] : [300, 500, 1000]).map((n) => (
                  <option key={n} value={n}>
                    {teamBattle
                      ? `${teamWinTarget(n)} team wins`
                      : `${n} points`}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {mode !== "ai-drawer" && (
            <>
              <div className="word-packs" role="group" aria-label="Word packs">
                <h3 className="pack-heading">Word packs</h3>
                <button
                  type="button"
                  className="all-words"
                  aria-pressed={settings.packs.length === 0}
                  disabled={readOnly}
                  onClick={() => onChange({ packs: [] })}
                >
                  {settings.packs.length === 0 && <Icon name="check" />}
                  All words
                </button>
                {PACK_NAMES.map((pack) => {
                  const selected = settings.packs.includes(pack);
                  return (
                    <button
                      type="button"
                      key={pack}
                      aria-pressed={selected}
                      disabled={readOnly}
                      onClick={() => onChange({ togglePack: pack })}
                    >
                      {selected && <Icon name="check" />}
                      {pack[0]!.toUpperCase() + pack.slice(1)}
                    </button>
                  );
                })}
              </div>
              <label>
                <span id={wordsLabel}>Custom words</span>
                <textarea
                  aria-labelledby={wordsLabel}
                  rows={2}
                  disabled={readOnly}
                  placeholder="Add your own, separated by commas."
                  value={draftWords}
                  onChange={(event) => {
                    dirty.current = true;
                    currentDraft.current = event.target.value;
                    setDraftWords(event.target.value);
                  }}
                  aria-describedby={wordsHint}
                  aria-invalid={!!preview.error}
                  onBlur={saveWords}
                  onKeyDown={(event) => {
                    if (
                      event.key !== "Enter" ||
                      event.nativeEvent.isComposing ||
                      event.keyCode === 229
                    )
                      return;
                    event.preventDefault();
                    saveWords();
                  }}
                />
              </label>
              <p
                className="custom-word-feedback"
                id={wordsHint}
                role={preview.error ? "alert" : undefined}
              >
                {preview.error
                  ? `Not applied. ${preview.error} The room still uses its saved words.`
                  : youAreHost
                    ? `${preview.words.length} of ${SETTINGS_LIMITS.customWords.maxCount} custom words. Your changes apply to the next game.`
                    : `${preview.words.length} custom words. The host chooses these words.`}
              </p>
            </>
          )}
          <button
            type="button"
            className="settings-done"
            onClick={() => dialog.current?.close()}
          >
            Done
          </button>
        </div>
      </dialog>
    </details>
  );
}
