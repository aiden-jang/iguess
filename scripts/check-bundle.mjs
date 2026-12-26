import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { ROOT } from "./paths.mjs";

const dist = join(ROOT, "packages/client/dist");
const assets = join(dist, "assets");
const html = readFileSync(join(dist, "index.html"), "utf8");
const files = readdirSync(assets, { recursive: true });
const entry = new Set(
  [...html.matchAll(/(?:src|href)=["']\/assets\/([^"'?#]+)/g)].map((m) => m[1]),
);

// Include Vite's module preloads and count each compressed response once.
for (const [extension, initialLimit, totalLimit] of [
  [".js", 90, 145],
  [".css", 10, 36],
]) {
  let initial = 0;
  let total = 0;
  for (const file of files) {
    if (!file.endsWith(extension)) continue;
    const bytes = gzipSync(readFileSync(join(assets, file))).length;
    total += bytes;
    if (entry.delete(file.replaceAll("\\", "/"))) initial += bytes;
  }
  if (!initial)
    throw new Error(`No entry ${extension} found in the production build`);
  for (const [label, bytes, limit] of [
    ["entry", initial, initialLimit],
    ["total", total, totalLimit],
  ]) {
    const size = (bytes / 1024).toFixed(2);
    console.log(`${label} ${extension}: ${size} / ${limit} KiB gzip`);
    if (bytes > limit * 1024) process.exitCode = 1;
  }
}
for (const file of entry) {
  if (/\.(js|css)$/.test(file)) throw new Error(`Missing entry asset: ${file}`);
}
