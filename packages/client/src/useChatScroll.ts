import { useCallback, useLayoutEffect, useRef, useState } from "react";

// How close to the bottom still counts as "reading the latest", in pixels.
const NEAR_BOTTOM_PX = 48;

export function nearBottom(
  scrollHeight: number,
  scrollTop: number,
  clientHeight: number,
): boolean {
  return scrollHeight - scrollTop - clientHeight < NEAR_BOTTOM_PX;
}

/**
 * Only auto-scroll when they are already at the bottom. Someone reading back through the chat
 * should not get yanked to the end every time a message arrives, so they get a badge instead.
 */
export function useChatScroll(revision: unknown) {
  const chatLogRef = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const [hasNewChat, setHasNewChat] = useState(false);

  // The keyboard, orientation and in-game notices all resize the log.
  const attachLog = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    chatLogRef.current = el;
    const observer = new ResizeObserver(() => {
      if (following.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      chatLogRef.current = null;
    };
  }, []);

  const scrollChatToBottom = (): void => {
    const el = chatLogRef.current;
    if (el) el.scrollTop = el.scrollHeight;
    following.current = true;
    setHasNewChat(false);
  };

  const onChatScroll = (): void => {
    const el = chatLogRef.current;
    if (!el) return;
    const atEnd = nearBottom(el.scrollHeight, el.scrollTop, el.clientHeight);
    following.current = atEnd;
    if (atEnd) setHasNewChat(false);
  };

  // Follow before paint so pending scroll events cannot mistake new content for scrolling back.
  useLayoutEffect(() => {
    if (!following.current) {
      setHasNewChat(true);
      return;
    }
    const el = chatLogRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [revision]);

  return {
    attachLog,
    chatLogRef,
    hasNewChat,
    scrollChatToBottom,
    onChatScroll,
  };
}
