import { expect, test, joinInvite } from "./fixtures";
import type { ClientMessage, DrawOp } from "../shared/events";

test("mobile pen input paints before sending, rejects palms and honours the server snapshot", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await joinInvite(page, "ink-" + Date.now().toString(36), "Artist", "ai");
  await page.getByRole("button", { name: /Start game/i }).click();
  await page
    .locator(".word-tiles button")
    .filter({ hasNotText: "skip" })
    .first()
    .click();
  await expect(page.getByRole("timer")).toBeVisible();
  const board = page.getByRole("img", { name: /Drawing canvas/ });
  const result = await board.evaluate(async (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext("2d")!;
    const { left, top, width, height } = canvas.getBoundingClientRect();
    // Some engines round pointer coordinates to whole CSS pixels before scaling.
    const pixel = (y: number) =>
      Math.max(
        ...ctx
          .getImageData(200, y - 4, 1, 9)
          .data.filter((_, i) => i % 4 === 3),
      );
    const ops: DrawOp[] = [];
    let receive!: WebSocket["dispatchEvent"];
    const send = WebSocket.prototype.send;
    WebSocket.prototype.send = function (frame) {
      const message: ClientMessage = JSON.parse(String(frame));
      if (message.type === "draw") {
        ops.push(message.op);
        receive = this.dispatchEvent.bind(this);
      }
      send.call(this, frame);
    };

    // Synthetic pen samples have no OS pointer to capture.
    canvas.setPointerCapture = () => {};
    const sample = (
      x: number,
      y: number,
      pressure: number,
    ): PointerEventInit => ({
      bubbles: true,
      pointerType: "pen",
      pointerId: 1,
      isPrimary: true,
      buttons: 1,
      pressure,
      clientX: left + x * width,
      clientY: top + y * height,
    });
    const dispatch = (
      name: string,
      init: PointerEventInit,
      samples?: PointerEventInit[],
    ) => {
      const event = new PointerEvent(name, init);
      if (samples)
        Object.defineProperty(event, "getCoalescedEvents", {
          value: () => samples.map((s) => new PointerEvent(name, s)),
        });
      canvas.dispatchEvent(event);
    };
    const touch = {
      ...sample(0.1, 0.8, 0.5),
      pointerType: "touch",
      pointerId: 2,
    };
    dispatch("pointerdown", { ...touch, width: 70 });
    dispatch("pointerup", touch);
    dispatch("pointerdown", touch);
    dispatch("pointercancel", touch);
    dispatch("pointerdown", sample(0.1, 0.25, 0.2));
    const move = sample(0.6, 0.25, 1);
    dispatch("pointermove", move, [sample(0.3, 0.25, 0.4), move]);
    const preview = pixel(150);
    const before = ops.map((op) => op.kind);
    dispatch("pointercancel", touch);
    dispatch("pointerup", sample(0.8, 0.25, 0));
    const accepted = ops.slice();
    dispatch("pointerdown", sample(0.1, 0.5, 0.5));
    dispatch("pointermove", sample(0.6, 0.5, 0.5));
    const pending = pixel(300);
    // A replacement delivered before the animation frame must discard unsent samples.
    receive(
      new MessageEvent("message", {
        data: JSON.stringify({ type: "canvas_sync", ops: accepted }),
      }),
    );
    dispatch("pointerup", sample(0.8, 0.5, 0));
    await new Promise(requestAnimationFrame);
    WebSocket.prototype.send = send;
    return {
      preview,
      before,
      ops,
      pending,
      replaced: pixel(300),
      retained: pixel(150),
    };
  });

  expect(result.preview).toBeGreaterThan(0);
  expect(result.before).toEqual(["start"]);
  expect(result.ops.map((op) => op.kind)).toEqual([
    "start",
    "move",
    "end",
    "start",
  ]);
  const move = result.ops[1]!;
  expect(move.kind).toBe("move");
  if (move.kind !== "move") throw new Error("missing pen stroke");
  expect(move.points).toHaveLength(3);
  expect(move.points.at(-1)!.x).toBeCloseTo(0.8, 1);
  expect(move.widths![1]).toBeGreaterThan(move.widths![0]!);
  expect(result.pending).toBeGreaterThan(0);
  expect(result.replaced).toBe(0);
  expect(result.retained).toBe(result.preview);
});
