// Run pnpm --filter @iguess/client gen:icons after editing public/icon.svg.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { compressPng } from "./compress-png.mjs";
import { Resvg } from "@resvg/resvg-js";

const pub = resolve(import.meta.dirname, "..", "public");
const svg = readFileSync(resolve(pub, "icon.svg"), "utf8");

// Tabs need heavier strokes and fewer details at 16 and 32 pixels.
const favicon = svg.replace(
  "</svg>",
  `  <style>
    #eye { stroke-width: 32 }
    #question { stroke-width: 26 }
    #dot { stroke-width: 29 }
    #mouth { stroke-width: 24 }
    #cheeks { display: none }
  </style>
</svg>`,
);
writeFileSync(resolve(pub, "favicon.svg"), favicon);

// Platforms crop full-bleed icons. Keep both ears inside the circular safe area.
const fullBleed = svg.replace(/ rx="[^"]+"/, "");
const layer = '<g id="cat" transform="';
const maskable = fullBleed.replace(
  layer,
  layer + "translate(256 256) scale(.87) translate(-256 -256) ",
);
if (fullBleed === svg || maskable === fullBleed)
  throw new Error(
    "Check the icon background and cat layer before generating icons",
  );

for (const [name, size, source] of [
  ["favicon-32.png", 32, favicon],
  ["apple-touch-icon.png", 180, fullBleed],
  ["icon-192.png", 192, svg],
  ["icon-512.png", 512, svg],
  ["icon-maskable-512.png", 512, maskable],
]) {
  const png = compressPng(
    new Resvg(source, {
      font: { loadSystemFonts: false },
      fitTo: { mode: "width", value: size },
    })
      .render()
      .asPng(),
  );
  writeFileSync(resolve(pub, name), png);
  console.log(
    `wrote ${name} (${size}x${size}, ${png.length.toLocaleString()} bytes)`,
  );
}
