import { test, expect } from "./fixtures";
import { writeFile } from "node:fs/promises";
test("evidence export survives missing previews long captions and a larger gallery", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:33100/");
  const result = await page.evaluate(async () => {
    const modulePath = "/src/evidenceCard.ts";
    const { renderEvidencePng } = await import(modulePath);
    const source = document.createElement("canvas");
    source.width = 200;
    source.height = 100;
    const ctx = source.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 200, 100);
    ctx.fillStyle = "#202522";
    ctx.font = "20px sans-serif";
    ctx.fillText("QA layout probe", 15, 60);
    const png = source.toDataURL();
    const blob: Blob = await renderEvidencePng(
      Array.from({ length: 10 }, (_, i) => ({
        word: "extraordinary illustration",
        artist: "A very considered opinion",
        png: i === 2 ? "data:image/png;base64,broken" : png,
        guess:
          "a much longer interpretation than anyone requested from this machine",
        right: false,
      })),
      "A local export layout probe with deliberately long captions",
    );
    const bitmap = await createImageBitmap(blob);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = "";
    bytes.forEach((byte) => {
      binary += String.fromCharCode(byte);
    });
    return {
      width: bitmap.width,
      height: bitmap.height,
      type: blob.type,
      size: blob.size,
      base64: btoa(binary),
    };
  });
  expect(result.type).toBe("image/png");
  expect(result.width).toBe(2376);
  expect(result.height).toBe(1996);
  expect(result.size).toBeGreaterThan(10000);
  if (process.env.CAPTURE_UI === "1")
    await writeFile(
      test.info().outputPath("export-probe.png"),
      Buffer.from(result.base64, "base64"),
    );
});

test("a vertical Relay print keeps each pass, including a skipped drawing and its restart", async ({
  page,
}) => {
  await page.goto("http://127.0.0.1:33100/");
  const strip = await page.evaluate(async () => {
    const path = "/src/relayPrint.ts";
    const { renderChain } = await import(path);
    const drawing = (color: string) => ({
      kind: "drawing",
      ops: [{ kind: "fill", strokeId: "d", color, point: { x: 0, y: 0 } }],
    });
    const blob: Blob = await renderChain(
      {
        word: "The longest possible relay title".repeat(2),
        entries: [
          drawing("#EA6943"),
          { kind: "guess", text: "A sunset" },
          { kind: "skipped" },
          { kind: "skipped" },
          { ...drawing("#177360"), restart: "A change of plan" },
          { kind: "guess", text: "Very long guess ".repeat(5) },
        ],
      },
      (i: number) => ({
        name: i === 0 ? "A very long artist name" : "Player " + (i + 1),
      }),
    );
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(bitmap, 0, 0);
    const pixel = (y: number) => [...ctx.getImageData(670, y, 1, 1).data];
    const result = {
      type: blob.type,
      width: bitmap.width,
      height: bitmap.height,
      first: pixel(540),
      last: pixel(bitmap.height - 710),
    };
    canvas.style.width = "480px";
    canvas.style.height = "auto";
    canvas.id = "print-example";
    document.body.replaceChildren(canvas);
    return result;
  });
  expect(strip.type).toBe("image/png");
  expect(strip.width).toBe(1080);
  expect(strip.height).toBeGreaterThan(strip.width);
  expect(strip.first).toEqual([234, 105, 67, 255]);
  expect(strip.last).toEqual([23, 115, 96, 255]);
  if (process.env.CAPTURE_UI_OUTPUT)
    await page.locator("#print-example").screenshot({
      path:
        process.env.CAPTURE_UI_OUTPUT +
        "/strip-" +
        test.info().project.name +
        ".png",
    });
});
