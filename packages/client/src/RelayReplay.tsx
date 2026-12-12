import { useLayoutEffect, useState } from "react";
import type { RoomScreenProps } from "./Room";
import { AvatarFace } from "./AvatarFace";
import { Icon } from "./Icon";
import { Mark } from "./RelayArt";
import { RelayBoard } from "./RelayBoard";
import { Replay } from "./Replay";
import "./relay-replay.css";

export function RelayReplay({
  chain,
  actor,
  start,
  back,
}: {
  chain: NonNullable<RoomScreenProps["socket"]["relayChain"]>;
  actor: (leg: number) => { name: string; avatar: string };
  start: number;
  back: () => void;
}) {
  const [leg, setLeg] = useState(start);
  const { entries, word } = chain;
  const artist = actor(leg);
  const entry = entries[leg];
  const prior = entries[leg - 1];
  const next = entries[leg + 1];
  const drawings = entries.flatMap((item, i) =>
    item.kind === "drawing" ? [i] : [],
  );
  const position = drawings.indexOf(leg);
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [leg]);
  if (entry.kind !== "drawing") return null;

  function neighbor(direction: -1 | 1) {
    const index = drawings[position + direction];
    const item = entries[index];
    if (item?.kind !== "drawing") return null;
    const name = actor(index).name;
    const label = direction > 0 ? "Next drawing" : "Previous drawing";
    return (
      <div className="relay-neighbor">
        <RelayBoard ops={item.ops} label={"Drawing by " + name} />
        <button type="button" onClick={() => setLeg(index)}>
          <span>
            <small>{label}</small>
            <bdi>{name}</bdi>’s turn
          </span>
          <Icon name={direction > 0 ? "right" : "left"} />
        </button>
      </div>
    );
  }

  return (
    <div className="relay-replay">
      <div className="return">
        <button type="button" className="relay-back" onClick={back}>
          <Icon name="left" /> Back to chain
        </button>
        <span>
          Drawing {position + 1} of {drawings.length}
        </span>
      </div>
      <div className="relay-film">
        <div className="relay-artist" aria-live="polite">
          <AvatarFace value={artist.avatar} />
          <div>
            <p className="eyebrow">
              Leg {leg + 1} of {entries.length}
            </p>
            <h1>
              <bdi>{artist.name}</bdi>’s drawing
            </h1>
          </div>
        </div>
        <Replay key={leg} aspectRatio={3 / 2} ops={entry.ops} showProgress />
        <aside className="relay-context" aria-label="Drawing context">
          <article>
            {entry.restart ? (
              <>
                <p>Restarted with</p>
                <strong>
                  <bdi>{entry.restart}</bdi>
                </strong>
              </>
            ) : prior?.kind === "guess" ? (
              <>
                <p>
                  <bdi>{actor(leg - 1).name}</bdi> guessed
                </p>
                <strong>
                  <bdi>{prior.text}</bdi>
                </strong>
              </>
            ) : (
              <>
                <p>Starting word</p>
                <strong>
                  {word.length <= 14 ? (
                    <Mark>
                      <bdi>{word}</bdi>
                    </Mark>
                  ) : (
                    <bdi>{word}</bdi>
                  )}
                </strong>
              </>
            )}
          </article>
          {next && (
            <article>
              <p>
                <AvatarFace value={actor(leg + 1).avatar} />
                <span>
                  <bdi>{actor(leg + 1).name}</bdi>{" "}
                  {next.kind === "guess" ? "guessed" : "missed a pass"}
                </span>
              </p>
              {next.kind === "guess" ? (
                <q dir="auto">{next.text}</q>
              ) : (
                <strong>Pass skipped</strong>
              )}
            </article>
          )}
          {neighbor(1)}
          {neighbor(-1)}
        </aside>
      </div>
    </div>
  );
}
