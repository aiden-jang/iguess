import { useEffect, useRef, useState } from "react";
import {
  RELAY_MIN_PLAYERS,
  RELAY_MAX_PLAYERS,
  type RelayState,
} from "@iguess/shared/relay";
import type { RoomScreenProps } from "./Room";
import { AvatarFace } from "./AvatarFace";
import { Icon } from "./Icon";
import { RelayChain } from "./RelayChain";
import { RelayReplay } from "./RelayReplay";
import { RELAY_STEPS } from "./RelayRevealChoice";
import { preference } from "./usePreference";
import "./relay-reveal.css";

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
  const [step, setStep] = useState<number | null>(() =>
    preference(RELAY_STEPS, false) ? 0 : null,
  );
  const select = (next: number) => {
    if (next === index) return;
    if (step !== null || preference(RELAY_STEPS, false)) setStep(0);
    setIndex(next);
  };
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
  const needed = RELAY_MIN_PLAYERS - available;
  const host = socket.players.find((player) => player.isHost);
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
            onClick={() => select(index - 1)}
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
                onClick={() => select(i)}
              >
                <AvatarFace value={avatar} />
                <bdi>{you?.id === id ? "You" : name}</bdi>
                {index === i && <Icon name="check" />}
              </button>
            ))}
          </div>
          <button
            className="btn"
            type="button"
            disabled={index === players.length - 1}
            onClick={() => select(index + 1)}
            aria-label="Next chain"
          >
            <Icon name="right" />
          </button>
        </div>
        <div className="relay-again">
          {you?.isHost && (
            <button
              type="button"
              className="btn blue relay-rematch"
              disabled={!connected || needed > 0}
              aria-describedby="relay-rematch-status"
              onClick={socket.startGame}
            >
              <Icon name="restart" /> Play again
            </button>
          )}
          <small role="status" id="relay-rematch-status">
            {!connected ? (
              "Reconnecting…"
            ) : needed > 0 ? (
              `Invite ${needed} more ${needed === 1 ? "player" : "players"} to play again.`
            ) : you?.isHost ? (
              `${Math.min(RELAY_MAX_PLAYERS, available)} players for the next relay`
            ) : host?.connected === false ? (
              "Waiting for the host to reconnect."
            ) : (
              <>
                <bdi>{host?.name ?? "The host"}</bdi> can start the next relay.
              </>
            )}
          </small>
        </div>
      </div>
      {chain ? (
        <RelayChain
          key={index}
          chain={chain}
          actor={actor}
          open={open}
          step={step}
          setStep={setStep}
        />
      ) : (
        <p className="relay-progress" role="status">
          {connected ? "Opening this chain…" : "Reconnecting to the room…"}
        </p>
      )}
    </div>
  );
}
