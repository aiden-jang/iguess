import { AvatarFace } from "./AvatarFace";
import { ComicRobot } from "./ComicArt";
import { Dots } from "./Dots";

export interface AiTake {
  won: boolean;
  guess: string | null;
}

export function AiComment({ won, guess }: AiTake) {
  return (
    <div className="ai-comment">
      <svg
        viewBox="-28 -72 310 326"
        stroke="var(--print)"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
        aria-hidden="true"
      >
        <ComicRobot />
      </svg>
      <AvatarFace value="👽" />
      <strong>AI Guesser</strong>
      <span className="ai-bubble">
        {won ? (
          "Got it!"
        ) : guess ? (
          guess.replace(/[.?!]+$/, "") + "?"
        ) : (
          <>
            Hmm
            <Dots />
          </>
        )}
      </span>
    </div>
  );
}
