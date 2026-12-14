import { lazy } from "react";
import "./game.css";
import { RoomError } from "./RoomError";
import { RoomStatus } from "./RoomStatus";
import { useGameSocket } from "./useWebSocket";
import { loadClassicRoom, loadRelayRoom } from "./roomModules";
const ClassicRoom = lazy(() =>
  loadClassicRoom().then(({ ClassicRoom }) => ({ default: ClassicRoom })),
);
const RelayRoom = lazy(() =>
  loadRelayRoom().then(({ RelayRoom }) => ({ default: RelayRoom })),
);

export interface RoomScreenProps {
  room: string;
  onLeave: () => void;
  socket: ReturnType<typeof useGameSocket>;
}

export function Room({
  name,
  room,
  mode,
  avatar,
  create,
  onLeave,
}: {
  name: string;
  room: string;
  mode: string;
  avatar: string;
  create?: boolean;
  onLeave: () => void;
}) {
  const socket = useGameSocket(room, name, mode, avatar, create);
  if (socket.fatal === "full")
    return <RoomStatus kind="full" room={room} onLeave={onLeave} />;
  if (socket.fatal)
    return <RoomError reason={socket.fatal} onLeave={onLeave} />;
  if (socket.serverMode === "relay")
    return <RelayRoom room={room} onLeave={onLeave} socket={socket} />;
  if (!socket.serverMode && mode === "relay")
    return <RoomStatus kind="opening" room={room} onLeave={onLeave} />;
  return (
    <ClassicRoom
      room={room}
      onLeave={onLeave}
      socket={socket}
      requestedMode={mode}
    />
  );
}
