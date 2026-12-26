import { test } from "node:test";
import assert from "node:assert/strict";
import type { DrawOp } from "@iguess/shared";
import { replayTimeline } from "./replayPlayer";

const start: DrawOp = {
  kind: "start",
  strokeId: "s",
  color: "#334455",
  width: 10,
  point: { x: 0, y: 0 },
};
const end: DrawOp = { kind: "end", strokeId: "s" };

test("replay pacing follows pen travel regardless of batching or board shape", () => {
  const points = [
    { x: 0.5, y: 0 },
    { x: 0.5, y: 1 },
  ];
  const packet: DrawOp = { kind: "move", strokeId: "s", points };
  const together = replayTimeline([start, packet, end], 800);
  const apart = replayTimeline(
    [start, ...points.map((point) => ({ ...packet, points: [point] })), end],
    800,
  );
  assert.deepEqual(together.marks[1], [0, 400, 1000]);
  assert.deepEqual(apart.marks[2], [400, 1000]);
  assert.equal(together.duration, apart.duration);
  assert.equal(together.length, apart.length);
  assert.deepEqual(
    replayTimeline([start, packet, end], 900).marks[1],
    [0, 450, 1050],
  );
});

test("a single dot is visible long enough to pause and a full log has bounded playback", () => {
  const dot: DrawOp = { kind: "move", strokeId: "s", points: [start.point] };
  const short = replayTimeline([start, dot, end], 800);
  const long = replayTimeline(
    Array.from({ length: 4000 }, () => [start, dot, end]).flat(),
    800,
  );
  assert.ok(short.marks[1]![1]! > 0);
  assert.ok(short.duration >= 1500);
  assert.ok(long.duration > short.duration);
  assert.ok(long.duration <= 18_000);
});

test("fills leave a pause and a clear forgets earlier pen positions", () => {
  const fill: DrawOp = {
    kind: "fill",
    strokeId: "bucket",
    color: "#000000",
    point: { x: 0.1, y: 0.1 },
  };
  const orphan: DrawOp = {
    kind: "move",
    strokeId: "s",
    points: [{ x: 1, y: 0 }],
  };
  const { marks, length } = replayTimeline(
    [start, fill, { kind: "clear" }, orphan],
    800,
  );
  assert.ok(length > 0);
  assert.deepEqual(marks[1], [0]);
  assert.deepEqual(marks[2], [length]);
  assert.deepEqual(marks[3], [length]);
});
