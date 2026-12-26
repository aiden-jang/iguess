import type { Award } from "@iguess/shared/awards";
import type { useGameSocket } from "./useWebSocket";
import type { roomView } from "./roomView";

type Socket = ReturnType<typeof useGameSocket>;
type View = ReturnType<typeof roomView>;
export type RoomBannerProps = Pick<
  View,
  | "phase"
  | "youAreWatching"
  | "soloWaiting"
  | "readyCount"
  | "youAreReady"
  | "resultRanked"
  | "humans"
  | "watching"
  | "youAreHost"
  | "isDrawer"
> &
  Pick<
    Socket,
    | "turnEnd"
    | "connected"
    | "settings"
    | "updateSettings"
    | "startGame"
    | "setReady"
    | "game"
    | "wordChoices"
    | "chooseWord"
    | "skipWord"
    | "players"
  > & {
    isAIMode: boolean;
    awards: Award[];
    youId?: string;
    effectiveMode: string;
    copyResults: () => Promise<void>;
    resultsCopied: boolean;
    resultsFallback: string;
    resultSummary: () => string;
    wordLetters: string[];
  };

export type LobbyReadyProps = Pick<View, "youAreReady" | "youAreHost"> &
  Pick<Socket, "connected" | "setReady"> & { isAIMode: boolean };
