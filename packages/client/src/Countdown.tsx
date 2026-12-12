import { useEffect, useMemo, useRef, useState } from "react";
import { buzz } from "./feedback";
import { Icon } from "./Icon";

export function Countdown({
  endsAt,
  durationMs,
  serverNow,
}: {
  endsAt: number | null;
  durationMs: number;
  serverNow?: number;
}) {
  const deadline = useMemo(
    () =>
      endsAt
        ? performance.now() + Math.max(0, endsAt - (serverNow ?? Date.now()))
        : null,
    [endsAt, serverNow],
  );
  const [now, setNow] = useState(() => performance.now());
  const buzzedAt = useRef<number | null>(null);
  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => setNow(performance.now()), 120);
    return () => clearInterval(id);
  }, [endsAt]);
  useEffect(() => {
    if (!endsAt || buzzedAt.current === endsAt) return;
    if (deadline !== null && deadline - now <= 5_000) {
      buzzedAt.current = endsAt;
      buzz([40, 80, 40]);
    }
  }, [deadline, endsAt, now]);
  if (deadline === null) return null;
  const msLeft = Math.max(0, deadline - now);
  const secs = Math.ceil(msLeft / 1000);
  const frac = timerFraction(msLeft, durationMs);
  const low = secs <= 10;
  return (
    <span
      className="round-timer"
      role="timer"
      aria-label={`${secs} seconds remaining`}
      data-urgent={low}
    >
      <span className="sr-only" role="status">
        {low ? "Ten seconds or less remaining." : ""}
      </span>
      <span className="timer-track" style={{ width: `${frac * 100}%` }} />
      <span className="timer-value">
        <Icon name="timer" />
        {`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`}
      </span>
    </span>
  );
}

export function timerFraction(msLeft: number, durationMs: number): number {
  return durationMs > 0 ? Math.max(0, Math.min(1, msLeft / durationMs)) : 0;
}
