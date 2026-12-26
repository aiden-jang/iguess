import { ReactionSticker } from "./ReactionSticker";
import { AvatarFace } from "./AvatarFace";
import { useRoomViewport } from "./useRoomViewport";
import { ClubFace } from "./ClubFace";
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import { ConnectionNotice, RoomNotice } from "./RoomNotice";
import { useAcknowledgedDraft } from "./useAcknowledgedDraft";
import { REACTION_OPTIONS, type PlayerInfo } from "@iguess/shared";
import { AiComment, type AiTake } from "./AiComment";
import type { ChatLine } from "./roomMessages";
import { isAI } from "./roomView";
import { useChatScroll } from "./useChatScroll";
import { chatPlaceholder } from "./labels";
import { styles } from "./styles";
import "./chat.css";

interface ChatPanelProps {
  players: PlayerInfo[];
  aiTake: AiTake | null;
  ended?: boolean;
  lobbyRoster?: ReactNode;
  guessed?: boolean;
  notice?: string | null;
  onDismissNotice?: () => void;
  reconnecting?: boolean;
  room: string;
  connected: boolean;
  online: boolean;
  log: ChatLine[];
  drawingNow: boolean;
  inGame: boolean;
  canGuess: boolean;
  guessTurn: string;
  onReact: (emoji: string) => void;
  /** Returns whether it actually went out. */
  onSend: (text: string, id: string) => boolean;
  chatAck?: string;
  onSendFailed: () => void;
}

const Message = memo(function Message({ line }: { line: ChatLine }) {
  if (line.kind === "system")
    return <div className="system-line">{line.text}</div>;

  const ai = isAI(line.from?.id);
  return (
    <div className="chat-line" data-ai={ai}>
      <AvatarFace value={ai ? "👽" : (line.from?.avatar ?? "🐶")} />
      <div className="chat-body">
        <strong className="chat-author">
          {ai && <span className="sr-only">AI player </span>}
          {line.from?.name}
        </strong>
        <span>{line.text}</span>
      </div>
    </div>
  );
});

export function ChatPanel({
  players,
  aiTake,
  ended = false,
  lobbyRoster,
  guessed = false,
  notice,
  onDismissNotice,
  reconnecting,
  room,
  connected,
  online,
  log,
  drawingNow,
  inGame,
  canGuess,
  guessTurn,
  onReact,
  onSend,
  chatAck,
  onSendFailed,
}: ChatPanelProps) {
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!ended) setExpanded(false);
  }, [ended]);
  useRoomViewport();
  const interrupted = !online || reconnecting;
  const chat = useAcknowledgedDraft(room, "chat", chatAck);
  const guess = useAcknowledgedDraft(room, "guess", chatAck, guessTurn);
  const { text, setText, send } = canGuess ? guess : chat;
  const confirmation = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (guessed && inGame) confirmation.current?.focus({ preventScroll: true });
  }, [guessed, inGame]);
  const composing = useRef(false);
  const { chatLogRef, hasNewChat, scrollChatToBottom, onChatScroll } =
    useChatScroll(log.at(-1));

  const content = (
    <div className="chat-content">
      {!interrupted && (
        <RoomNotice message={notice} onDismiss={onDismissNotice} />
      )}
      {lobbyRoster}
      <div className="chat-heading">
        <h2>{canGuess ? "Chat & guesses" : "Room chat"}</h2>
        {inGame && (
          <div className="chat-faces" aria-hidden>
            {players.slice(0, 4).map(({ id, avatar }) => (
              <AvatarFace key={id} value={isAI(id) ? "👽" : (avatar ?? "🐶")} />
            ))}
          </div>
        )}
      </div>
      <span className="sr-only" id="chat-instruction">
        {drawingNow
          ? "The drawer cannot send chat during their turn."
          : canGuess
            ? "Type and press Enter to guess. Correct guesses score automatically."
            : "Type and press Enter to send a public chat message."}
      </span>
      {interrupted && (
        <ConnectionNotice
          offline={!online}
          hasDraft={!!text.trim() && !drawingNow && !(guessed && inGame)}
        />
      )}
      {guessed && inGame ? (
        <div
          ref={confirmation}
          className="guess-complete"
          role="status"
          tabIndex={-1}
        >
          <ClubFace mood="happy" />
          <div>
            <strong>Correct. Nicely observed.</strong>
            <p>
              You’re done for this turn. React or watch while the room catches
              up.
            </p>
          </div>
        </div>
      ) : (
        <form
          className="chat-compose"
          onSubmit={(e) => {
            e.preventDefault();
            if (composing.current) return;
            const t = text.trim();
            if (!t) return;
            if (!connected || !send(t, onSend)) onSendFailed();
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
          <button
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
      )}
      <div style={styles.chatWrap}>
        <div
          ref={chatLogRef}
          onScroll={onChatScroll}
          role="log"
          tabIndex={0}
          aria-live="polite"
          aria-label="game chat and guesses"
        >
          {log.map((line, i) => (
            <Message key={line.sequence ?? i} line={line} />
          ))}
          {log.length === 0 && (
            <div className="system-line">
              Quiet room. Suspiciously civilized.
            </div>
          )}
        </div>
        {hasNewChat && (
          <button
            type="button"
            className="lift"
            style={styles.newMsgBtn}
            onPointerDown={(event) => event.preventDefault()}
            onClick={(event) => {
              if (event.detail === 0)
                chatLogRef.current?.focus({ preventScroll: true });
              scrollChatToBottom();
            }}
          >
            ↓ new messages
          </button>
        )}
      </div>
      {aiTake && <AiComment {...aiTake} />}
      <div className="reaction-bar">
        {REACTION_OPTIONS.map(({ emoji, name, caption }) => (
          <button
            key={emoji}
            type="button"
            className="lift"
            onClick={() => onReact(emoji)}
            disabled={drawingNow || !connected}
            aria-label={`React with ${name}`}
            title={`${emoji} ${caption}`}
          >
            <ReactionSticker emoji={emoji} />
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <aside
      aria-label="Chat and guesses"
      className="chat-panel"
      data-drawing={drawingNow}
      data-notice={!!notice || interrupted}
      data-interrupted={interrupted}
    >
      {ended ? (
        <details
          className="chat-disclosure"
          open={expanded}
          onToggle={(event) => {
            setExpanded(event.currentTarget.open);
            if (event.currentTarget.open)
              requestAnimationFrame(scrollChatToBottom);
          }}
        >
          <summary>
            <span>Room chat · {log.length} messages</span>
            <span
              className="chat-summary-note"
              role={notice || interrupted ? "status" : undefined}
            >
              {!expanded &&
                (!online ? "Offline" : reconnecting ? "Reconnecting…" : notice)}
            </span>
            <Icon name="chevron" />
          </summary>
          {content}
        </details>
      ) : (
        content
      )}
    </aside>
  );
}
