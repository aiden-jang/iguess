import type { DrawOp, PlayerInfo } from "./events.ts";

export interface Round {
  word: string;
  drawerId: string | null;
  guess: string | null;
  right: boolean;
  aiParticipated?: boolean;
  ops?: DrawOp[];
  artist?: string;
}

export interface Award {
  title: string;
  who: string;
  detail: string;
  playerId?: string;
}

const nameOf = (players: PlayerInfo[], id: string | null) =>
  players.find((p) => p.id === id)?.name ?? "someone";

// Gallery snapshots already exclude undone strokes. Count pen marks, not packets.
function drawingAwards(rounds: Round[], players: PlayerInfo[]) {
  const art = rounds.flatMap(({ drawerId, ops, word, artist }) => {
    if (!drawerId || drawerId.startsWith("ai-") || !ops) return [];
    const colors = new Set<string>();
    let strokes = 0;
    for (const op of ops) {
      if (op.kind === "start" && !op.erase) strokes++;
      if (op.kind === "fill" || (op.kind === "start" && !op.erase))
        colors.add(op.color.toLowerCase());
    }
    return [{ drawerId, word, artist, colors: colors.size, strokes }];
  });
  const out: Award[] = [];
  for (const [stat, minimum, title] of [
    ["colors", 3, "Color wizard"],
    ["strokes", 12, "Ink marathon"],
  ] as const) {
    const most = Math.max(0, ...art.map((a) => a[stat]));
    if (most < minimum) continue;
    const best = art.filter((a) => a[stat] === most);
    const first = best[0]!;
    if (best.some((a) => a.drawerId !== first.drawerId)) continue;
    if (out.some((a) => a.playerId === first.drawerId)) continue;
    out.push({
      title,
      playerId: first.drawerId,
      who: first.artist ?? nameOf(players, first.drawerId),
      detail: `${most} ${stat} on “${first.word}”`,
    });
  }
  return out;
}

/**
 * Only awards with something real behind them are returned: a "winner" of a category nobody
 * competed in reads as filler.
 */
export function awardsFor(rounds: Round[], players: PlayerInfo[]): Award[] {
  const out = drawingAwards(rounds, players);
  const drawn = rounds.filter(
    (r) =>
      r.drawerId &&
      !r.drawerId.startsWith("ai-") &&
      r.aiParticipated !== false &&
      (r.right || Boolean(r.guess)),
  );
  if (drawn.length === 0) return out;

  const byDrawer = new Map<string, { total: number; read: number }>();
  for (const r of drawn) {
    const e = byDrawer.get(r.drawerId!) ?? { total: 0, read: 0 };
    e.total += 1;
    if (r.right) e.read += 1;
    byDrawer.set(r.drawerId!, e);
  }

  const scored = [...byDrawer].filter(([, e]) => e.total >= 2);
  const clearest = scored.filter(([, e]) => e.read === e.total);
  if (clearest.length === 1) {
    out.push({
      title: "Perfectly legible",
      playerId: clearest[0]![0],
      who: nameOf(players, clearest[0]![0]),
      detail: `AI guessed all ${clearest[0]![1].total} drawings`,
    });
  }
  const opaque = scored.filter(([, e]) => e.read === 0);
  if (opaque.length === 1) {
    out.push({
      title: "Purely abstract",
      playerId: opaque[0]![0],
      who: nameOf(players, opaque[0]![0]),
      detail: `Stumped the AI ${opaque[0]![1].total} times`,
    });
  }

  // The AI's worst take: the wrong guess that missed by the widest margin in letters.
  const misses = drawn.filter((r) => !r.right && r.guess);
  if (misses.length) {
    const worst = misses.reduce((a, b) =>
      Math.abs(b.guess!.length - b.word.length) >
      Math.abs(a.guess!.length - a.word.length)
        ? b
        : a,
    );
    out.push({
      title: "AI’s worst take",
      who: `“${worst.guess}”`,
      detail: `it was ${worst.word}`,
    });
  }

  return out;
}
