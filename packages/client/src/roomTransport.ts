import type { RoomEntry } from "./join.types";
import type { ClientMessage, ServerMessage } from "@iguess/shared";
import {
  CLOSE_LEFT_ROOM,
  connectionProtocols,
} from "@iguess/shared/reconnectProtocol";
import { parseServerMessage } from "@iguess/shared/serverProtocol";
import { writeStored } from "./storage";
import {
  reconnectCredential,
  saveReconnectCredential,
} from "./reconnectCredential";

interface TransportOptions extends RoomEntry {
  avatar: string;
  connected: (value: boolean) => void;
  fatal: (reason: RoomFailure) => void;
  message: (message: ServerMessage) => void;
}

export type RoomFailure =
  "full" | "removed" | "moved" | "expired" | "taken" | "unreachable";

const FINAL_CLOSES: Partial<Record<number, RoomFailure>> = {
  4009: "full",
  4010: "removed",
  4011: "moved",
  4012: "expired",
  4013: "taken",
};

/** Owns one connection and its retries. Room state is replaced by the server on reconnect. */
export function roomTransport(options: TransportOptions) {
  let alive = true;
  let attempt = 0;
  let welcomed = false;
  let synced = false;
  let handshake: ReturnType<typeof setTimeout> | undefined;
  let relayDeadline = 0;
  let socket: WebSocket | null = null;
  let retry: ReturnType<typeof setTimeout> | null = null;
  const schedule = () => {
    if (!alive) return;
    options.connected(false);
    if (retry) clearTimeout(retry);
    if (attempt >= 5 && Date.now() >= relayDeadline) {
      alive = false;
      options.fatal("unreachable");
      return;
    }
    retry = setTimeout(
      () => {
        retry = null;
        if (alive) connect();
      },
      Math.min(5000, 500 * ++attempt),
    );
  };
  const connect = () => {
    const protocol = location.protocol === "https:" ? "wss" : "ws";
    const query = new URLSearchParams({
      name: options.name,
      mode: options.mode,
      avatar: options.avatar,
    });
    const creating = options.create && !welcomed;
    if (creating) query.set("create", "1");
    let ws: WebSocket;
    try {
      ws = new WebSocket(
        `${protocol}://${location.host}/rooms/${encodeURIComponent(options.room)}/ws?${query}`,
        connectionProtocols(creating ? "" : reconnectCredential(options.room)),
      );
    } catch {
      schedule();
      return;
    }
    socket = ws;
    synced = false;
    let identified = false;
    clearTimeout(handshake);
    handshake = setTimeout(() => {
      if (alive && socket === ws && !synced) ws.close();
    }, 12_000);
    ws.onclose = (event) => {
      if (!alive || socket !== ws) return;
      clearTimeout(handshake);
      socket = null;
      synced = false;
      options.connected(false);
      const failure = FINAL_CLOSES[event.code];
      if (failure) {
        alive = false;
        options.fatal(failure);
        return;
      }
      schedule();
    };
    ws.onmessage = (event) => {
      if (!alive || socket !== ws || typeof event.data !== "string") return;
      const message = parseServerMessage(event.data);
      if (!message) return;
      if (message.type === "relay_state") {
        const state = message.state;
        relayDeadline =
          state.phase === "active" && state.assignment.kind !== "watch"
            ? Date.now() + (state.endsAt - (state.serverNow ?? Date.now()))
            : 0;
      }
      if (message.type === "welcome") {
        welcomed = true;
        identified = true;
        saveReconnectCredential(options.room, message.reconnectToken);
        writeStored("iguess_room", message.roomId);
        writeStored("iguess_room_mode", message.mode);
      }
      options.message(message);
      // An open socket can still be showing the old turn. Enable controls only
      // once the replacement board and mode have arrived on this connection.
      if (
        !synced &&
        identified &&
        (message.type === "canvas_sync" || message.type === "relay_state")
      ) {
        clearTimeout(handshake);
        synced = true;
        attempt = 0;
        options.connected(true);
      }
    };
  };
  const retryNow = () => {
    if (!alive || document.visibilityState !== "visible") return;
    if (
      socket &&
      (socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING)
    )
      return;
    if (retry) clearTimeout(retry);
    attempt = 0;
    connect();
  };
  document.addEventListener("visibilitychange", retryNow);
  window.addEventListener("online", retryNow);
  // Effect cleanup can precede this microtask during React’s development mount check.
  queueMicrotask(() => {
    if (alive) connect();
  });
  return {
    send(message: ClientMessage): boolean {
      if (!alive || !synced || socket?.readyState !== WebSocket.OPEN)
        return false;
      // Past this point sending more preview ink risks replaying a stale turn.
      if (socket.bufferedAmount > 512 * 1024) {
        synced = false;
        options.connected(false);
        socket.close();
        return false;
      }
      try {
        socket.send(JSON.stringify(message));
        return true;
      } catch {
        synced = false;
        options.connected(false);
        socket.close();
        return false;
      }
    },
    backlog: () => socket?.bufferedAmount ?? 0,
    leave: () => socket?.close(CLOSE_LEFT_ROOM),
    dispose() {
      alive = false;
      clearTimeout(handshake);
      if (retry) clearTimeout(retry);
      document.removeEventListener("visibilitychange", retryNow);
      window.removeEventListener("online", retryNow);
      socket?.close();
    },
  };
}
