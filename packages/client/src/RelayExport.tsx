import type { RelayServerMessage } from "@iguess/shared/relay";
import { drawingFilename } from "./downloadName";
import { renderChain } from "./relayPrint";
import { SavePrint } from "./SavePrint";

export function RelayExport({
  chain,
  actor,
}: {
  chain: Extract<RelayServerMessage, { type: "relay_chain" }>;
  actor: (leg: number) => { name: string };
}) {
  return (
    <div className="relay-export">
      <SavePrint
        source={chain}
        label="Save chain"
        prepare={async () =>
          new File(
            [await renderChain(chain, actor)],
            drawingFilename("relay", String(chain.index + 1)),
            { type: "image/png" },
          )
        }
      />
    </div>
  );
}
