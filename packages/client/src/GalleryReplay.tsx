import { useEffect, useRef } from "react";
import type { GalleryShot } from "./EndScreen";
import { Icon } from "./Icon";
import { Replay } from "./Replay";

export function GalleryReplay({
  gallery,
  current,
  close,
  save,
  onChange,
}: {
  gallery: GalleryShot[];
  current: number;
  close: () => void;
  save: (shot: GalleryShot) => void;
  onChange: (shot: GalleryShot) => void;
}) {
  const frame = useRef<HTMLElement>(null);
  const shot = gallery[current]!;
  useEffect(() => {
    frame.current?.scrollIntoView({ block: "nearest" });
  }, [shot]);
  return (
    <section
      ref={frame}
      className="gallery-player"
      aria-label="Drawing replay"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented) close();
      }}
    >
      <header>
        <strong aria-live="polite">
          <bdi>{shot.word}</bdi>
          {shot.artist && (
            <>
              {" "}
              · <bdi>{shot.artist}</bdi>
            </>
          )}
        </strong>
        {gallery.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous replay"
              disabled={!current}
              onClick={() => onChange(gallery[current - 1]!)}
            >
              <Icon name="left" />
            </button>
            <small>
              {current + 1} / {gallery.length}
            </small>
            <button
              type="button"
              aria-label="Next replay"
              disabled={current === gallery.length - 1}
              onClick={() => onChange(gallery[current + 1]!)}
            >
              <Icon name="right" />
            </button>
          </>
        )}
        <button
          type="button"
          aria-label="Save replay drawing"
          onClick={() => save(shot)}
        >
          <Icon name="save" />
        </button>
        <button
          type="button"
          aria-label={`Show still: ${shot.word}`}
          onClick={close}
        >
          <Icon name="close" />
        </button>
      </header>
      <Replay
        key={shot.index}
        ops={shot.ops}
        aspectRatio={shot.aspectRatio}
        showProgress
      />
    </section>
  );
}
