import { useEffect, useState } from "react";
import { useOnline } from "./useOnline";

export function useRoomConnection(socketConnected: boolean) {
  const online = useOnline();
  const connected = online && socketConnected;
  const [everConnected, setEverConnected] = useState(connected);
  useEffect(() => {
    if (connected) setEverConnected(true);
  }, [connected]);
  return {
    online,
    connected,
    everConnected,
    reconnecting: everConnected && !connected,
  };
}
