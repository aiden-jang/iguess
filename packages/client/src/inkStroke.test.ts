import { test } from "node:test";
import assert from "node:assert/strict";
import type { DrawOp } from "@iguess/shared";
import { isDrawOp } from "@iguess/shared/protocol";
import { startStroke, strokePaths } from "@iguess/shared/strokePath";
import { InkRate, InkStroke } from "./inkStroke";

const origin = { x: 0, y: 0 };
const stroke = (pressure = 0.5, width = 10) =>
  new InkStroke("ink", 1, "pen", width, origin, pressure);

function log() {
  const ops: DrawOp[] = [];
  const send = (op: DrawOp) => {
    ops.push(op);
  };
  return { ops, send };
}

function paths(ops: DrawOp[]) {
  const state = startStroke({
    kind: "start",
    strokeId: "ink",
    point: origin,
    width: 10,
    color: "#21324b",
  });
  return ops.flatMap((op) =>
    op.kind === "move" ? strokePaths(state, op, 800, 600) : [],
  );
}

test("local pressure segments match replay regardless of network batching", () => {
  const ink = stroke(),
    local = log(),
    wire = log();
  for (const [x, pressure] of [
    [0.1, 1],
    [0.3, 0.5],
    [0.4, 0.1],
    [0.7, 0],
  ] as const)
    ink.sample({ x, y: 0.5 }, pressure, local.send);
  assert.equal(local.ops.length, 4);
  assert.equal(wire.ops.length, 0);
  assert.ok(ink.flush(wire.send, local.send));
  const packet = wire.ops[0]!;
  assert.equal(packet.kind, "move");
  assert.deepEqual(packet.widths, [12.2, 11.3, 9, 9]);
  ink.sample({ x: 0.9, y: 0.3 }, 0.8, local.send);
  assert.ok(ink.finish(wire.send, local.send, true));
  assert.deepEqual(
    wire.ops.map((op) => op.kind),
    ["move", "move", "end"],
  );
  assert.deepEqual(paths(local.ops), paths(wire.ops));
});

test("a stalled frame bounds the preview, retains the endpoint and sends one valid batch", () => {
  const ink = stroke(1, 64),
    local = log(),
    wire = log();
  for (let i = 1; i <= 10_000; i++)
    ink.sample({ x: i / 10_000, y: 0.25 }, 1, local.send);
  assert.equal(local.ops.length, 255);
  assert.ok(ink.finish(wire.send, local.send, true));
  const op = wire.ops[0]!;
  assert.equal(op.kind, "move");
  assert.equal(op.points.length, 256);
  assert.deepEqual(op.points.at(-1), { x: 1, y: 0.25 });
  assert.equal(op.widths?.at(-1), 64);
  assert.ok(wire.ops.every(isDrawOp));
  assert.deepEqual(paths(local.ops), paths(wire.ops));
});

test("a cancelled touch produces no dot and a real pressure tap produces exactly one", () => {
  const local = log(),
    wire = log();
  const touch = new InkStroke("touch", 1, "touch", 4, origin, 0.5);
  touch.sample(origin, 0.5, local.send);
  assert.ok(touch.finish(wire.send, local.send));
  assert.equal(local.ops.length, 0);
  assert.deepEqual(wire.ops, [{ kind: "end", strokeId: "touch" }]);
  assert.ok(stroke(1).finish(wire.send, local.send, true));
  assert.equal(local.ops.length, 1);
  assert.equal(paths(local.ops)[0]!.width, 15.5);
  assert.deepEqual(paths(local.ops), paths(wire.ops));
});

test("a failed batch stops the stroke before the end message", () => {
  const ink = stroke(),
    wire = log();
  ink.sample({ x: 0.6, y: 0.7 }, 0.4);
  assert.equal(
    ink.finish((op) => {
      wire.send(op);
      return false;
    }),
    false,
  );
  assert.deepEqual(
    wire.ops.map((op) => op.kind),
    ["move"],
  );
  assert.equal(ink.pending, false);
});

test("high refresh input leaves socket capacity for cursor and game actions", () => {
  const rate = new InkRate();
  let starts = 0,
    batches = 0;
  for (let t = 0; t < 1000; t++) {
    if (rate.begin(t)) starts++;
    if (rate.ready(t, 0)) batches++;
  }
  assert.equal(starts, 24);
  assert.equal(batches, 63);
  assert.ok(3 * starts + batches + 2 * 16 < 200);
  assert.ok(rate.begin(1000));
});

test("network pressure slows sends without permanently blocking the next batch", () => {
  const rate = new InkRate();
  assert.ok(rate.ready(0, 0));
  assert.equal(rate.ready(20, 25_000), false);
  assert.equal(rate.ready(99, 25_000), false);
  assert.ok(rate.ready(100, 25_000));
  assert.ok(rate.ready(116, 0));
});
