import { useRoomConnection } from "./useRoomConnection";
import "./relay.css";
import "./relay-studio.css";
import { RelayLobby } from "./RelayLobby";
import { RoomHeader } from "./RoomHeader";
import { Scoreboard } from "./Scoreboard";
import { RelayTurn } from "./RelayTurn";
import { RelayReveal } from "./RelayReveal";
import { useRoomInvite } from "./useRoomInvite";
import { useRoomViewport } from "./useRoomViewport";
import { useWakeLock } from "./useWakeLock";
import { useMuted } from "./useMuted";
import type { RoomScreenProps } from "./Room";

export function RelayRoom({
  room,
  socket: transport,
  onLeave,
}: RoomScreenProps) {
  const { online, connected, everConnected } = useRoomConnection(
    transport.connected,
  );
  const socket = online ? transport : { ...transport, connected };
  const { relay, players, you } = socket;
  useRoomViewport();
  useWakeLock(
    connected && relay?.phase === "active" && relay.assignment.kind !== "watch",
  );
  const { muted, toggleMuted } = useMuted();
  const invite = useRoomInvite(room, "relay", "Drawing Relay");
  const host = you?.isHost ?? false;
  const drawing = relay?.phase === "active" && relay.assignment.kind === "draw";
  return (
    <div
      className="relay-room"
      data-phase={relay?.phase}
      data-drawing={drawing}
    >
      <RoomHeader
        players={players}
        room={room}
        modeLabel="Drawing Relay"
        showScores={false}
        connected={connected}
        online={online}
        everConnected={everConnected}
        inviteResult={invite.inviteResult}
        inviteUrl={invite.inviteUrl}
        onInvite={invite.handleInvite}
        muted={muted}
        onToggleMute={toggleMuted}
        onLeave={() => {
          socket.leave();
          onLeave();
        }}
      >
        <Scoreboard
          ranked={players}
          game={null}
          showScores={false}
          youId={you?.id ?? null}
          youAreHost={host}
          onKick={socket.kick}
        />
      </RoomHeader>
      <main
        id="room-main"
        tabIndex={-1}
        className={drawing ? "relay-main" : "relay-main relay-studio"}
      >
        {!connected && (
          <p className="relay-notice" role="status">
            {relay?.phase === "active" && relay.assignment.kind !== "watch"
              ? "Connection lost. Rejoining… Your seat is held through this handoff."
              : "Connection lost. Rejoining the relay…"}
          </p>
        )}
        {socket.relayNotice && (
          <p className="relay-notice" role="status">
            {socket.relayNotice}
          </p>
        )}
        {!relay && <h1>Opening your relay…</h1>}
        {relay?.phase === "lobby" && <RelayLobby socket={socket} />}
        {relay?.phase === "active" && (
          <RelayTurn
            key={`${relay.id}:${relay.leg}`}
            state={relay}
            socket={socket}
            room={room}
          />
        )}
        {relay?.phase === "reveal" && (
          <RelayReveal key={relay.id} state={relay} socket={socket} />
        )}
      </main>
    </div>
  );
}
