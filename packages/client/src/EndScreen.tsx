import { isAI } from "./roomView";
import { useRef, useState } from "react";
import type { DrawOp, PlayerInfo } from "@iguess/shared";
import type { Award } from "@iguess/shared/awards";
import type { EvidenceItem } from "./evidenceCard";
import { DrawingThumbnail } from "./DrawingThumbnail";
import { Replay } from "./Replay";
import { Icon } from "./Icon";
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
  awards: Award[];
  onSave: () => Promise<string | void> | string | void;
  onShare: () => Promise<string | void>;
  canShare: boolean;
  blankRounds?: number;
  saving: boolean;
  players: PlayerInfo[];
  status?: "loading" | "complete" | "incomplete";
}

export function EndScreen({
  gallery,
  blankRounds = 0,
  awards,
  onSave,
  onShare,
  canShare,
  saving,
  players,
  status,
}: EndScreenProps) {
  const [shareMessage, setShareMessage] = useState("");
  const [replay, setReplay] = useState<GalleryShot | null>(null);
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
      <div className="gallery-heading">
        <h2>The exhibition</h2>
        {gallery.length > 1 && (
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
          <button
            className="lift gallery-save"
            aria-label={saving ? "Preparing image…" : "Save the evidence"}
            disabled={saving || status === "loading"}
            onClick={async () => {
              setShareMessage("");
              try {
                setShareMessage((await onSave()) || "");
              } catch {
                setShareMessage(
                  "Couldn’t prepare the image. Please try again.",
                );
              }
            }}
            title={
              gallery.length > 8
                ? "The share image includes the first eight drawings. All drawings stay in this room."
                : "Save the finished drawings in one image"
            }
          >
            <Icon name="save" />
            <span>{saving ? "Preparing image…" : "Save the evidence"}</span>
          </button>
          {canShare && (
            <button
              className="lift"
              disabled={saving}
              onClick={async () => setShareMessage((await onShare()) || "")}
            >
              Share image
            </button>
          )}
          {gallery.length > 8 && (
            <small className="share-limit">
              First 8 of {gallery.length} drawings in the image.
            </small>
          )}
          <p className="share-feedback" role="status">
            {shareMessage}
          </p>
        </div>
      </div>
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
      <div className="gallery-strip" data-count={gallery.length} ref={strip}>
        {gallery.map((g, i) => (
          <figure key={g.index} className="drawing-card">
            <div className="exhibit-art">
              <span className="sr-only">Exhibit {i + 1}</span>
              {replay === g ? (
                <Replay ops={g.ops} size={200} aspectRatio={g.aspectRatio} />
              ) : (
                <DrawingThumbnail src={g.png} word={g.word} />
              )}
            </div>
            <figcaption>
              <strong className="exhibit-word">{g.word}</strong>
              <span className="exhibit-artist">
                {isAI(g.drawerId)
                  ? "A curated doodle from the machine"
                  : `by ${g.artist ?? players.find((player) => player.id === g.drawerId)?.name ?? "an uncredited artist"}`}
              </span>
              <button
                className="exhibit-replay"
                aria-pressed={replay === g}
                aria-label={`${replay === g ? "Show still" : "Replay"}: ${g.word}`}
                onClick={() => setReplay(replay === g ? null : g)}
                title={
                  replay === g
                    ? "show the finished drawing"
                    : "watch it being drawn"
                }
              >
                <Icon name={replay === g ? "close" : "play"} />
              </button>
              {g.aiParticipated === false ? (
                <p>
                  {isAI(g.drawerId) ? "Drawn by AI" : "Human-made. Somehow."}
                </p>
              ) : g.right ? (
                <p className="exhibit-right">
                  <Icon name="check" /> The AI got it. Credit where due.
                </p>
              ) : g.guess ? (
                <p>The machine: &ldquo;{g.guess}&rdquo;</p>
              ) : (
                <p>AI: no comment. Probably for the best.</p>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
      {awards.length > 0 && (
        <ul className="gallery-awards" aria-label="Game awards">
          {awards.map((a) => (
            <li key={a.title}>
              <span>{a.title}</span>
              <strong>{a.who}</strong>
              <span>{a.detail}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
