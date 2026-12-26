import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./Icon";
import { inviteLabel, type InviteResult } from "./labels";

interface RoomQrProps {
  room: string;
  modeLabel: string;
  inviteUrl: string;
  inviteResult: InviteResult;
  onInvite: () => void;
}

function InvitationImage({ url }: { url: string }) {
  const [source, setSource] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    import("./inviteQr")
      .then(({ roomQrUrl }) => {
        if (current) setSource(roomQrUrl(url));
      })
      .catch(() => {
        if (current) setSource("");
      });
    return () => {
      current = false;
    };
  }, [url]);

  return source ? (
    <img src={source} alt="Room QR code" onError={() => setSource("")} />
  ) : (
    <span role="status">
      {source === null
        ? "Preparing QR code…"
        : "QR unavailable. Use the room code or link."}
    </span>
  );
}

export function RoomQr({
  room,
  modeLabel,
  inviteUrl,
  inviteResult,
  onInvite,
}: RoomQrProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const title = useId();
  const native = typeof navigator.share === "function";
  return (
    <>
      <button
        type="button"
        className="room-qr"
        ref={trigger}
        aria-label="Show room QR code"
        title="Show room QR code"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        <svg
          viewBox="0 0 21 21"
          width="22"
          height="22"
          aria-hidden="true"
          fill="currentColor"
          fillRule="evenodd"
        >
          <path d="M1 1h8v8H1Zm2 2v4h4V3Zm1 1h2v2H4ZM12 1h8v8h-8Zm2 2v4h4V3Zm1 1h2v2h-2ZM1 12h8v8H1Zm2 2v4h4v-4Zm1 1h2v2H4Zm7-4h4v4h-4Zm6 0h3v2h-3Zm0 4h3v5h-2v-3h-1Zm-6 2h2v3h-2Zm4 1h2v2h-2Z" />
        </svg>
      </button>
      <dialog
        className="qr-dialog"
        ref={dialog}
        aria-labelledby={title}
        onClose={() => {
          setOpen(false);
          trigger.current?.focus({ preventScroll: true });
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="qr-heading">
          <h2 id={title}>Scan to join</h2>
          <button
            type="button"
            aria-label="Close invitation"
            onClick={() => dialog.current?.close()}
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="qr-body">
          <div className="qr-frame">
            {open && <InvitationImage key={inviteUrl} url={inviteUrl} />}
          </div>
          <div className="qr-details">
            <span>{modeLabel} · Room code</span>
            <strong translate="no">{room}</strong>
            <button
              type="button"
              className="lift"
              disabled={inviteResult === "sharing"}
              onClick={onInvite}
            >
              <Icon name={native ? "send" : "copy"} />
              <span aria-live="polite">
                {inviteResult && inviteResult !== "failed"
                  ? inviteLabel(inviteResult)
                  : native
                    ? "Share room link"
                    : "Copy room link"}
              </span>
            </button>
            {inviteResult === "failed" && (
              <label>
                <span role="alert">Select and copy the link</span>
                <input
                  readOnly
                  value={inviteUrl}
                  onFocus={(event) => event.currentTarget.select()}
                  onClick={(event) => event.currentTarget.select()}
                />
              </label>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
