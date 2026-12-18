// Social previews need a PNG. Regenerate it with pnpm --filter @iguess/client run gen:og.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { compressPng } from "./compress-png.mjs";
import { Resvg } from "@resvg/resvg-js";

const pub = resolve(import.meta.dirname, "..", "public");
const svg = readFileSync(resolve(pub, "og.svg"), "utf8");
const image = new Resvg(svg, { font: { loadSystemFonts: false } }).render();

if (image.width !== 1200 || image.height !== 630) {
  throw new Error("The share image must match its 1200 × 630 metadata.");
}

const png = compressPng(image.asPng());
writeFileSync(resolve(pub, "og.png"), png);
console.log(`wrote og.png (${png.length.toLocaleString()} bytes)`);
