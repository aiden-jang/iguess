import type { PlayerInfo } from "@iguess/shared";
import { AvatarFace } from "./AvatarFace";
import { Icon } from "./Icon";
import { isAI } from "./roomView";
import "./lobby-roster.css";

export function LobbyRoster({
  players,
  youId,
}: {
  players: PlayerInfo[];
  youId?: string;
}) {
  if (!players.length) return null;
  return (
    <section className="lobby-roster" aria-labelledby="lobby-roster-title">
      <div className="lobby-count">
        <h2 id="lobby-roster-title">In the room</h2>
        <span>{players.length}</span>
      </div>
      <ul aria-labelledby="lobby-roster-title" tabIndex={0}>
        {players.map((player) => {
          const ai = isAI(player.id);
          const ready =
            player.ready && player.connected !== false && !player.spectator;
          return (
            <li key={player.id} data-ready={ready}>
              <AvatarFace value={ai ? "👽" : (player.avatar ?? "🐶")} />
              <div className="lobby-player">
                <strong>
                  {player.name}
                  {player.id === youId && " (you)"}
                </strong>
                <small>
                  {player.isHost && "Host · "}
                  {ai
                    ? "Confidence included."
                    : player.connected === false
                      ? "Reconnecting"
                      : player.spectator
                        ? "Watching"
                        : ready
                          ? "Ready"
                          : "Here"}
                </small>
              </div>
              {ai ? (
                <span className="lobby-ai">AI</span>
              ) : ready ? (
                <Icon name="check" />
              ) : (
                <Icon name="more" />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
