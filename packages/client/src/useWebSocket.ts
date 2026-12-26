import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type {
  ClientMessage,
  DrawOp,
  Point,
  RoomSettings,
} from "@iguess/shared";
import { initialRoomState, roomMessage } from "./roomMessages";
import { DrawFeed } from "./drawFeed";
import { roomTransport, type RoomFailure } from "./roomTransport";

export function useGameSocket(
  room: string,
  name: string,
  mode: string,
  avatar: string,
  create?: boolean,
) {
  const [state, dispatch] = useReducer(
    roomMessage,
    undefined,
    initialRoomState,
  );
  const [connected, setConnected] = useState(false);
  const [fatal, setFatal] = useState<RoomFailure | null>(null);
  const transport = useRef<ReturnType<typeof roomTransport> | null>(null);
  const feed = useRef(new DrawFeed()).current;
  useEffect(() => {
    feed.reset();
    dispatch({ type: "reset" });
    setConnected(false);
    setFatal(null);
    if (!room || !name) return;
    const connection = roomTransport({
      room,
      name,
      mode,
      avatar,
      create,
      connected: setConnected,
      fatal: setFatal,
      message: (message) => {
        if (message.type === "draw") {
          feed.emit(message.op);
          if (message.op.kind === "clear")
            dispatch({ type: "draw_history", canRedo: false });
        } else if (message.type === "canvas_sync") feed.reset(message.ops);
        else
          dispatch(
            message.type === "react"
              ? { ...message, receivedAt: Date.now() }
              : message,
          );
      },
    });
    transport.current = connection;
    return () => {
      connection.dispose();
      transport.current = null;
    };
  }, [room, name, mode, avatar, create, feed]);
  useEffect(() => {
    const oldest = state.reactions[0];
    if (!oldest) return;
    const timer = setTimeout(
      () => dispatch({ type: "expire_reaction", id: oldest.id }),
      Math.max(0, oldest.expiresAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [state.reactions]);
  const send = useCallback(
    (message: ClientMessage) => transport.current?.send(message) ?? false,
    [],
  );
  const sendDraw = useCallback(
    (op: DrawOp) => send({ type: "draw", op }),
    [send],
  );
  const lastCursorAt = useRef(0);
  const sendCursor = useCallback(
    (point: Point | null) => {
      const now = Date.now();
      const last = lastCursorAt.current;
      if (point ? now - Math.abs(last) < 66 : last <= 0) return;
      lastCursorAt.current = point ? now : -last;
      send({ type: "cursor", point });
    },
    [send],
  );
  return {
    ...state,
    connected,
    fatal,
    send,
    sendDraw,
    subscribeDraw: feed.subscribe,
    sendCursor,
    sendChat: useCallback(
      (text: string, id: string) => send({ type: "chat", text, id }),
      [send],
    ),
    chooseWord: useCallback(
      (word: string) => {
        send({ type: "choose_word", word });
      },
      [send],
    ),
    skipWord: useCallback(() => {
      send({ type: "skip_word" });
    }, [send]),
    updateSettings: useCallback(
      (settings: Partial<RoomSettings> & { togglePack?: string }) => {
        send({ type: "set_settings", settings });
      },
      [send],
    ),
    react: useCallback(
      (emoji: string) => {
        send({ type: "react", emoji });
      },
      [send],
    ),
    setReady: useCallback(
      (ready: boolean) => {
        send({ type: "ready", ready });
      },
      [send],
    ),
    kick: useCallback(
      (playerId: string) => {
        send({ type: "kick", playerId });
      },
      [send],
    ),
    startGame: useCallback(() => {
      send({ type: "start_game" });
    }, [send]),
    socketBacklog: useCallback(() => transport.current?.backlog() ?? 0, []),
    leave: useCallback(() => transport.current?.leave(), []),
  };
}
