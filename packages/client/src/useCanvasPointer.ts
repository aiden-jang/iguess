import {
  useLayoutEffect,
  useRef,
  type RefObject,
  type PointerEvent,
} from "react";
import type { DrawOp, Point } from "@iguess/shared";
import { InkRate, InkStroke, type SendInk } from "./inkStroke";

interface PointerOptions {
  canvas: RefObject<HTMLCanvasElement | null>;
  canDraw: boolean;
  brush: { color: string; width: number; erasing: boolean; filling: boolean };
  preview?: (op: DrawOp) => void;
  restore?: () => void;
  send: SendInk;
  cursor?: (point: Point | null) => void;
  backlog?: () => number;
}

export function normalizedPoint(
  x: number,
  y: number,
  rect: Pick<DOMRect, "left" | "top" | "width" | "height">,
): Point {
  const unit = (value: number, size: number) =>
    size > 0
      ? Math.min(1, Math.max(0, Math.round((value / size) * 1000) / 1000))
      : 0;
  return {
    x: unit(x - rect.left, rect.width),
    y: unit(y - rect.top, rect.height),
  };
}

type CanvasEvent = PointerEvent<HTMLCanvasElement>;

export function useCanvasPointer(options: PointerOptions) {
  const current = useRef(options);
  const active = useRef<InkStroke | null>(null);
  const start = useRef<Extract<DrawOp, { kind: "start" }> | null>(null);
  const rate = useRef(new InkRate());
  const frame = useRef<number | null>(null);

  function cancel(strokeId?: string) {
    const stroke = active.current;
    if (!stroke || (strokeId && stroke.id !== strokeId)) return;
    active.current = null;
    start.current = null;
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    const node = current.current.canvas.current;
    if (node?.hasPointerCapture(stroke.pointerId))
      node.releasePointerCapture(stroke.pointerId);
  }

  function finish(tap = false) {
    const stroke = active.current;
    if (!stroke) return true;
    const started = !start.current;
    cancel();
    if (!started) return true;
    const { send, preview } = current.current;
    return stroke.finish(send, preview, tap);
  }

  // Wait for a real sample or tap so an interrupted contact never consumes undo.
  function begin() {
    const op = start.current;
    if (!op) return true;
    start.current = null;
    if (current.current.send(op) !== false) return true;
    cancel();
    return false;
  }

  function schedule() {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const stroke = active.current;
      if (!stroke) return;
      const { send, preview, backlog } = current.current;
      if (!rate.current.ready(performance.now(), backlog?.() ?? 0)) schedule();
      else if (!stroke.flush(send, preview)) cancel();
    });
  }

  useLayoutEffect(() => {
    if (!options.canDraw && active.current?.pending)
      current.current.restore?.();
    current.current = options;
    if (!options.canDraw) cancel();
  });
  useLayoutEffect(() => {
    const interrupt = () => {
      if (!active.current) return;
      finish();
      current.current.cursor?.(null);
    };
    const hide = () => {
      if (document.hidden) interrupt();
    };
    window.addEventListener("blur", interrupt);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("blur", interrupt);
      document.removeEventListener("visibilitychange", hide);
      cancel();
    };
  }, []);

  function onPointerDown(event: CanvasEvent) {
    if (!options.canDraw || event.button !== 0) return;
    const { pointerId, pointerType, pressure, currentTarget } = event;
    if (
      pointerType === "touch" &&
      (!event.isPrimary || Math.max(event.width, event.height) > 48)
    )
      return;
    if (
      active.current &&
      (pointerType !== "pen" || active.current.type !== "touch" || !finish())
    )
      return;
    if (!rate.current.begin(performance.now())) return;
    const { brush, send } = options;
    const point = normalizedPoint(
      event.clientX,
      event.clientY,
      currentTarget.getBoundingClientRect(),
    );
    const strokeId = crypto.randomUUID();
    if (brush.filling) {
      send({ kind: "fill", strokeId, color: brush.color, point });
      return;
    }
    try {
      currentTarget.setPointerCapture(pointerId);
    } catch {
      return; // The device left the surface before capture.
    }
    active.current = new InkStroke(
      strokeId,
      pointerId,
      pointerType,
      brush.width,
      point,
      pressure,
    );
    start.current = {
      kind: "start",
      strokeId,
      color: brush.color,
      width: brush.width,
      erase: brush.erasing,
      point,
    };
  }

  function onPointerMove(event: CanvasEvent) {
    const stroke = active.current;
    if (!options.canDraw || (stroke && stroke.pointerId !== event.pointerId))
      return;
    if (stroke && event.pointerType === "mouse" && !event.buttons) {
      finish();
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const point = normalizedPoint(event.clientX, event.clientY, rect);
    options.cursor?.(point);
    if (!stroke) return;
    const samples = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const origin = start.current?.point;
    if (
      origin &&
      point.x === origin.x &&
      point.y === origin.y &&
      !samples.length
    )
      return;
    if (!begin()) return;
    const stride = Math.max(1, Math.ceil(samples.length / 64));
    for (let i = 0; i < samples.length; i += stride) {
      const sample = samples[i]!;
      stroke.sample(
        normalizedPoint(sample.clientX, sample.clientY, rect),
        sample.pressure,
        options.preview,
      );
    }
    stroke.sample(point, event.pressure, options.preview);
    if (stroke.pending) schedule();
  }

  function interruptPointer(event: CanvasEvent) {
    if (event.pointerId !== active.current?.pointerId) return;
    finish();
    options.cursor?.(null);
  }

  return {
    cancel,
    finish,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp(event: CanvasEvent) {
        const stroke = active.current;
        if (!stroke || event.pointerId !== stroke.pointerId || !begin()) return;
        stroke.sample(
          normalizedPoint(
            event.clientX,
            event.clientY,
            event.currentTarget.getBoundingClientRect(),
          ),
          0,
          options.preview,
        );
        finish(true);
      },
      onPointerCancel: interruptPointer,
      onLostPointerCapture: interruptPointer,
      onPointerLeave(event: CanvasEvent) {
        if (
          !options.canDraw ||
          (active.current && active.current.pointerId !== event.pointerId)
        )
          return;
        options.cursor?.(null);
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) finish();
      },
    },
  };
}
