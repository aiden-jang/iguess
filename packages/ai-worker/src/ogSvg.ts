import type { GameModeName } from "@iguess/shared";
import { inviteArt } from "./inviteArt.ts";

const modes: Record<GameModeName, [string, string]> = {
  classic: ["Classic", "You draw. Friends guess."],
  ai: ["AI Guesser", "You draw. It guesses."],
  "ai-drawer": ["AI Drawer", "It draws. You guess."],
  relay: ["Drawing Relay", "Pass the drawing along."],
  "team-battle": ["Team Battle", "Your team against the AI."],
  duel: ["You vs AI", "Take turns with the AI."],
};

function modeCopy(mode: string) {
  // Older invitations pass a label such as “Drawing Relay” instead of an ID.
  const key = mode.trim().toLowerCase();
  const match = Object.entries(modes).find(
    ([id, [label]]) => key === id || key === label.toLowerCase(),
  );
  return match?.[1] ?? ["Join the room", "The host sets the mode."];
}

function esc(s: string): string {
  return s.replace(
    /[<>&'"]/g,
    (c) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        "'": "&apos;",
        '"': "&quot;",
      })[c]!,
  );
}

// Rounded advances in em for the bundled Inter face, with room for full-width glyphs.
function advance(char: string): number {
  if (/[iljI]/.test(char)) return 0.25;
  if (/[ft]/.test(char)) return 0.32;
  if (/[r1]/.test(char)) return 0.39;
  if (/[-_ ]/.test(char)) return 0.45;
  if (/[acs]/.test(char)) return 0.55;
  if (/[ehno]/.test(char)) return 0.58;
  if (/[mwM]/.test(char)) return 0.88;
  if (/[a-z0-9]/.test(char)) return 0.62;
  if (/[A-VXYZ]/.test(char)) return 0.75;
  return 1.04;
}

function roomTitle(room: string): string {
  const code =
    room.replace(/[\p{Cc}\p{Cs}\ufffe\uffff]/gu, " ").trim() || "lobby";
  const font =
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(
      code,
    )
      ? "iGuess Room Script, Inter"
      : "Inter";
  const chars = Array.from(code);
  const width = (row: string[]) => row.reduce((sum, c) => sum + advance(c), 0);
  const mid = Math.ceil(chars.length / 2);
  const lines =
    width(chars) > 13 ? [chars.slice(0, mid), chars.slice(mid)] : [chars];
  const ems = Math.max(...lines.map(width));
  const size = Math.min(lines.length === 1 ? 100 : 50, Math.floor(575 / ems));
  const underline = Math.min(1, (ems * size) / 550);
  const text = lines.map((line, i) => {
    const y = lines.length === 1 ? 313 + size * 0.37 : 298 + i * 58;
    return `<text x="66" y="${y}" font-family="${font}" font-size="${size}" letter-spacing="${-size * 0.0245}" stroke-width="${size * 0.0415}">${esc(line.join(""))}</text>`;
  });
  return `${text.join("")}
    <path d="M90 393Q331 365 612 383M164 403Q399 383 569 397" transform="translate(66 0) scale(${underline} 1) translate(-66 0)" fill="none" stroke="#ffcd68" stroke-width="6.8"/>`;
}

export function ogSvg(room: string, mode: string): string {
  const [label, description] = modeCopy(mode);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#465cda"/>
  ${inviteArt}
  <g font-family="Inter" fill="#fff" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">
    <text x="70" y="237" font-size="52" letter-spacing="-1.6" stroke-width="1.5">You’re invited to</text>
    ${roomTitle(room)}
    <text x="171" y="499" font-size="43" letter-spacing="-1.6" stroke-width="1.65">${esc(label)}</text>
    <text x="171" y="546" font-size="34" fill="#eff2ff" stroke="#eff2ff" stroke-width=".7" letter-spacing="-1">${esc(description)}</text>
  </g>
</svg>`;
}
