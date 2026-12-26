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
import { Flight, Mark } from "./RelayArt";
import { RelayRevealChoice } from "./RelayRevealChoice";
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
        {passed} of {total} {leg < 0 ? "words picked" : "done"}
      </span>
    </div>
  );
}

function waitingDetail({ assignment, total, leg }: ActiveRelay) {
  if (assignment.kind === "watch")
    return "The passes are private. You’ll see every chain at the reveal.";
  const last = leg + 1 === total;
  if (assignment.kind === "missed")
    return last
      ? "No drawing came through. The reveal is next."
      : "No drawing came through. You’ll draw on the next leg.";
  if (last) return "That’s the last pass. Get ready for the reveal.";
  if (leg < 0) return "You’ll draw your word first. Keep it a secret.";
  return leg % 2 === 0
    ? "Next, guess someone else’s drawing."
    : "Next, draw another player’s guess.";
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
  const progress = <Passes {...state} />;
  const legLabel = (
    <span>
      Leg {leg + 1} of {total}
    </span>
  );

  if (assignment.kind === "draw") {
    return (
      <>
        <div className="relay-turn" data-long={assignment.prompt.length > 22}>
          <div>
            <p className="turn-meta">
              <Icon name="lock" />{" "}
              {assignment.restart ? "Fresh prompt" : "Private prompt"} ·{" "}
              {legLabel}
            </p>
            <h1
              ref={title}
              tabIndex={-1}
              aria-label={`Draw “${assignment.prompt}”`}
            >
              <bdi>{assignment.prompt}</bdi>
            </h1>
            <p className="relay-lead">
              {assignment.restart
                ? "Missed guess. Draw this fresh prompt."
                : leg + 1 === total
                  ? "Draw the last picture in this chain."
                  : "Pass only the picture."}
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
            progress,
            backlog: socket.socketBacklog,
          }}
        />
      </>
    );
  }

  const entry = { draftKey: `${room}:${id}:${leg}`, canSend, pending };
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
        <p className="lede">Draw it first. Pass only the picture.</p>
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
  const action = leg < 0 ? "Word pick" : leg % 2 === 0 ? "Drawing" : "Guessing";
  const meta = (
    <div className="lineup">
      <p className="eyebrow">
        {leg >= 0 && (
          <>
            {legLabel}
            <em aria-hidden />
          </>
        )}
        {kind === "guess" ? (
          <>
            <Icon name="lock" /> Private guess
          </>
        ) : (
          action
        )}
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
        <RelayRevealChoice />
      </div>
    </section>
  );
}
