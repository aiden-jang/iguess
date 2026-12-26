import { useEffect, useRef, useState } from "react";
import {
  RELAY_DRAW_MS,
  RELAY_GUESS_MS,
  RELAY_PICK_MS,
  type RelayAssignment,
  type RelayClientMessage,
  type RelayState,
} from "@iguess/shared/relay";
import type { RoomScreenProps } from "./Room";
import { Countdown } from "./Countdown";
import { Icon } from "./Icon";
import { Mark } from "./RelayArt";
import { RelayBoard } from "./RelayBoard";
import { RelayChoices, RelayEntry } from "./RelayEntry";
import "./relay-turn.css";

type ActiveRelay = Extract<RelayState, { phase: "active" }>;

function Passes({ leg, passed, total }: ActiveRelay) {
  return (
    <div role="status" className="relay-passes">
      <div className="relay-ticks" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <i key={i} data-passed={i < passed} />
        ))}
      </div>
      <span>
        {passed} of {total} {leg < 0 ? "picked a word" : "passed"}
      </span>
    </div>
  );
}

function Flight() {
  return (
    <svg
      className="relay-flight"
      viewBox="0 0 500 164"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path
        strokeWidth="3.5"
        strokeDasharray="7 10"
        d="M9 124C27 40 182 59 161 122S53 84 211 65Q260 58 307 75"
      />
      <path
        d="M292 62L449 13L391 143L348 85Z"
        fill="var(--panel)"
        strokeWidth="5"
      />
      <path
        d="M348 85L448 14L364 105L325 128Z"
        fill="var(--sticker)"
        strokeWidth="5"
      />
      <path
        d="M326 125L330 104L349 85L448 14"
        fill="var(--panel)"
        strokeWidth="4"
      />
      <path d="M341 98L348 85L437 21" strokeWidth="6" />
      <path strokeWidth="5" d="M449 67l23-8m-31 24 21 3m-29 10 14 12" />
    </svg>
  );
}

function waitingDetail({ assignment, passed, total, leg }: ActiveRelay) {
  if (assignment.kind === "watch")
    return "Watch the reveal, then join the next relay.";
  const last = leg + 1 === total;
  if (assignment.kind === "missed")
    return last
      ? "The reveal is up next."
      : leg + 2 === total && total % 2 === 1
        ? "You’ll be back in for the final drawing."
        : "You’ll be back in on the next pass.";
  const left = total - passed;
  const count =
    left === 1 ? "One more player to go." : left + " more players to go.";
  const next = last
    ? "The reveal is up next."
    : leg % 2 === 0
      ? "Guessing comes next."
      : "You’ll draw next.";
  return left > 0 ? count + " " + next : next;
}

export function RelayTurn({
  state,
  socket,
  room,
}: {
  state: ActiveRelay;
  socket: RoomScreenProps["socket"];
  room: string;
}) {
  const { assignment, id, leg, total, endsAt } = state;
  const kind = assignment.kind;
  const [sending, setSending] = useState<{
    assignment: RelayAssignment;
    notice: string | null;
  }>();
  const pending =
    socket.connected &&
    sending?.assignment === assignment &&
    sending.notice === socket.relayNotice;
  const canSend = socket.connected && !pending;
  const commit = (message: RelayClientMessage) => {
    if (canSend && socket.send(message))
      setSending({ assignment, notice: socket.relayNotice });
  };
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, [id, leg, kind]);

  const pass = (text?: string) =>
    commit({ type: "relay", id, leg, action: "pass", guess: text });
  const duration =
    leg < 0 ? RELAY_PICK_MS : leg % 2 === 0 ? RELAY_DRAW_MS : RELAY_GUESS_MS;
  const timer = (
    <Countdown
      endsAt={endsAt}
      serverNow={state.serverNow}
      durationMs={duration}
    />
  );
  const legLabel = (
    <span>
      Leg {leg + 1} of {total}
    </span>
  );

  if (assignment.kind === "draw") {
    return (
      <>
        <div className="relay-turn">
          <div>
            <p className="turn-meta">Drawing Relay / {legLabel}</p>
            <h1
              ref={title}
              tabIndex={-1}
              aria-label={`Draw “${assignment.prompt}”`}
            >
              {assignment.prompt}
            </h1>
            <p className="relay-lead">
              {assignment.restart
                ? "The previous guess was missed. The relay continues with a fresh word."
                : "Draw this prompt. Then pass it on."}
            </p>
          </div>
          <div className="relay-step">{timer}</div>
        </div>
        <RelayBoard
          label="Drawing canvas"
          ops={assignment.ops}
          editing={{
            room,
            canRedo: assignment.canRedo,
            connected: canSend,
            pending,
            send: (op) =>
              socket.send({ type: "relay", id, leg, action: "ink", op }),
            pass: () => pass(),
            progress: (
              <p className="relay-progress" role="status">
                {state.passed} of {total} players have passed
              </p>
            ),
            backlog: socket.socketBacklog,
          }}
        />
        <p className="relay-foot">
          Everyone plays at once. Keep your prompt to yourself.
        </p>
      </>
    );
  }

  const entry = { draftKey: `${room}:${id}:${leg}`, canSend, pending };
  const progress = <Passes {...state} />;
  if (assignment.kind === "choose") {
    return (
      <section className="relay-pick">
        <div className="lineup">
          <p className="eyebrow">
            <Icon name="lock" /> Only you can see this
          </p>
          {timer}
        </div>
        <h1 ref={title} tabIndex={-1}>
          Pick your <Mark>starting word.</Mark>
        </h1>
        <p className="lede">
          You’ll draw it first. Everyone else finds out at the reveal.
        </p>
        <RelayChoices
          words={assignment.words}
          canSend={canSend}
          onChoose={(word) =>
            commit({ type: "relay", id, leg, action: "choose", word })
          }
        />
        <RelayEntry
          {...entry}
          name="word"
          onSend={(word) =>
            commit({ type: "relay", id, leg, action: "write", word })
          }
        />
        <div className="under">
          <span>Out of time? You’ll get “{assignment.words[0]}”.</span>
          {progress}
        </div>
      </section>
    );
  }
  const action = leg < 0 ? "Pick a word" : leg % 2 === 0 ? "Draw" : "Guess";
  const meta = (
    <div className="lineup">
      <p className="eyebrow">
        {leg >= 0 && (
          <>
            {legLabel}
            <em aria-hidden />
          </>
        )}
        {kind === "watch" ? "Watching" : action}
      </p>
      {timer}
    </div>
  );
  if (assignment.kind === "guess") {
    return (
      <section className="relay-guess">
        {meta}
        <h1 ref={title} tabIndex={-1}>
          What did they <Mark>draw?</Mark>
        </h1>
        <p className="lede">
          {leg + 1 === total
            ? "Your guess closes this chain."
            : "Your guess is the next player’s prompt."}
        </p>
        <div className="relay-workspace">
          <RelayBoard label="Drawing to guess" ops={assignment.ops} />
          <RelayEntry
            {...entry}
            name="guess"
            onSend={pass}
            progress={progress}
          />
        </div>
      </section>
    );
  }
  const status =
    kind === "watch" ? (
      "You’re watching."
    ) : kind === "missed" ? (
      "Pass missed."
    ) : leg < 0 ? (
      "Word picked."
    ) : (
      <>
        {leg % 2 === 0 ? "Drawing" : "Guess"} <Mark>passed.</Mark>
      </>
    );
  const next =
    leg + 1 === total ? "The reveal" : leg < 0 ? "Drawing" : "Next leg";
  return (
    <section className="relay-wait">
      {meta}
      <div className="relay-handoff">
        <Flight />
        <h1 ref={title} tabIndex={-1}>
          {status}
        </h1>
        <p className="lede">{waitingDetail(state)}</p>
        <div className="relay-count">
          {progress}
          <p>
            {next} starts when everyone {leg < 0 ? "picks a word" : "passes"} or
            time runs out.
          </p>
        </div>
      </div>
    </section>
  );
}
