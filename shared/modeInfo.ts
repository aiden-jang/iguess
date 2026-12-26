import type { GameModeName } from "./settings.ts";

export type PlayGroup = "ai" | "friends";

interface Mode {
  value: GameModeName;
  label: string;
  blurb: string;
  group: PlayGroup;
  audience: string;
  duration: string;
  vision: boolean;
}

// Approximate play time for the default clocks. Classic and AI Guesser give each human a turn per round.
export const MODES = [
  {
    value: "ai",
    label: "AI Guesser",
    blurb: "You draw. The AI tries to guess.",
    group: "ai",
    audience: "Solo or friends",
    duration: "3–4 min per artist",
    vision: true,
  },
  {
    value: "ai-drawer",
    label: "AI Drawer",
    blurb: "It draws. Guess before the last stroke.",
    group: "ai",
    audience: "Solo or friends",
    duration: "2–3 min",
    vision: false,
  },
  {
    value: "duel",
    label: "You vs AI",
    blurb: "Trade turns drawing and guessing against the machine.",
    group: "ai",
    audience: "Best solo",
    duration: "4–7 min",
    vision: true,
  },
  {
    value: "classic",
    label: "Classic",
    blurb: "Take turns drawing while friends race to guess.",
    group: "friends",
    audience: "2–8 players",
    duration: "3–4 min per artist",
    vision: false,
  },
  {
    value: "relay",
    label: "Drawing Relay",
    blurb: "Pass drawings and guesses around the room.",
    group: "friends",
    audience: "3–8 players",
    duration: "2–7 min",
    vision: false,
  },
  {
    value: "team-battle",
    label: "Team Battle",
    blurb: "Team up to beat the AI to the first correct guess.",
    group: "friends",
    audience: "1+ players",
    duration: "4–7 min",
    vision: true,
  },
] as const satisfies readonly Mode[];

export const modeInfo = (value: string) =>
  MODES.find((mode) => mode.value === value) ?? MODES[0];

export function usesVision(mode: string) {
  return MODES.some((entry) => entry.value === mode && entry.vision);
}
