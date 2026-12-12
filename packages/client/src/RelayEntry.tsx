import { useRef, type ReactNode } from "react";
import {
  normalizeRelayGuess,
  normalizeRelayWord,
  RELAY_GUESS_LIMIT,
  RELAY_WORD_LIMIT,
} from "@iguess/shared/relay";
import { Icon } from "./Icon";
import { useChatDraft } from "./useChatDraft";

const marks = [
  "M29 27q8 -5 9 3T24 38Q9 34 17 18T44 14Q61 25 47 43T10 43",
  "M6 36L18 9L24 48L37 9L42 43L56 21",
  "M9 18Q13 7 25 13Q35 0 41 15Q62 11 52 30Q63 49 42 44Q32 62 23 44Q4 53 12 33Q-1 22 9 18Z",
];

export function RelayChoices({
  words,
  canSend,
  onChoose,
}: {
  words: string[];
  canSend: boolean;
  onChoose: (word: string) => void;
}) {
  return (
    <div className="relay-choices">
      {words.map((word, index) => (
        <button
          type="button"
          key={word}
          disabled={!canSend}
          onClick={() => onChoose(word)}
        >
          <span className="relay-motif">
            <svg
              viewBox="0 0 64 58"
              stroke="currentColor"
              fill="none"
              strokeWidth="4.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d={marks[index]} />
            </svg>
          </span>
          <b>{word}</b>
          <Icon name="right" />
        </button>
      ))}
    </div>
  );
}

export function RelayEntry({
  draftKey,
  name,
  progress,
  pending,
  canSend,
  onSend,
}: {
  draftKey: string;
  name: "word" | "guess";
  progress?: ReactNode;
  pending: boolean;
  canSend: boolean;
  onSend: (value: string) => void;
}) {
  const [draft, setDraft] = useChatDraft(draftKey, "relay");
  const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const word = name === "word";
  const limit = word ? RELAY_WORD_LIMIT : RELAY_GUESS_LIMIT;
  const value = word ? normalizeRelayWord(draft) : normalizeRelayGuess(draft);
  const invalid = Boolean(draft && !value);
  const id = `relay-${name}`;
  const button = word
    ? pending
      ? "Saving…"
      : "Use word"
    : pending
      ? "Passing…"
      : "Pass guess";
  return (
    <form
      className="relay-entry"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend && !composing.current && value) onSend(value);
      }}
    >
      <div className="bar">
        <label htmlFor={id}>{word ? "Or write your own" : "Your guess"}</label>
        {word ? (
          <span>
            {draft.length} / {limit}
          </span>
        ) : (
          progress
        )}
      </div>
      <div className="relay-compose">
        <input
          ref={input}
          id={id}
          name={name}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          autoComplete="off"
          enterKeyHint="send"
          maxLength={limit}
          placeholder={word ? "Word or phrase…" : "What do you see?"}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={() => {
            composing.current = false;
          }}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              (composing.current ||
                event.nativeEvent.isComposing ||
                event.keyCode === 229)
            )
              event.preventDefault();
          }}
        />
        <button
          type="submit"
          className="btn blue"
          disabled={!canSend || !value}
          onMouseDown={(event) => {
            // Safari blurs on mousedown, moving the button before the click.
            if (
              event.button === 0 &&
              document.documentElement.dataset.keyboard === "true" &&
              document.activeElement === input.current
            )
              event.preventDefault();
          }}
        >
          {button}
          <Icon name="right" />
        </button>
      </div>
      {invalid && (
        <p id={`${id}-error`} className="relay-entry-error" role="status">
          Enter visible text on one line.
        </p>
      )}
    </form>
  );
}
