import {
  RELAY_PICK_MS,
  RELAY_DRAW_MS,
  RELAY_GUESS_MS,
  RELAY_MIN_PLAYERS,
} from "@iguess/shared/relay";
import type { RoomScreenProps } from "./Room";
import { AvatarFace } from "./AvatarFace";
import { Icon } from "./Icon";
import { RelayRevealChoice } from "./RelayRevealChoice";
import { Mark, SampleSnail, Swoop } from "./RelayArt";
import "./relay-lobby.css";

function RelayExample() {
  return (
    <section className="relay-example" aria-labelledby="relay-example-title">
      <h2 id="relay-example-title">How it works</h2>
      <div className="relay-example-flow">
        <div>
          <div className="paper first">
            <Mark>snail</Mark>
          </div>
          <b>Pick a word</b>
          <span>{RELAY_PICK_MS / 1000} seconds</span>
        </div>
        <Swoop />
        <div>
          <div className="paper">
            <SampleSnail />
          </div>
          <b>Draw it</b>
          <span>{RELAY_DRAW_MS / 1000} seconds</span>
        </div>
        <Swoop />
        <div>
          <div className="paper last">“cinnamon roll”</div>
          <b>Pass a guess</b>
          <span>{RELAY_GUESS_MS / 1000} seconds</span>
        </div>
      </div>
    </section>
  );
}

export function RelayLobby({ socket }: Pick<RoomScreenProps, "socket">) {
  const { players, you, connected, startGame, setReady } = socket;
  const participants = players.filter(
    (p) => !p.spectator && p.connected !== false,
  );
  const ready = participants.filter((p) => p.ready).length;
  const needed = RELAY_MIN_PLAYERS - participants.length;
  return (
    <div className="relay-lobby">
      <div className="relay-pitch">
        <p className="eyebrow">Drawing Relay</p>
        <h1>
          Draw it. <br />
          <Mark>Pass it on.</Mark>
        </h1>
        <p className="lede">
          Everyone draws a word, then guesses someone else’s drawing.{" "}
          {needed > 0 ? (
            "See how each idea changes."
          ) : (
            <>See what survives {participants.length} passes.</>
          )}
        </p>
        <RelayRevealChoice />
      </div>
      <section className="relay-ready" aria-labelledby="relay-players">
        <div className="lineup">
          <h2 id="relay-players">In the room</h2>
          <span role="status">
            {ready} of {participants.length} ready
          </span>
        </div>
        <ul aria-labelledby="relay-players">
          {players.map((player) => {
            const status =
              player.connected === false
                ? "Reconnecting"
                : player.spectator
                  ? "Watching"
                  : player.ready
                    ? "Ready"
                    : "Waiting";
            return (
              <li key={player.id}>
                <AvatarFace value={player.avatar ?? "🐶"} />
                <strong>
                  {player.name}
                  {player.id === you?.id && " (you)"}
                </strong>
                {player.isHost && <small>Host</small>}
                <span data-ready={status === "Ready"}>
                  {status === "Ready" && <Icon name="check" />}
                  {status}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="relay-lobby-actions">
          {you && !you.spectator && (
            <button
              type="button"
              className="btn"
              aria-pressed={!!you.ready}
              disabled={!connected}
              onClick={() => setReady(!you.ready)}
            >
              {you.ready && <Icon name="check" />}
              {you.ready ? "Ready" : "I’m ready"}
            </button>
          )}
          {you?.isHost ? (
            <button
              type="button"
              className="btn blue"
              disabled={!connected || needed > 0}
              onClick={startGame}
              aria-describedby="relay-required"
            >
              Start relay <Icon name="right" />
            </button>
          ) : (
            <p>Waiting for the host to start.</p>
          )}
        </div>
        <p id="relay-required" role="status">
          {needed > 0 ? (
            <>
              Invite {needed} more {needed === 1 ? "player" : "players"} to
              start.
            </>
          ) : (
            <>
              {RELAY_MIN_PLAYERS} players needed to start. Everyone plays at
              once.
            </>
          )}
        </p>
      </section>
      <RelayExample />
    </div>
  );
}
