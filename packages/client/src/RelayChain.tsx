import { useRef } from "react";
import type { RelayEntry } from "@iguess/shared/relay";
import type { RoomScreenProps } from "./Room";
import { AvatarFace } from "./AvatarFace";
import { Icon } from "./Icon";
import { Mark, Swoop, Rays } from "./RelayArt";
import { RelayBoard } from "./RelayBoard";
import { RelayExport } from "./RelayExport";

type OpenDrawing = (leg: number, id: string) => void;

function ChainDrawing({
  entry,
  actor,
  leg,
  final = false,
  open,
}: {
  entry: Extract<RelayEntry, { kind: "drawing" }>;
  actor: string;
  leg: number;
  final?: boolean;
  open: OpenDrawing | undefined;
}) {
  return (
    <div className={final ? "relay-print" : "relay-mini"}>
      <RelayBoard
        ops={entry.ops}
        label={final && open ? "Final drawing" : "Drawing by " + actor}
      />
      {open && (
        <button
          type="button"
          id={"relay-watch-" + (final ? "final" : leg)}
          aria-label={
            final
              ? "Replay final drawing by " + actor
              : "Replay drawing by " + actor + ", leg " + (leg + 1)
          }
          onClick={(event) => open(leg, event.currentTarget.id)}
        >
          {!final && (
            <span>
              <Icon name="play" /> Replay
            </span>
          )}
        </button>
      )}
    </div>
  );
}

function StartingWord({ word }: { word: string }) {
  return (
    <div className="relay-start">
      <span>Starting word</span>
      <h2
        data-length={
          word.length > 14 ? "phrase" : word.length > 6 ? "long" : "short"
        }
      >
        {word.length > 14 ? (
          <bdi>{word}</bdi>
        ) : (
          <Mark>
            <bdi>{word}</bdi>
          </Mark>
        )}
      </h2>
    </div>
  );
}

export function RelayChain({
  chain,
  actor,
  open,
  step,
  setStep,
}: {
  chain: NonNullable<RoomScreenProps["socket"]["relayChain"]>;
  actor: (leg: number) => { name: string; avatar: string };
  open: OpenDrawing;
  step: number | null;
  setStep: (step: number | null) => void;
}) {
  const total = chain.entries.length;
  const mode = useRef<HTMLButtonElement>(null);
  const shown = step ?? total;
  const complete = shown === total;
  const last = chain.entries[shown - 1];
  const replay = complete ? open : undefined;
  return (
    <>
      <section className="relay-endpoints" aria-label="Chain summary">
        <StartingWord word={chain.word} />
        <Swoop />
        <div className="relay-end" aria-live="polite" aria-atomic="true">
          {last?.kind === "drawing" && <Rays />}
          <span>
            {complete
              ? total % 2 === 0
                ? "Final guess"
                : "Final drawing"
              : shown
                ? `Pass ${shown} of ${total}`
                : `${total} passes to reveal`}
            {last && last.kind !== "skipped" && (
              <small>
                {" "}
                by <bdi>{actor(shown - 1).name}</bdi>
              </small>
            )}
          </span>
          {!last ? (
            <strong className="relay-mystery" aria-hidden>
              ?
            </strong>
          ) : last.kind === "drawing" ? (
            <ChainDrawing
              entry={last}
              actor={actor(shown - 1).name}
              leg={shown - 1}
              final
              open={replay}
            />
          ) : last.kind === "guess" ? (
            <q dir="auto">{last.text}</q>
          ) : (
            <strong>Pass skipped</strong>
          )}
        </div>
      </section>
      <div className="relay-controls">
        <button
          ref={mode}
          className="btn"
          type="button"
          onClick={() => setStep(complete ? 0 : null)}
        >
          {complete ? "One pass at a time" : "Show all"}
        </button>
        {complete ? (
          <RelayExport chain={chain} actor={actor} />
        ) : (
          <div>
            <button
              className="btn"
              type="button"
              aria-label="Previous pass"
              disabled={!shown}
              onClick={() => setStep(shown - 1)}
            >
              <Icon name="left" />
            </button>
            <button
              className="btn blue"
              type="button"
              onClick={() => {
                if (shown + 1 === total)
                  mode.current?.focus({ preventScroll: true });
                setStep(shown + 1);
              }}
            >
              Reveal pass {shown + 1} <Icon name="right" />
            </button>
          </div>
        )}
      </div>
      {shown > 0 && (
        <>
          <div className="path-label">
            <h2>How it happened</h2>
            <span>
              {shown} of {total}
            </span>
          </div>
          <ol
            className="relay-path"
            data-count={chain.entries.length}
            aria-label="Passes in order"
          >
            {chain.entries.slice(0, shown).map((entry, leg) => {
              const player = actor(leg);
              return (
                <li key={leg}>
                  <div className="relay-who">
                    <AvatarFace value={player.avatar} />
                    <span>
                      <b>
                        <bdi>{player.name}</bdi>
                      </b>{" "}
                      {entry.kind === "drawing"
                        ? "drew"
                        : entry.kind === "guess"
                          ? "guessed"
                          : "missed a pass"}
                    </span>
                    <small>0{leg + 1}</small>
                  </div>
                  <div>
                    {entry.kind === "drawing" ? (
                      <ChainDrawing
                        entry={entry}
                        actor={player.name}
                        leg={leg}
                        open={replay}
                      />
                    ) : (
                      <div className="relay-quote">
                        {entry.kind === "guess" ? (
                          <q dir="auto">{entry.text}</q>
                        ) : (
                          <span>Pass skipped</span>
                        )}
                      </div>
                    )}
                    {"restart" in entry && entry.restart && (
                      <p className="relay-restarted">
                        Restarted with <q dir="auto">{entry.restart}</q>
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </>
  );
}
