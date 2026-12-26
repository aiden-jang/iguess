import { useRef, useState } from "react";
import type { DrawOp, PlayerInfo } from "@iguess/shared";
import { PRINT_LIMIT, type EvidenceItem } from "./evidenceCard";
import { DrawingThumbnail } from "./DrawingThumbnail";
import { renderDrawing, saveCanvasPng } from "./canvasExport";
import { isAI } from "./roomView";
import { GalleryReplay } from "./GalleryReplay";
import { Icon } from "./Icon";
import { SavePrint } from "./SavePrint";
import "./exhibition.css";

/** A finished turn: the still for sharing, plus the strokes so it can be replayed. */
export interface GalleryShot extends EvidenceItem {
  index: string;
  drawerId: string | null;
  ops: DrawOp[];
  aspectRatio?: number;
}

interface EndScreenProps {
  gallery: GalleryShot[];
  prepare: (selected?: GalleryShot[]) => Promise<File>;
  blankRounds?: number;
  players: PlayerInfo[];
  status?: "loading" | "complete" | "incomplete";
}

export function EndScreen({
  gallery,
  blankRounds = 0,
  prepare,
  players,
  status,
}: EndScreenProps) {
  const [error, setError] = useState("");
  const [replay, setReplay] = useState<GalleryShot | null>(null);
  const [picks, setPicks] = useState<GalleryShot[] | null>(null);
  const selection = picks?.every((item) => gallery.includes(item))
    ? picks
    : null;
  const current = replay ? gallery.indexOf(replay) : -1;
  const button = useRef<HTMLButtonElement | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  function move(direction: number) {
    const row = strip.current;
    const first = row?.firstElementChild;
    const second = first?.nextElementSibling;
    if (!row || !first || !second) return;
    const step =
      second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    row.scrollBy({ left: direction * step });
  }
  function closeReplay() {
    setReplay(null);
    button.current?.focus();
    button.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function save(item: GalleryShot) {
    setError("");
    try {
      if (saveCanvasPng(renderDrawing(item.ops), item.index)) return;
    } catch {
      /* Report an unavailable canvas below. */
    }
    setError("Couldn’t save this drawing. Please try again.");
  }
  if (status === "loading" && gallery.length === 0)
    return (
      <p className="blank-round-note" role="status">
        Loading finished drawings…
      </p>
    );
  if (gallery.length === 0)
    return (
      <section className="empty-gallery">
        <h2>
          {blankRounds ? "Minimalism. Committed." : "No evidence on file."}
        </h2>
        <p>
          {status === "incomplete"
            ? "The room couldn’t recover these drawings. Rejoin to try again."
            : blankRounds
              ? `${blankRounds} blank ${blankRounds === 1 ? "canvas" : "canvases"}. Nothing to save this time. Another round?`
              : "There are no saved drawings from this game."}
        </p>
      </section>
    );
  return (
    <section className="results-gallery" aria-label="Finished drawings">
      <div className="gallery-heading" data-choosing={!!selection}>
        <h2>{selection ? "Your collage" : "The exhibition"}</h2>
        {gallery.length > 1 && !selection && (
          <div className="gallery-nav">
            <button aria-label="Previous drawing" onClick={() => move(-1)}>
              <Icon name="left" />
            </button>
            <button aria-label="Next drawing" onClick={() => move(1)}>
              <Icon name="right" />
            </button>
          </div>
        )}
        <div className="gallery-actions">
          {gallery.length > 1 && (
            <button
              type="button"
              className="lift"
              disabled={status === "loading"}
              onClick={() => {
                setReplay(null);
                setPicks(selection ? null : []);
              }}
            >
              {selection ? "Done" : "Choose drawings"}
            </button>
          )}
          <SavePrint
            source={selection ?? gallery}
            prepare={() => prepare(selection ?? undefined)}
            label={selection ? "Save collage" : "Save the evidence"}
            disabled={status === "loading" || selection?.length === 0}
          />
        </div>
        {selection ? (
          <small role="status" className="share-limit">
            {selection.length} of {Math.min(gallery.length, PRINT_LIMIT)}{" "}
            picked.{" "}
            {selection.length === PRINT_LIMIT
              ? "Remove one to pick another."
              : "Pick in print order."}
          </small>
        ) : (
          gallery.length > PRINT_LIMIT && (
            <small className="share-limit">
              Quick save includes the first {PRINT_LIMIT} of {gallery.length}.
              Choose drawings for a custom collage.
            </small>
          )
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {status === "loading" && (
        <p className="blank-round-note" role="status">
          Loading more drawings…
        </p>
      )}
      {status === "incomplete" && (
        <p className="blank-round-note" role="status">
          Some drawings couldn’t be recovered.
        </p>
      )}
      {blankRounds > 0 && (
        <p className="blank-round-note">
          Also submitted: {blankRounds} blank{" "}
          {blankRounds === 1 ? "canvas" : "canvases"}. A restrained
          contribution.
        </p>
      )}
      {current >= 0 && (
        <GalleryReplay
          gallery={gallery}
          current={current}
          close={closeReplay}
          save={save}
          onChange={setReplay}
        />
      )}
      <div
        className="gallery-strip"
        data-count={gallery.length}
        data-choosing={!!selection}
        ref={strip}
      >
        {gallery.map((g, i) => {
          const position = selection?.indexOf(g) ?? -1;
          const artist =
            g.artist ??
            players.find((p) => p.id === g.drawerId)?.name ??
            (isAI(g.drawerId) ? "AI" : "an uncredited artist");
          return (
            <figure key={g.index} className="drawing-card">
              <div className="exhibit-art">
                <span className="sr-only">Exhibit {i + 1}</span>
                <DrawingThumbnail src={g.png} word={g.word} />
              </div>
              <figcaption>
                <strong className="exhibit-word">
                  <bdi>{g.word}</bdi>
                </strong>
                <span className="exhibit-artist">
                  by <bdi>{artist}</bdi>
                </span>
                {selection ? (
                  <button
                    className="exhibit-pick"
                    type="button"
                    aria-label={`Pick ${i + 1}: ${g.word} by ${artist}${position < 0 ? "" : `, print position ${position + 1}`}`}
                    aria-pressed={position !== -1}
                    disabled={
                      position === -1 && selection.length === PRINT_LIMIT
                    }
                    onClick={() =>
                      setPicks(
                        position === -1
                          ? [...selection, g]
                          : selection.filter((shot) => shot !== g),
                      )
                    }
                  >
                    <span>{position !== -1 ? position + 1 : "+"}</span>
                  </button>
                ) : (
                  <div className="exhibit-buttons">
                    <button
                      type="button"
                      title="Save drawing"
                      aria-label={`Save drawing: ${g.word}`}
                      onClick={() => save(g)}
                    >
                      <Icon name="save" />
                    </button>
                    <button
                      className="exhibit-replay"
                      type="button"
                      title={
                        current === i ? "Close replay" : "Watch it being drawn"
                      }
                      aria-label={`${current === i ? "Close replay" : "Replay"}: ${g.word}`}
                      aria-pressed={current === i}
                      onClick={(event) => {
                        if (current === i) {
                          setReplay(null);
                          return;
                        }
                        button.current = event.currentTarget;
                        setReplay(g);
                      }}
                    >
                      <Icon name={current === i ? "close" : "play"} />
                    </button>
                  </div>
                )}
                {g.aiParticipated === false ? null : g.right ? (
                  <p className="exhibit-right">
                    <Icon name="check" /> The AI got it.
                  </p>
                ) : g.guess ? (
                  <p>
                    The machine guessed <q dir="auto">{g.guess}</q>
                  </p>
                ) : (
                  <p>AI: no comment. Probably for the best.</p>
                )}
              </figcaption>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
