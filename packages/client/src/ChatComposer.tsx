import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { chatPlaceholder } from "./labels";
import type { useAcknowledgedDraft } from "./useAcknowledgedDraft";
import type { ChatLine } from "./roomMessages";

interface Props extends ReturnType<typeof useAcknowledgedDraft> {
  drawingNow: boolean;
  online: boolean;
  connected: boolean;
  canGuess: boolean;
  onSend: (text: string, id: string) => boolean;
  onSendFailed: () => void;
  close?: ChatLine;
}

export function ChatComposer({
  text,
  setText,
  send,
  canGuess,
  drawingNow,
  online,
  connected,
  onSend,
  onSendFailed,
  close,
}: Props) {
  const composing = useRef(false);
  const [dismissed, setDismissed] = useState<ChatLine>();
  const near = canGuess && close && close !== dismissed && connected;
  useEffect(() => {
    if (!close) return;
    const timer = setTimeout(() => setDismissed(close), 3800);
    return () => clearTimeout(timer);
  }, [close]);
  return (
    <form
      className="chat-compose"
      onSubmit={(e) => {
        e.preventDefault();
        if (composing.current) return;
        const t = text.trim();
        if (!t) return;
        if (!connected || !send(t, onSend)) onSendFailed();
        else setDismissed(close);
      }}
    >
      <input
        aria-describedby="chat-instruction"
        aria-label={canGuess ? "Your guess" : "Chat message"}
        name={canGuess ? "guess" : "message"}
        maxLength={500}
        autoComplete="off"
        spellCheck={!canGuess}
        autoCorrect={canGuess ? "off" : "on"}
        autoCapitalize={canGuess ? "none" : "sentences"}
        enterKeyHint="send"
        placeholder={
          !online
            ? "Offline. Your draft stays here."
            : !connected
              ? "Reconnecting. Your draft stays here."
              : chatPlaceholder(drawingNow, canGuess)
        }
        disabled={drawingNow}
        value={drawingNow ? "" : text}
        onChange={(e) => setText(e.target.value)}
        onCompositionStart={() => (composing.current = true)}
        onCompositionEnd={() => (composing.current = false)}
        onKeyDown={(e) => {
          // Safari can end composition before its confirming Enter arrives.
          if (
            e.key === "Enter" &&
            (composing.current ||
              e.nativeEvent.isComposing ||
              e.keyCode === 229)
          )
            e.preventDefault();
        }}
      />
      {near && (
        <strong className="guess-close" role="status" key={close.sequence}>
          So close!
        </strong>
      )}
      <button
        onPointerDown={(e) => e.preventDefault()}
        type="submit"
        aria-label="Send"
        title="Send"
        disabled={drawingNow || !connected || !text.trim()}
      >
        <span>
          <Icon name="send" />
        </span>
      </button>
    </form>
  );
}
