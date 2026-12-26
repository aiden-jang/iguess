import type { Award } from "@iguess/shared/awards";

type Pen = CanvasRenderingContext2D;
export const ink = "#241e19";
export const accent = "#c32e19";
export const muted = "#655641";
const gold = "#ffd354";
const margin = 44;

export function typeStyle(
  ctx: Pen,
  size: number,
  weight: number,
  color = ink,
  family = "Inter",
  tracking = -0.025,
) {
  ctx.font = `${weight} ${size}px "${family} Variable", system-ui, sans-serif`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = `${size * tracking}px`;
  ctx.fillStyle = color;
}

export function wrapCaption(
  ctx: Pick<Pen, "measureText">,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const parts = Array.from(
    new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(
      text.trim(),
    ),
    ({ segment }) => segment,
  );
  const lines: string[] = [];
  let start = 0;
  while (start < parts.length && lines.length < maxLines) {
    while (parts[start] === " ") start++;
    let end = start;
    const last = lines.length === maxLines - 1;
    const suffix = (at: number) => (last && at < parts.length ? "…" : "");
    while (
      end < parts.length &&
      ctx.measureText(parts.slice(start, end + 1).join("") + suffix(end + 1))
        .width <= maxWidth
    )
      end++;
    if (end === start) {
      // A single grapheme can be wider than the cell. An ellipsis still stays inside it.
      if (ctx.measureText("…").width <= maxWidth) lines.push("…");
      break;
    }
    if (end < parts.length && !last) {
      const space = parts.lastIndexOf(" ", end);
      if (space > start) end = space;
    }
    lines.push(parts.slice(start, end).join("").trimEnd() + suffix(end));
    start = end;
    if (last) break;
  }
  return lines;
}

// Let canvas fit small overruns, but keep longer labels readable.
export function fittedLabel(
  ctx: Pick<Pen, "measureText">,
  text: string,
  width: number,
) {
  return ctx.measureText(text).width <= width * 1.15
    ? text
    : (wrapCaption(ctx, text, width, 1)[0] ?? "");
}

function path(ctx: Pen, d: string, color: string, stroke = 0) {
  const shape = new Path2D(d);
  if (stroke) {
    ctx.lineWidth = stroke;
    ctx.strokeStyle = color;
    ctx.stroke(shape);
  } else {
    ctx.fillStyle = color;
    ctx.fill(shape);
  }
}

export function guessFace(ctx: Pen, x: number, y: number, right: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.085);
  ctx.scale(30 / 80, 30 / 80);
  path(ctx, "M13 12Q39 2 66 13L72 56Q40 74 8 56Z", gold);
  path(ctx, "m27 30 1 4m24-4-1 4", ink, 6);
  path(ctx, right ? "M28 45q12 13 24 0" : "m30 48 20-1", ink, 4.2);
  ctx.restore();
}

export function scoreRows(
  ctx: Pick<Pen, "measureText">,
  scores: string,
  width: number,
) {
  const entries = scores
    .split("  ·  ")
    .map((entry) => entry.replace(/^🤖 (\d+)$/, "AI $1"));
  const lines: string[] = [];
  for (const entry of entries) {
    const last = lines.at(-1);
    if (
      !last ||
      (lines.length < 4 &&
        ctx.measureText(last + "  ·  " + entry).width > width)
    )
      lines.push(entry);
    else lines[lines.length - 1] = last + "  ·  " + entry;
  }
  return lines;
}

export function heading(
  ctx: Pen,
  icon: HTMLImageElement | null,
  scores: string,
  width: number,
) {
  ctx.save();
  typeStyle(ctx, 45, 600, ink, "Fredoka", -0.045);
  ctx.fillText("iguess", margin, 65);
  if (icon)
    ctx.drawImage(
      icon,
      margin + ctx.measureText("iguess").width + 11,
      31,
      37,
      37,
    );

  const compact = width < 900;
  typeStyle(ctx, compact ? 40 : 63, 650, ink, "Fredoka", -0.032);
  const title = "The exhibition.";
  const span = Math.min(ctx.measureText(title).width, compact ? 263 : 460);
  ctx.fillText(title, 42, 140, span);
  const start = 42 + span * 0.333;
  path(
    ctx,
    `M${start} 154Q${start + 91} 138 ${span + 35} 150 M${start + 28} 160Q${start + 141} 148 ${span + 19} 156`,
    "#ffd354",
    4.75,
  );

  if (scores) {
    const end = width - margin;
    ctx.textAlign = "right";
    typeStyle(ctx, 15, 600, muted, "Inter", 0.005);
    ctx.fillText("Final scores", end, 51);
    typeStyle(ctx, compact ? 18 : 22, 620, ink, "Inter", -0.03);
    const available = end - span - 80;
    scoreRows(ctx, scores, available).forEach((line, i) =>
      ctx.fillText(line, end, 87 + i * 25, available),
    );
  }
  ctx.restore();
}

function awardStar(ctx: Pen) {
  const star =
    "M66 -35 74 -19 92 -16 79 -3 81 15 65 6 48 13 52 -5 40 -18 58 -20Z";
  path(ctx, star, gold);
  path(ctx, star, ink, 2.6);
  path(ctx, "M61 -11l0 2M71 -11l0 2M62 -3l8 .4", ink, 2.6);
  path(ctx, "M42 -28l-5-5M88 -27l6-6", accent, 2.5);
}

export function footer(ctx: Pen, y: number, width: number, awards: Award[]) {
  ctx.save();
  const end = width - margin;
  const domain = "iguess.aidenjang.com";
  path(ctx, `M44 ${y}H${end}`, "#241e19", 1.5);
  typeStyle(ctx, 18, 500, muted);
  const addressWidth = ctx.measureText(domain).width;
  const showAddress = width >= 900;
  if (showAddress) ctx.fillText(domain, end - addressWidth, y + 56);
  ctx.translate(0, y + 57);
  awards.forEach((award, index) => {
    awardStar(ctx);
    const title = award.title.replace(
      /^\p{Extended_Pictographic}\uFE0F?\s+/u,
      "",
    );
    const edge = end - (showAddress && !index ? addressWidth + 24 : 0);
    typeStyle(ctx, 22, 650);
    ctx.fillText(title.charAt(0).toUpperCase() + title.slice(1), 108, 0, 124);
    typeStyle(ctx, 23, 620, accent);
    const labelWidth = ctx.measureText(award.who).width;
    ctx.fillText(fittedLabel(ctx, award.who, edge - 244), 244, 0, edge - 244);
    typeStyle(ctx, 21, 475, muted);
    const detail = "·  " + award.detail;
    const left = 256 + labelWidth;
    if (left + ctx.measureText(detail).width <= edge)
      ctx.fillText(detail, left, 0);
    else
      ctx.fillText(
        fittedLabel(ctx, award.detail, edge - 108),
        108,
        27,
        edge - 108,
      );
    ctx.translate(0, 86);
  });
  ctx.restore();
}
