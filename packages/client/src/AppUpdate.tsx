import { useEffect, useState } from "react";
import "./app-update.css";

function Sparkle() {
  return (
    <svg
      viewBox="0 0 64 68"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="5"
    >
      <path d="M27 4Q31 30 59 32 34 39 33 63 27 38 4 37 28 30 27 4Z" />
    </svg>
  );
}

export function AppUpdate({ safe = true }: { safe?: boolean }) {
  const [available, setAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    const current = document.querySelector<HTMLScriptElement>(
      'script[type="module"][src]',
    )?.src;
    if (!current) return;
    const controller = new AbortController();
    let checking = false;
    let checkedAt = 0;
    const check = async () => {
      if (
        document.hidden ||
        !navigator.onLine ||
        checking ||
        Date.now() - checkedAt < 60_000
      )
        return;
      checkedAt = Date.now();
      checking = true;
      try {
        const response = await fetch("/", {
          cache: "no-store",
          signal: controller.signal,
          headers: { Accept: "text/html" },
        });
        if (
          !response.ok ||
          !response.headers.get("content-type")?.includes("text/html")
        )
          return;
        const next = new DOMParser()
          .parseFromString(await response.text(), "text/html")
          .querySelector('script[type="module"][src]')
          ?.getAttribute("src");
        if (
          next &&
          new URL(next, location.origin).origin === location.origin &&
          new URL(next, location.origin).href !== current &&
          !controller.signal.aborted
        )
          setAvailable(true);
      } catch {
        // Update discovery must never interrupt offline work or an active session.
      } finally {
        checking = false;
      }
    };
    window.addEventListener("focus", check);
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      controller.abort();
      window.removeEventListener("focus", check);
      window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  if (!safe || !available || dismissed) return null;
  return (
    <div className="app-update" aria-label="App update" role="status">
      <span className="update-sparkles" aria-hidden="true">
        <Sparkle />
        <Sparkle />
      </span>
      <div className="update-message">
        <strong>Update ready</strong>
        Save changes first.
      </div>
      <button type="button" onClick={() => setDismissed(true)}>
        Later
      </button>
      <button type="button" onClick={() => window.location.reload()}>
        Reload
      </button>
    </div>
  );
}
