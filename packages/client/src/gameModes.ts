import type { WordTier } from "@iguess/shared";
export const TIER_LABEL: Record<WordTier, string> = {
  easy: "1x",
  medium: "1.25x",
  hard: "1.6x",
};

export {
  MODES,
  modeInfo,
  usesVision,
  type PlayGroup,
} from "@iguess/shared/modeInfo";

const NAME_ADJ = [
  "sleepy",
  "feral",
  "average",
  "soggy",
  "spicy",
  "chaotic",
  "lukewarm",
  "polite",
  "tiny",
  "unhinged",
  "moist",
  "adequate",
];
const NAME_NOUN = [
  "goblin",
  "pigeon",
  "raccoon",
  "doodler",
  "gamer",
  "wizard",
  "shrimp",
  "menace",
  "legend",
  "noodle",
  "gremlin",
  "duck",
];
export function randomName(): string {
  const a = NAME_ADJ[Math.floor(Math.random() * NAME_ADJ.length)];
  const n = NAME_NOUN[Math.floor(Math.random() * NAME_NOUN.length)];
  return `${a}_${n}${Math.floor(Math.random() * 90 + 10)}`;
}
