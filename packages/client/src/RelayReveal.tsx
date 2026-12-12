import { useEffect, useRef, useState } from "react";
import {
  RELAY_MIN_PLAYERS,
  type RelayEntry,
  type RelayState,
} from "@iguess/shared/relay";
import type { RoomScreenProps } from "./Room";
import { AvatarFace } from "./AvatarFace";
import { Icon } from "./Icon";
import { Mark, Swoop, Rays } from "./RelayArt";
import { RelayBoard } from "./RelayBoard";
import { RelayReplay } from "./RelayReplay";
import "./relay-reveal.css";

function ChainDrawing({
  entry,
  actor,
  leg,
  final = false,
  open,
}: {
  entry: Extract<RelayEntry, { kind: "drawing" }>;
  actor: string;
  leg: number;
  final?: boolean;
  open: (leg: number, id: string) => void;
}) {
  return (
    <div className={final ? "relay-print" : "relay-mini"}>
      <RelayBoard
        ops={entry.ops}
        label={final ? "Final drawing" : "Drawing by " + actor}
      />
      <button
        type="button"
        id={"relay-watch-" + (final ? "final" : leg)}
        aria-label={
          final
            ? "Replay final drawing by " + actor
            : "Replay drawing by " + actor + ", leg " + (leg + 1)
        }
        onClick={(event) => open(leg, event.currentTarget.id)}
      >
        {!final && (
          <span>
            <Icon name="play" /> Replay
          </span>
        )}
      </button>
    </div>
  );
}

function StartingWord({ word }: { word: string }) {
  return (
    <div className="relay-start">
      <span>Starting word</span>
      <h2
        data-length={
          word.length > 14 ? "phrase" : word.length > 6 ? "long" : "short"
        }
      >
        {word.length > 14 ? (
          <bdi>{word}</bdi>
        ) : (
          <Mark>
            <bdi>{word}</bdi>
          </Mark>
        )}
      </h2>
    </div>
  );
}

export function RelayReveal({
  state,
  socket,
}: {
  state: Extract<RelayState, { phase: "reveal" }>;
  socket: RoomScreenProps["socket"];
}) {
  const { id, players } = state;
  const { send, connected, relayChain, you } = socket;
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      players.findIndex((player) => player.id === you?.id),
    ),
  );
  const [playing, setPlaying] = useState<number | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const selected = useRef<HTMLButtonElement>(null);
  const trigger = useRef("");
  useEffect(() => {
    if (playing !== null) return;
    const previous =
      trigger.current && document.getElementById(trigger.current);
    if (previous) previous.focus();
    else title.current?.focus({ preventScroll: true });
    trigger.current = "";
  }, [playing]);
  useEffect(() => {
    const button = selected.current;
    if (!button || !button.parentElement) return;
    const strip = button.parentElement;
    strip.scrollLeft +=
      button.getBoundingClientRect().left -
      strip.getBoundingClientRect().left +
      (button.offsetWidth - strip.clientWidth) / 2;
  }, [index, playing]);
  useEffect(() => {
    if (connected)
      send({ type: "relay", action: "chain", id, index, leg: players.length });
  }, [connected, id, index, players.length, send]);

  const chain =
    relayChain?.id === id && relayChain.index === index ? relayChain : null;
  const authors = players.map((player) => ({
    ...player,
    avatar: socket.players.find((p) => p.id === player.id)?.avatar ?? "🐶",
  }));
  const actor = (leg: number) => authors[(index + leg) % authors.length]!;
  const owner = actor(0);
  const available = socket.players.filter(
    (player) => player.connected !== false,
  ).length;
  const open = (leg: number, source: string) => {
    trigger.current = source;
    setPlaying(leg);
  };
  if (chain && playing !== null) {
    return (
      <RelayReplay
        chain={chain}
        actor={actor}
        start={playing}
        back={() => setPlaying(null)}
      />
    );
  }
  const last = chain?.entries.at(-1);
  const finalLeg = players.length - 1;
  return (
    <div className="relay-reveal">
      <div className="relay-reveal-head">
        <div aria-live="polite" aria-atomic="true">
          <span className="eyebrow">
            Chain {index + 1} of {players.length}
          </span>
          <h1 ref={title} tabIndex={-1}>
            {owner.id === you?.id ? (
              "Your chain"
            ) : (
              <>
                <bdi>{owner.name}</bdi>’s chain
              </>
            )}
          </h1>
        </div>
        <div className="relay-browse" role="group" aria-label="Browse chains">
          <button
            className="btn"
            type="button"
            disabled={index === 0}
            onClick={() => setIndex(index - 1)}
            aria-label="Previous chain"
          >
            <Icon name="left" />
          </button>
          <div className="relay-authors">
            {authors.map(({ id, name, avatar }, i) => (
              <button
                key={id}
                type="button"
                ref={index === i ? selected : null}
                aria-label={"View " + name + "’s chain"}
                aria-pressed={index === i}
                onClick={() => setIndex(i)}
              >
                <AvatarFace value={avatar} />
                <bdi>{you?.id === id ? "You" : name}</bdi>
              </button>
            ))}
          </div>
          <button
            className="btn"
            type="button"
            disabled={index === players.length - 1}
            onClick={() => setIndex(index + 1)}
            aria-label="Next chain"
          >
            <Icon name="right" />
          </button>
        </div>
        {you?.isHost && (
          <button
            type="button"
            className="btn blue relay-rematch"
            disabled={!connected || available < RELAY_MIN_PLAYERS}
            onClick={socket.startGame}
          >
            <Icon name="restart" /> Play again
          </button>
        )}
      </div>
      {chain ? (
        <div key={index}>
          <section className="relay-endpoints" aria-label="Chain summary">
            <StartingWord word={chain.word} />
            <Swoop />
            <div className="relay-end">
              {last?.kind === "drawing" && <Rays />}
              <span>
                {players.length % 2 === 0 ? "Final guess" : "Final drawing"}
                {last && last.kind !== "skipped" && (
                  <small>
                    {" "}
                    by <bdi>{actor(finalLeg).name}</bdi>
                  </small>
                )}
              </span>
              {last?.kind === "drawing" ? (
                <ChainDrawing
                  entry={last}
                  actor={actor(finalLeg).name}
                  leg={finalLeg}
                  final
                  open={open}
                />
              ) : last?.kind === "guess" ? (
                <q dir="auto">{last.text}</q>
              ) : (
                <strong>Pass skipped</strong>
              )}
            </div>
          </section>
          <div className="path-label">
            <h2>How it happened</h2>
            <span>{chain.entries.length} passes</span>
          </div>
          <ol
            className="relay-path"
            data-count={chain.entries.length}
            aria-label="Passes in order"
          >
            {chain.entries.map((entry, leg) => {
              const player = actor(leg);
              return (
                <li key={leg}>
                  <div className="relay-who">
                    <AvatarFace value={player.avatar} />
                    <span>
                      <b>
                        <bdi>{player.name}</bdi>
                      </b>{" "}
                      {entry.kind === "drawing"
                        ? "drew"
                        : entry.kind === "guess"
                          ? "guessed"
                          : "missed a pass"}
                    </span>
                    <small>0{leg + 1}</small>
                  </div>
                  <div>
                    {entry.kind === "drawing" ? (
                      <ChainDrawing
                        entry={entry}
                        actor={player.name}
                        leg={leg}
                        open={open}
                      />
                    ) : (
                      <div className="relay-quote">
                        {entry.kind === "guess" ? (
                          <q dir="auto">{entry.text}</q>
                        ) : (
                          <span>Pass skipped</span>
                        )}
                      </div>
                    )}
                    {"restart" in entry && entry.restart && (
                      <p className="relay-restarted">
                        Restarted with <q dir="auto">{entry.restart}</q>
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ) : (
        <p className="relay-progress" role="status">
          {connected ? "Opening this chain…" : "Reconnecting to the room…"}
        </p>
      )}
    </div>
  );
}
