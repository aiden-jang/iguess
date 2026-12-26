import { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { canShareFile, downloadFile, shareOrDownload } from "./share";

export function SavePrint({
  source,
  prepare,
  label,
  disabled,
}: {
  source: object;
  prepare: () => Promise<File>;
  label: string;
  disabled?: boolean;
}) {
  const [file, setFile] = useState<File>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const active = useRef(0);
  useLayoutEffect(() => {
    setFile(undefined);
    setMessage("");
    setBusy(false);
    return () => {
      active.current++;
    };
  }, [source]);

  async function deliver(ready?: File) {
    if (busy) return;
    const id = ++active.current;
    const current = () => active.current === id;
    setBusy(true);
    setMessage("");
    try {
      if (!ready) {
        const next = await prepare();
        if (!current()) return;
        downloadFile(next);
        if (canShareFile(next)) setFile(next);
        setMessage("Download started.");
      } else {
        // Native sharing needs a fresh click with the image already prepared.
        const result = await shareOrDownload(
          ready,
          ready.name,
          { title: "iguess", text: "" },
          current,
        );
        if (current())
          setMessage(
            result === "shared"
              ? "Shared."
              : result === "cancelled"
                ? "Share cancelled."
                : "Download started.",
          );
      }
    } catch {
      if (current())
        setMessage("Couldn’t save or share the image. Please try again.");
    } finally {
      if (current()) setBusy(false);
    }
  }
  return (
    <>
      <button
        className="btn lift gallery-save"
        type="button"
        disabled={disabled || busy}
        onClick={() => deliver()}
      >
        <Icon name="save" />
        {busy ? "Working…" : label}
      </button>
      {file && (
        <button
          className="btn lift"
          type="button"
          disabled={disabled || busy}
          onClick={() => deliver(file)}
        >
          Share image
        </button>
      )}
      <small role="status" className="share-feedback">
        {message}
      </small>
    </>
  );
}
