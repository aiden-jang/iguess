import { useEffect, useRef } from "react";
import { reportAnalytics } from "../../../analytics/browser.ts";
import type { Page } from "../../../analytics/schema.ts";
export function usePageAnalytics(page: Page): void {
  const previous = useRef<Page | null>(null);
  useEffect(() => {
    if (previous.current === page) return;
    previous.current = page;
    reportAnalytics({ name: "page_view", page });
  }, [page]);
}
