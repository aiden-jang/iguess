import { AvatarFace } from "./AvatarFace";

export function DoodlePoster() {
  return (
    <figure className="doodle-poster">
      <div className="poster-paper">
        <svg
          className="poster-cat"
          viewBox="0 0 310 230"
          role="img"
          aria-label="An imperfect cat doodle with uneven ears and whiskers"
        >
          <path
            d="M74 105 68 42 117 75Q157 57 195 78L247 35 237 115Q258 173 212 193Q153 215 99 186Q58 170 74 105Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="m111 124 3 2m67-1 3-2m-43 28 16 0-8 8Zm-29-1-74-8m71 19-67 10m149-21 64-14m-60 28 67 7m-122-13q-9 18-20 8m20-8q12 17 22 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>a cat, allegedly</span>
      </div>
      <figcaption className="poster-conversation">
        <span>
          <AvatarFace value="👽" />
          The AI
        </span>
        <strong>“a stapler?”</strong>
        <small>The confidence is computer-generated.</small>
      </figcaption>
    </figure>
  );
}
