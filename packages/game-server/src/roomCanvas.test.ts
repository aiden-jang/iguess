import { test } from "node:test";
import assert from "node:assert/strict";
import type { DrawOp } from "@iguess/shared";
import { parseClientMessage } from "@iguess/shared/protocol";
import { parseServerMessage } from "@iguess/shared/serverProtocol";
import { RoomCanvas } from "./roomCanvas.ts";

const point = { x: 0.23, y: 0.5 };
const fill = (strokeId: string): DrawOp => ({
  kind: "fill",
  strokeId,
  point,
  color: "#cc0000",
});

test("redo restores interleaved strokes in paint order after a checkpoint", () => {
  const board = new RoomCanvas();
  const strokes: DrawOp[] = [
    {
      kind: "start",
      strokeId: "a",
      color: "#111",
      width: 3,
      point,
      erase: true,
    },
    fill("b"),
    { kind: "move", strokeId: "a", points: [point], widths: [4] },
    { kind: "end", strokeId: "a" },
    fill("c"),
  ];
  for (const op of strokes)
    board.apply(op, "strokeId" in op && op.strokeId === "b" ? "guest" : "host");
  assert.equal(board.undo("host"), "c");
  assert.equal(board.undo("host"), "a");
  assert.deepEqual(board.snapshot(), [fill("b")]);
  assert.equal(board.undo("guest"), "b");
  assert.equal(board.apply(fill("a"), "guest"), false);
  const { strokes: all, strokeOwners, undone } = board.checkpoint();
  const restored = new RoomCanvas();
  restored.restore(all, strokeOwners, undone);
  assert.deepEqual(restored.snapshot(), []);
  assert.equal(restored.redo("other"), false);
  assert.equal(restored.redo("host"), true);
  assert.equal(restored.snapshot().length, 3);
  assert.equal(restored.redo("host"), true);
  assert.equal(restored.redo("guest"), true);
  assert.deepEqual(restored.snapshot(), strokes);
  assert.equal(restored.redo("host"), false);
});

test("a new drawing invalidates only its own redo path, clear ends every path", () => {
  const board = new RoomCanvas();
  board.apply(fill("a"), "one");
  board.apply(fill("b"), "two");
  board.undo("two");
  board.undo("one");
  board.apply(fill("c"), "one");
  assert.equal(board.redo("one"), false);
  assert.equal(board.redo("two"), true);
  assert.deepEqual(board.snapshot(), [fill("b"), fill("c")]);
  board.undo("one");
  board.undo("two");
  board.apply({ kind: "clear" });
  assert.equal(board.canRedo("one") || board.canRedo("two"), false);
  assert.deepEqual(board.checkpoint().strokes, []);
});

test("hidden strokes count toward the ink limit without blocking a new sketch", () => {
  const board = new RoomCanvas(JSON.stringify(fill("x")).length);
  assert.equal(board.apply(fill("a"), "one"), true);
  assert.equal(board.apply(fill("b"), "two"), false);
  board.undo("one");
  assert.equal(board.apply(fill("b"), "two"), true);
  assert.equal(board.redo("one"), false);
  assert.deepEqual(board.checkpoint().strokes, [fill("b")]);
});

test("clients request redo without selecting another artist's stroke", () => {
  const frame = {
    type: "draw",
    op: { kind: "redo", strokeId: "other", ops: [fill("new")] },
  };
  assert.deepEqual(parseClientMessage(JSON.stringify(frame)), {
    type: "draw",
    op: { kind: "redo" },
  });
  assert.equal(parseServerMessage(JSON.stringify(frame)), null);
  assert.equal(parseServerMessage('{"type":"draw_history","canRedo":1}'), null);
});
