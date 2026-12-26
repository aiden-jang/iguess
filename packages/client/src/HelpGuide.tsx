import { modifierKey } from "./keyboardLabel";
import { MODES } from "./gameModes";

export function HelpGuide({ onClose }: { onClose: () => void }) {
  return (
    <>
      <p className="help-intro">
        Draw a word. Guess what everyone else drew. The AI has opinions.
      </p>
      <h3 className="help-heading">Pick your company</h3>
      <dl className="help-modes">
        {MODES.map(({ label, blurb, audience, duration }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {blurb}{" "}
              <small>
                {audience} · {duration}
              </small>
            </dd>
          </div>
        ))}
      </dl>
      <details className="resource-copy help-guide">
        <summary>Drawing, guessing and scoring</summary>
        <ol className="help-steps">
          <li>
            <strong>Pick something drawable.</strong>
            <span>
              When it’s your turn, choose a word. Harder words multiply the
              points. Artistic ambition is optional.
            </span>
          </li>
          <li>
            <strong>Draw. No spelling it out.</strong>
            <span>
              With the canvas focused, use B for pen, E for eraser and F for
              fill. {modifierKey()} Z undoes your last stroke. {modifierKey()}{" "}
              Shift Z or Ctrl Y restores it until you draw again. Clear asks
              first. Open more colors for recent inks and the left-handed
              layout. Expand the drawing area to hide distractions. Escape
              brings them back.
            </span>
          </li>
          <li>
            <strong>Guess in the chat box.</strong>
            <span>
              Correct guesses score points. Faster guesses earn more. The drawer
              can’t send hints in chat. Subtle, we know.
            </span>
          </li>
          <li>
            <strong>Keep the evidence.</strong>
            <span>
              At the end, save a drawing or choose up to eight for a collage.
              Pick them in print order. Use the replay slider or arrow keys to
              revisit a stroke. Save before the host starts a rematch.
            </span>
          </li>
        </ol>
        <h3>Playing with the machine</h3>
        <p>
          AI Guesser watches your drawing. AI Drawer reveals a curated doodle.
          Team Battle and You vs AI alternate drawing roles. In Team Battle, the
          first correct guess wins the turn for that side. Classic needs at
          least two humans. AI modes support solo play.
        </p>
        <p>
          During a live AI guessing round, type <kbd>?word</kbd> to bet on what
          the AI will guess. The room reports if vision is unavailable or using
          mock guesses.
        </p>
        <h3>Drawing Relay</h3>
        <p>
          In a room of 3–8 friends, pick one of three suggested words or write
          your own short phrase, then draw it. Pass drawings and guesses around
          the room until each chain comes back. Reveal one pass at a time to
          keep the ending a surprise. Once the chain is open, replay any drawing
          or save the whole chain as an image.
        </p>
        <h3>Room etiquette</h3>
        <p>
          The host sets the rules and starts the game. Ready is a signal. The
          host can start before everyone marks themselves ready. Refresh and
          rejoin to recover a dropped connection. Rooms are temporary, so save
          drawings you want to keep.
        </p>
        <p>
          Questions? <a href="mailto:me@aidenjang.com">me@aidenjang.com</a>
        </p>
      </details>
      <button type="button" className="help-done" onClick={onClose}>
        Got it. Let’s play.
      </button>
    </>
  );
}
