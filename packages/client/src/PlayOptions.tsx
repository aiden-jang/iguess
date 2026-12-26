import { useEffect, useRef, useState } from "react";
import type { GameModeName } from "@iguess/shared";
import { MODES, modeInfo, type PlayGroup } from "./gameModes";
import { Icon } from "./Icon";
import { preloadRoom } from "./RoomGate";
import "./play-options.css";

const sketches = {
  ai: [
    "#8ad5be",
    "M11 12h26q5 0 5 6v15q0 5-6 5H12q-6 0-6-6V18q0-6 5-6M23 12V6m-2 0h4M14 21v4m19-4v4m-15 4q6 6 12 0M5 20H2v10h3m38-10h3v10h-3",
  ],
  "ai-drawer": [
    "#ffc383",
    "M7 34l3-10L32 3l10 11-23 22-13 3zM10 24l9 12m6-26 10 11m-21 8 15-15M24 39q6-8 11-3t10-4",
  ],
  duel: [
    "#ffe07d",
    "M27 3 7 26h14l-4 16 24-26H26zM8 8l5 4m25 19 5 3M33 36l2 5M5 15l3 1",
  ],
  classic: [
    "#ffae94",
    "M21 12C10 6 2 13 3 24s15 15 23 7m-16-12v2m7-2v2m-6 5q3 4 7 0M22 17q1-10 11-10 13-1 13 13T33 33 22 17m7-2v2m9-2v2m-8 6q3 5 8-1",
  ],
  relay: [
    "#b7affd",
    "M3 17 44 4 34 40 22 28 14 37 13 24zM14 24 44 4 22 28m-8 9 3-12M2 32l5-3m-1 11 3-3",
  ],
  "team-battle": [
    "#ffd354",
    "M11 6h26v9q-1 14-13 14T11 15zM11 10H3q0 13 12 13m22-13h8q0 13-12 13m-9 6v8m-10 3 2-3h16l2 3zM20 14l4 5 5-7",
  ],
} as const;
function ModeSketch({ mode }: { mode: GameModeName }) {
  const [fill, d] = sketches[mode];
  return (
    <svg className="mode-sketch" viewBox="0 0 48 44" aria-hidden="true">
      <path
        d={d}
        fill={fill}
        stroke="#241e19"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const labels = { ai: "Play with AI", friends: "Play with friends" };
const switchLabel = { ai: "Choose AI game", friends: "Choose group game" };

interface Props {
  mode: string;
  vision: string;
  online: boolean;
  canPlay: boolean;
  onPick: (value: GameModeName) => void;
}

export function PlayOptions({ mode, vision, online, canPlay, onPick }: Props) {
  const [choices, setChoices] = useState<Record<PlayGroup, GameModeName>>({
    ai: "ai",
    friends: "classic",
  });
  const selected = modeInfo(mode);
  const [openGroup, setOpenGroup] = useState<PlayGroup | null>(null);
  const group = openGroup ?? selected.group;
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (openGroup) dialog.current?.showModal();
  }, [openGroup]);
  const pick = (value: GameModeName) => {
    setChoices({
      ...choices,
      [selected.group]: selected.value,
      [group]: value,
    });
    onPick(value);
    dialog.current?.close();
  };
  const game = (key: PlayGroup) =>
    selected.group === key ? selected : modeInfo(choices[key]);
  return (
    <>
      <div className="play-paths">
        {(selected.group === "ai"
          ? (["ai", "friends"] as const)
          : (["friends", "ai"] as const)
        ).map((key) => {
          const choice = game(key);
          const preload = () => {
            if (online) preloadRoom(choice.value);
          };
          return (
            <div
              className="play-path"
              key={key}
              data-primary={selected.group === key}
            >
              <button
                type="submit"
                value={choice.value}
                disabled={!canPlay}
                aria-describedby={online ? key + "-mode" : "join-offline"}
                onPointerEnter={preload}
                onFocus={preload}
              >
                <ModeSketch mode={choice.value} />
                {labels[key]}
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={switchLabel[key] + ", " + choice.label}
                onClick={() => setOpenGroup(key)}
              >
                <span id={key + "-mode"}>{choice.label}</span>
                <Icon name="chevron" />
              </button>
            </div>
          );
        })}
      </div>
      <dialog
        className="mode-dialog"
        ref={dialog}
        aria-labelledby="choose-title"
        onClose={() => setOpenGroup(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div>
          <header>
            <h3 id="choose-title">{labels[group]}</h3>
            <button
              type="button"
              aria-label="Close game choices"
              onClick={() => dialog.current?.close()}
            >
              <Icon name="close" />
            </button>
          </header>
          <p>Choose a game, then start a room.</p>
          {MODES.filter((m) => m.group === group).map((m) => (
            <button
              key={m.value}
              className="mode-row"
              type="button"
              aria-pressed={game(group).value === m.value}
              onClick={() => pick(m.value)}
            >
              <ModeSketch mode={m.value} />
              <span>
                <strong>{m.label}</strong>
                <span>{m.blurb}</span>
                <small>
                  {m.audience} · {m.duration}
                  {m.vision
                    ? vision === "ready"
                      ? " · Live AI ready"
                      : vision === "unavailable" || vision === "offline"
                        ? " · Live AI unavailable"
                        : " · Needs live AI"
                    : m.value === "ai-drawer"
                      ? " · Built-in drawings"
                      : ""}
                </small>
              </span>
              {game(group).value === m.value && <Icon name="check" />}
            </button>
          ))}
          <p>Times are estimates with default settings.</p>
        </div>
      </dialog>
    </>
  );
}
