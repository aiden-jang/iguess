import { rasterize } from "./rasterize.ts";
import interFont from "./fonts/inter-latin.woff2";
import roomScript from "./fonts/iguess-room-script.woff2";
import { ogSvg } from "./ogSvg.ts";

export async function ogPng(room: string, mode: string): Promise<Uint8Array> {
  const fonts: unknown[] = [interFont, roomScript];
  if (!fonts.every((font) => font instanceof ArrayBuffer))
    throw new Error("The Worker font must be bundled as binary data");
  return rasterize(ogSvg(room, mode), {
    fitTo: { mode: "width", value: 1200 },
    font: {
      fontBuffers: fonts.map((font) => new Uint8Array(font)),
      defaultFontFamily: "Inter",
      loadSystemFonts: false,
    },
  });
}
