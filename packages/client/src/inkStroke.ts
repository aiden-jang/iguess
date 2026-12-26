import type { DrawOp, Point } from "@iguess/shared";

type Move = Extract<DrawOp, { kind: "move" }>;
type Preview = (op: Move) => void;
export type SendInk = (op: DrawOp) => boolean | void;

// Leave room below the socket's 200 frames/s for cursor updates and other actions.
// A tap costs three frames (start, move, end), independent of the display refresh rate.
export class InkRate {
  private starts: number[] = [];
  private sentAt = -Infinity;

  begin(now: number) {
    while (this.starts.length && now - this.starts[0]! >= 1000)
      this.starts.shift();
    if (this.starts.length >= 24) return false;
    this.starts.push(now);
    return true;
  }

  ready(now: number, bufferedBytes: number) {
    if (now - this.sentAt < (bufferedBytes > 24_000 ? 100 : 16)) return false;
    this.sentAt = now;
    return true;
  }
}

const clampWidth = (width: number) =>
  Math.round(Math.min(64, Math.max(1, width)) * 10) / 10;

export class InkStroke {
  private points: Point[] = [];
  private widths: number[] = [];
  private tail?: { point: Point; pressure: number };
  private moved = false;
  private scale: number;

  constructor(
    readonly id: string,
    readonly pointerId: number,
    readonly type: string,
    private width: number,
    private last: Point,
    pressure: number,
  ) {
    this.scale = type === "pen" && pressure > 0 ? 0.45 + pressure * 1.1 : 1;
  }

  get pending() {
    return this.points.length > 0;
  }

  sample(point: Point, pressure: number, preview?: Preview) {
    // Reserve the final slot for the newest point, even during a stalled frame.
    if (this.points.length === 255) {
      this.tail = { point, pressure };
      return;
    }
    this.append(point, pressure, preview);
  }

  private append(point: Point, pressure: number, preview?: Preview) {
    const distance = Math.hypot(point.x - this.last.x, point.y - this.last.y);
    if (!distance) return;
    if (this.type === "pen") {
      // Pen-up has zero pressure. Preserve the last width through the endpoint.
      if (pressure > 0)
        this.scale += (0.45 + pressure * 1.1 - this.scale) * 0.4;
    } else {
      this.scale = 1.15 - Math.min(0.6, distance * 12);
    }
    this.moved = true;
    this.last = point;
    this.paint(point, preview);
  }

  private paint(point: Point, preview?: Preview) {
    const width = clampWidth(this.width * this.scale);
    this.points.push(point);
    this.widths.push(width);
    preview?.({
      kind: "move",
      strokeId: this.id,
      points: [point],
      widths: [width],
    });
  }

  flush(send: SendInk, preview?: Preview) {
    if (this.tail) {
      this.append(this.tail.point, this.tail.pressure, preview);
      this.tail = undefined;
    }
    if (!this.pending) return true;
    const { points, widths } = this;
    this.points = [];
    this.widths = [];
    return send({ kind: "move", strokeId: this.id, points, widths }) !== false;
  }

  finish(send: SendInk, preview?: Preview, tap = false) {
    if (tap && !this.moved) this.paint(this.last, preview);
    return (
      this.flush(send, preview) &&
      send({ kind: "end", strokeId: this.id }) !== false
    );
  }
}
