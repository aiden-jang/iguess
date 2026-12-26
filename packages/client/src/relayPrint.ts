import type { RelayEntry } from "@iguess/shared/relay";
import { RELAY_BOARD_WIDTH } from "@iguess/shared/strokePath";
import { renderDrawing } from "./canvasExport";
import { typeStyle, wrapCaption, ink, muted } from "./evidenceArtwork";
import { encodePng } from "./canvasPng";

type Strip = { word: string; entries: RelayEntry[] };
const gold = "#ffd354";
const paper = "#fff6df";
const drawingHeight = 226;
const hasRestart = (entry: RelayEntry) => "restart" in entry && !!entry.restart;
function rowHeight(entry: RelayEntry) {
  return (
    (entry.kind === "drawing" ? drawingHeight : 132) +
    (hasRestart(entry) ? 85 : 0)
  );
}

export async function renderChain(
  { word, entries }: Strip,
  actor: (leg: number) => { name: string },
) {
  const canvas = document.createElement("canvas");
  const height = 240 + entries.reduce((sum, e) => sum + rowHeight(e), 0);
  canvas.width = 1080;
  canvas.height = 2 * height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  const ctx = context;
  await Promise.allSettled([
    document.fonts.load('650 30px "Fredoka Variable"'),
    document.fonts.load('650 15px "Inter Variable"'),
  ]);
  ctx.scale(2, 2);
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 540, height);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  function panel(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = ink;
    ctx.fillRect(x + 4, y + 4, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
  }
  function caption(
    text: string,
    x: number,
    y: number,
    width: number,
    size: number,
    maxHeight: number,
  ) {
    let lines: string[] = [];
    for (; size >= 12; size--) {
      typeStyle(ctx, size, 650, ink, "Fredoka");
      lines = wrapCaption(
        ctx,
        text,
        width,
        Math.max(1, Math.floor(maxHeight / (size * 1.15))),
      );
      if (size === 12 || !lines.at(-1)?.endsWith("…")) break;
    }
    lines.forEach((s, i) =>
      ctx.fillText(
        s,
        x,
        y + size * (0.34 + (i - (lines.length - 1) / 2) * 1.15),
        width,
      ),
    );
  }
  typeStyle(ctx, 33, 700, ink, "Fredoka", -0.055);
  ctx.fillText("iguess", 22, 42);
  ctx.textAlign = "right";
  typeStyle(ctx, 15, 720, ink);
  ctx.fillText("DRAWING RELAY   /   " + entries.length + " PASSES", 516, 39);
  panel(22, 61, 492, 116, gold);
  ctx.textAlign = "center";
  typeStyle(ctx, 13, 720);
  ctx.fillText("STARTING WORD", 268, 85);
  caption(word, 268, 130, 461, 34, 70);
  let y = 200;
  for (const [i, entry] of entries.entries()) {
    const drawing = entry.kind === "drawing";
    const h = rowHeight(entry);
    const final = i === entries.length - 1;
    ctx.save();
    ctx.translate(0, y);
    ctx.textAlign = "left";
    panel(22, 0, 492, h - 17, final ? "#b6e8d5" : "#fffdf6");
    panel(37, 16, 42, 36, drawing ? "#ffa587" : gold);
    typeStyle(ctx, 21, 700, ink, "Fredoka");
    ctx.fillText(String(i + 1).padStart(2, "0"), 46, 41, 25);
    typeStyle(ctx, 12, 700, muted);
    ctx.fillText(
      final
        ? "FINAL PASS"
        : drawing
          ? "DREW"
          : entry.kind === "guess"
            ? "GUESSED"
            : "MISSED",
      92,
      40,
      85,
    );
    caption(actor(i).name, 38, 80, 139, 19, 46);
    if (drawing) {
      const board = renderDrawing(entry.ops, RELAY_BOARD_WIDTH);
      panel(201, 9, 285, 190, "#fff");
      ctx.drawImage(board, 202, 10, 282, 188);
    } else {
      ctx.textAlign = "center";
      caption(
        entry.kind === "guess" ? "“" + entry.text + "”" : "Pass skipped",
        343,
        56,
        304,
        25,
        96,
      );
    }
    if ("restart" in entry && entry.restart) {
      ctx.textAlign = "left";
      typeStyle(ctx, 14, 650, muted);
      ctx.fillText("Restarted with", 38, h - 53);
      caption(entry.restart, 194, h - 59, 301, 21, 70);
    }
    ctx.restore();
    y += h;
  }
  typeStyle(ctx, 14, 600, muted);
  ctx.fillText("iguess.aidenjang.com", 270, height - 16);
  return encodePng(canvas);
}
