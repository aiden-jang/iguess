import type { DrawOp, Point } from "@iguess/shared";
import { BOARD_HEIGHT } from "@iguess/shared/strokePath";
import { newStrokeStates, paintOp } from "./paint";

// Packets may contain one point or hundreds. Pace the pen by distance travelled,
// with a short rest between strokes and after a fill.
export function replayTimeline(ops: DrawOp[], width: number) {
  const last = new Map<string, Point>();
  let length = 0;
  const marks = ops.map((op) => {
    const times = [length];
    if (op.kind === "start") last.set(op.strokeId, op.point);
    if (op.kind === "move") {
      let from = last.get(op.strokeId);
      if (from) {
        for (const to of op.points) {
          length += Math.max(
            4,
            Math.hypot((to.x - from.x) * width, (to.y - from.y) * BOARD_HEIGHT),
          );
          times.push(length);
          from = to;
        }
        last.set(op.strokeId, from);
      }
    }
    if (op.kind === "end") last.delete(op.strokeId);
    if (op.kind === "clear") last.clear();
    if (op.kind === "end" || op.kind === "fill") length += 60;
    return times;
  });
  const duration = Math.min(
    18_000,
    Math.max(1800, 900 + Math.sqrt(length) * 78),
  );
  return { marks, length, duration };
}

export function replayPlayer(canvas: HTMLCanvasElement, ops: DrawOp[]) {
  const { width, height } = canvas;
  const paper = document.createElement("canvas");
  paper.width = width;
  paper.height = height;
  const base = paper.getContext("2d", { willReadFrequently: true });
  const view = canvas.getContext("2d");
  if (!base || !view) return;
  const { marks, length, duration } = replayTimeline(ops, width);
  let states = newStrokeStates();
  // Three checkpoints at most (~6 MiB on a Relay board), only for long logs.
  // Keep the stroke state alongside pixels so crossing a fill or curve is exact.
  const stride = ops.length < 500 ? Infinity : Math.ceil(ops.length / 4);
  const frames: {
    index: number;
    time: number;
    pixels: ImageData;
    states: typeof states;
  }[] = [];
  let index = 0;
  return {
    duration,
    seek(position: number) {
      const time = length * position;
      if (index && (!position || marks[index - 1]!.at(-1)! > time)) {
        paintOp(base, { kind: "reset" }, states, width, height);
        index = 0;
      }
      const saved =
        position &&
        frames.find((frame) => frame.index > index && frame.time <= time);
      if (saved) {
        base.putImageData(saved.pixels, 0, 0);
        states = structuredClone(saved.states);
        index = saved.index;
      }
      while (position && index < ops.length && marks[index]!.at(-1)! <= time) {
        paintOp(base, ops[index++]!, states, width, height);
        if (
          index % stride === 0 &&
          index < ops.length &&
          index > (frames[0]?.index ?? 0) &&
          states.map.size <= 16
        )
          frames.unshift({
            index,
            time: marks[index - 1]!.at(-1)!,
            pixels: base.getImageData(0, 0, width, height),
            states: structuredClone(states),
          });
      }

      // Commit only whole packets to paper. Splitting an original curve at a
      // preview point would permanently change its smoothing and future fills.
      view.globalCompositeOperation = "copy";
      view.drawImage(paper, 0, 0);
      const op = ops[index];
      if (op?.kind !== "move") return;
      const stroke = states.map.get(op.strokeId);
      const times = marks[index]!;
      if (!stroke || time <= times[0]!) return;
      const i = times.findIndex((t) => t > time) - 1;
      const a = op.points[i - 1] ?? stroke.last;
      const b = op.points[i]!;
      const f = (time - times[i]!) / (times[i + 1]! - times[i]!);
      const points = op.points.slice(0, i);
      points.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
      const preview = newStrokeStates();
      preview.map.set(op.strokeId, { ...stroke });
      const widths = op.widths?.slice(0, points.length);
      paintOp(view, { ...op, points, widths }, preview, width, height);
    },
  };
}
