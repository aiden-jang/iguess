import { expect, sketch, test } from "./fixtures";
import { capture } from "./visualProbe";

// Timing is diagnostic only. Keep assertions about playable state independent of machine speed.
for (const width of [1440, 390]) {
  test(`measure entry to first stroke at ${width}px`, async ({ page }) => {
    test.skip(!process.env.CAPTURE_UI_OUTPUT, "Local baseline capture");
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
    await page.goto("/");
    const name = page.getByRole("textbox", { name: "Your name", exact: true });
    await expect(name).toBeVisible();
    const entryMs = await page.evaluate(() => performance.now());
    await name.fill("Sketch");
    const enter = page.getByRole("button", { name: "Play with AI" });
    await enter.evaluate((button) =>
      button.addEventListener("click", () => performance.mark("enter")),
    );
    await enter.click();
    await expect(page.getByText("Connected", { exact: true })).toBeVisible();
    const joinMs = await page.evaluate(
      () => performance.measure("join", "enter").duration,
    );
    await page.getByRole("button", { name: /Start game/i }).click();
    const word = page.locator(".word-tiles button").first();
    await expect(word).toBeVisible();
    await capture(page, `choice-${width}`);
    await word.click();
    const canvas = page.getByRole("img", { name: /Drawing canvas/ });
    await expect(canvas).toBeVisible();
    await canvas.evaluate((board) =>
      board.addEventListener("pointerdown", () => performance.mark("pen")),
    );
    await sketch(page);
    await page.waitForFunction(() => {
      const board = document.querySelector("canvas")!;
      const ctx = board.getContext("2d")!;
      return ctx
        .getImageData(0, 0, board.width, board.height)
        .data.some((value, index) => index % 4 === 3 && value > 0);
    });
    const strokeCheckMs = await page.evaluate(
      () => performance.measure("stroke check", "pen").duration,
    );
    console.log({ width, entryMs, joinMs, strokeCheckMs });
    await capture(page, `drawing-${width}`);
  });
}
