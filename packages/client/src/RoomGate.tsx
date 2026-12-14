import {
  Component,
  lazy,
  Suspense,
  type ComponentProps,
  type ReactNode,
} from "react";
import type { Room as LiveRoom } from "./Room";
import { RoomError } from "./RoomError";
import { RoomStatus } from "./RoomStatus";
import { loadClassicRoom, loadRelayRoom } from "./roomModules";

const loadRoom = () => import("./Room");
const LazyRoom = lazy(() => loadRoom().then(({ Room }) => ({ default: Room })));

export function preloadRoom(mode: string) {
  void loadRoom().catch(() => {});
  const loadMode = mode === "relay" ? loadRelayRoom : loadClassicRoom;
  void loadMode().catch(() => {});
}

type Props = ComponentProps<typeof LiveRoom>;
class RoomBoundary extends Component<
  { children: ReactNode; onLeave: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <RoomError reason="load" onLeave={this.props.onLeave} />
    ) : (
      this.props.children
    );
  }
}
export function RoomGate(props: Props) {
  return (
    <RoomBoundary onLeave={props.onLeave}>
      <Suspense
        fallback={
          <RoomStatus
            kind="opening"
            room={props.room}
            onLeave={props.onLeave}
          />
        }
      >
        <LazyRoom {...props} />
      </Suspense>
    </RoomBoundary>
  );
}
