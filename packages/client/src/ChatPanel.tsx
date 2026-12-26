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
import { conversation } from "./guessFeedback";
import { ChatComposer } from "./ChatComposer";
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
  const draft = canGuess ? guess : chat;
  const feedback = conversation(log, guessTurn, aiTake?.finished);
  const { messages } = feedback;
  const confirmation = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (guessed && inGame) confirmation.current?.focus({ preventScroll: true });
  }, [guessed, inGame]);
  const {
    attachLog,
    chatLogRef,
    hasNewChat,
    scrollChatToBottom,
    onChatScroll,
  } = useChatScroll(messages.at(-1));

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
          hasDraft={!!draft.text.trim() && !drawingNow && !(guessed && inGame)}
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
            <p>Send a reaction while the others guess.</p>
          </div>
        </div>
      ) : (
        <ChatComposer
          {...draft}
          {...{ canGuess, drawingNow, online, connected, onSend, onSendFailed }}
          close={feedback.close}
        />
      )}
      <div style={styles.chatWrap}>
        <div
          ref={attachLog}
          onScroll={onChatScroll}
          role="log"
          tabIndex={0}
          aria-live="polite"
          aria-label="game chat and guesses"
        >
          {messages.map((line, i) => (
            <Message key={line.sequence ?? i} line={line} />
          ))}
          {messages.length === 0 && (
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
      {aiTake && (
        <AiComment
          key={guessTurn}
          {...aiTake}
          drawing={drawingNow}
          feedback={feedback}
        />
      )}
      <div className="reaction-bar">
        {REACTION_OPTIONS.map(({ emoji, name, caption }) => (
          <button
            key={emoji}
            type="button"
            className="lift"
            onPointerDown={(event) => event.preventDefault()}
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
            <span>Room chat · {messages.length} messages</span>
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
