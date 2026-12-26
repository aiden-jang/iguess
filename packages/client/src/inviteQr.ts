import { renderSVG } from "uqr";

export function roomQrUrl(inviteUrl: string) {
  const svg = renderSVG(inviteUrl, { border: 4, ecc: "M" });
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
