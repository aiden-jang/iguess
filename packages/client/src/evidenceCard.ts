import type { Award } from "@iguess/shared/awards";
import { encodePng } from "./canvasPng";
import { isAI } from "./roomView";
import {
  accent,
  footer,
  guessFace,
  heading,
  ink,
  muted,
  typeStyle,
  fittedLabel,
  wrapCaption,
} from "./evidenceArtwork";

export { wrapCaption };

export interface EvidenceItem {
  word: string;
  artist?: string;
  png: string;
  guess: string | null;
  right: boolean;
  aiParticipated?: boolean;
  drawerId?: string | null;
}

export const PRINT_LIMIT = 8;
const cell = 260;
const columnStep = 280;
const correct = "#237453";

async function loadImage(src: string) {
  if (!src) return null;
  const image = new Image();
  image.src = src;
  try {
    await image.decode();
    return image.naturalWidth && image.naturalHeight ? image : null;
  } catch {
    return null;
  }
}

export function describeEvidence(item: EvidenceItem) {
  const machine = isAI(item.drawerId);
  const credit = item.artist
    ? "by " + item.artist
    : machine
      ? "by AI"
      : "uncredited";
  const guessing = !machine && item.aiParticipated !== false;
  const right = guessing && item.right;
  let caption = "AI had no guess.";
  if (machine) caption = "Drawn by AI";
  else if (!guessing) caption = "Human-made. Somehow.";
  else if (right) caption = "AI got it";
  else if (item.guess) caption = `“${item.guess}”`;
  return { credit, guessing, right, caption };
}

function paintPrint(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  index: number,
) {
  ctx.beginPath();
  ctx.fillStyle = ink;
  ctx.fillRect(4, 4, 262, 252);
  ctx.rect(0, 0, 262, 252);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  typeStyle(ctx, 20, 550, accent, "Fredoka", -0.005);
  ctx.fillText(String(index + 1).padStart(2, "0"), 16, 32);

  if (image) {
    const scale = Math.min(258 / image.naturalWidth, 208 / image.naturalHeight);
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    ctx.drawImage(image, 131 - w / 2, Math.max(40, 134 - h / 2), w, h);
  } else {
    typeStyle(ctx, 18, 500, muted);
    ctx.textAlign = "center";
    ctx.fillText("Preview unavailable", 131, 134);
    ctx.textAlign = "left";
  }
}

function paintCaptions(ctx: CanvasRenderingContext2D, item: EvidenceItem) {
  const { credit, guessing, right, caption } = describeEvidence(item);
  typeStyle(ctx, 18, 500, muted, "Inter", -0.02);
  const creditWidth = ctx.measureText(credit).width;
  typeStyle(ctx, 32, 565, ink, "Fredoka", -0.013);
  const stacked = ctx.measureText(item.word).width + creditWidth > cell - 16;
  if (stacked) typeStyle(ctx, 26, 565, ink, "Fredoka", -0.013);
  ctx.fillText(
    fittedLabel(ctx, item.word, cell - 2),
    2,
    stacked ? 282 : 298,
    cell - 2,
  );
  typeStyle(ctx, stacked ? 16 : 18, 500, muted, "Inter", -0.02);
  ctx.textAlign = stacked ? "left" : "right";
  ctx.fillText(
    fittedLabel(ctx, credit, cell - 2),
    stacked ? 2 : cell,
    stacked ? 305 : 297,
    cell - 2,
  );
  ctx.textAlign = "left";

  if (!guessing && !isAI(item.drawerId)) return;
  const x = guessing ? 38 : 2;
  if (guessing) guessFace(ctx, 1, 317, right);
  typeStyle(ctx, 20, 500, right ? correct : muted, "Inter", -0.028);
  wrapCaption(ctx, caption, cell - x, 2).forEach((line, i) =>
    ctx.fillText(line, x, 339 + i * 23),
  );
  if (right) {
    const checkX = x + ctx.measureText(caption).width + 16;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = correct;
    ctx.stroke(new Path2D(`M${checkX} 332l5 5 10-12`));
  }
}

export async function renderEvidencePng(
  items: EvidenceItem[],
  subtitle: string,
  awards: Award[] = [],
): Promise<Blob> {
  const shown = items.slice(0, PRINT_LIMIT);
  const rowStep = shown.every(
    (item) => item.aiParticipated === false && !isAI(item.drawerId),
  )
    ? 350
    : 400;
  const cols = Math.min(4, Math.max(1, shown.length));
  const rows = Math.ceil(shown.length / cols);
  const width = Math.max(640, cols * columnStep + 68);
  const height = 198 + rows * rowStep + awards.length * 86;

  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");

  const [icon, images] = await Promise.all([
    loadImage("/icon.svg?v=4"),
    Promise.all(shown.map((item) => loadImage(item.png))),
    Promise.allSettled([
      document.fonts.load('600 45px "Fredoka Variable"'),
      document.fonts.load('620 22px "Inter Variable"'),
    ]),
  ]);
  ctx.scale(2, 2);
  ctx.fillStyle = "#fff6df";
  ctx.fillRect(0, 0, width, height);
  ctx.lineJoin = ctx.lineCap = "round";
  heading(ctx, icon, subtitle, width);
  shown.forEach((item, i) => {
    const row = Math.floor(i / cols);
    const count = Math.min(cols, shown.length - row * cols);
    const start = (width - count * columnStep) / 2 + 9;
    ctx.save();
    ctx.translate(start + (i % cols) * columnStep, 189 + row * rowStep);
    paintPrint(ctx, images[i], i);
    paintCaptions(ctx, item);
    ctx.restore();
  });
  if (awards.length) footer(ctx, 165 + rows * rowStep, width, awards);
  if (items.length > shown.length) {
    typeStyle(ctx, 14, 500, muted);
    ctx.fillText(
      `${shown.length} of ${items.length} drawings · the complete exhibition stays in the room`,
      44,
      height - 14,
      width - 88,
    );
  }
  return encodePng(canvas);
}
