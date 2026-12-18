// Shared browser/Worker contract. Dynamic path segments never enter an event.
export const APP = "iguess";
export const HOST = "iguess.aidenjang.com";
const PAGES = ["game", "invite", "landing", "other"] as const;
export type Page = (typeof PAGES)[number];
export type AnalyticsEvent = { name: "page_view"; page: Page };

export function pageForPath(pathname: string): Page {
  const path = pathname.split(/[?#]/)[0] ?? "";
  if (path === "/") return "landing";
  return path.startsWith("/r/") ? "invite" : "other";
}

export function isAnalyticsEvent(value: unknown): value is AnalyticsEvent {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const event = value as Record<string, unknown>;
  const keys = Object.keys(event);
  return (
    event.name === "page_view" &&
    keys.length === 2 &&
    keys.includes("page") &&
    typeof event.page === "string" &&
    (PAGES as readonly string[]).includes(event.page)
  );
}
