import type { ChatLine } from "./roomMessages";
import { isAI } from "./roomView";

const outage = new Set([
  "🤖 the AI can't see the canvas right now. carry on without it.",
  "🤖 the machine can't see the canvas right now, so this one's a freebie.",
  "🤖 Team AI can't see the canvas right now. this round's on the house, Team Human.",
]);

const mock =
  "The AI can’t see the canvas right now, so it’s just naming things.";

// Only trust private/server signals. Player chat may contain identical text.
export function conversation(log: ChatLine[], turn: string, finished = false) {
  const scope = finished
    ? log
        .filter(
          (line) =>
            line.kind === "system" && line.text.startsWith("The word was: "),
        )
        .at(-1)?.turnId
    : turn;
  let close: ChatLine | undefined;
  let guess: string | undefined;
  let unavailable = false;
  let count = 0;
  let simulated = false;
  const messages = log.filter((line, i) => {
    const previous = log[i - 1];
    const current = scope && line.turnId === scope;
    if (line.kind === "chat") {
      if (current && line.isGuess && isAI(line.from?.id)) {
        guess = line.text;
        count++;
        unavailable = false;
      }
      return true;
    }
    if (line.text === "🔥 so close!") {
      if (current) close = line;
      return false;
    }
    if (current && outage.has(line.text)) unavailable = true;
    if (current && line.text === mock) simulated = true;
    return (
      previous?.kind !== "system" ||
      previous.text !== line.text ||
      previous.turnId !== line.turnId ||
      line.text.includes("(+")
    );
  });
  return { messages, close, guess, unavailable, count, simulated };
}

export type InkPhase = "waiting" | "observing" | "thinking" | "erased";
export function robotMood(
  { won, finished }: { won: boolean; finished: boolean },
  { count, unavailable }: ReturnType<typeof conversation>,
  ink: InkPhase,
) {
  if (won) return "correct";
  if (unavailable) return "unavailable";
  if (finished) return "defeated";
  if (count >= 2) return "confused";
  return count ? "guessing" : ink;
}
