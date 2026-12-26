import { expect, joinInvite, sketch, test } from "./fixtures";

const room = () =>
  `draw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

test("undo and redo stay scoped to the drawing surface and its tools", async ({
  page,
}) => {
  await joinInvite(page, room(), "Artist", "classic");
  const canvas = page.locator(".canvas-wrap canvas");
  const redo = page.getByRole("button", { name: "Redo", exact: true });
  const painted = () =>
    canvas.evaluate((el: HTMLCanvasElement) => {
      const pixels = el
        .getContext("2d")!
        .getImageData(0, 0, el.width, el.height).data;
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) return true;
      return false;
    });
  await expect(redo).toBeDisabled();
  await sketch(page);
  await expect.poll(painted).toBe(true);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(redo).toBeEnabled();
  await expect.poll(painted).toBe(false);
  const chat = page.getByRole("textbox", { name: "Chat message" });
  await chat.press("Control+y");
  await expect(redo).toBeEnabled();
  await redo.click();
  await expect.poll(painted).toBe(true);
  for (const shortcut of ["Control+Shift+z", "Meta+Shift+z", "Control+y"]) {
    await canvas.press(shortcut.startsWith("Meta") ? "Meta+z" : "Control+z");
    await expect(redo).toBeEnabled();
    await expect.poll(painted).toBe(false);
    await canvas.press(shortcut);
    await expect.poll(painted).toBe(true);
    await expect(redo).toBeDisabled();
  }
});

test("a narrow toolbar recalls previous inks and mirrors only when requested", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await joinInvite(page, room(), "Artist", "classic");
  const ink = page.locator(".ink-control summary");
  const pen = page.getByRole("button", { name: "Pen", exact: true });
  const undo = page.getByRole("button", { name: "Undo", exact: true });
  const slider = page.getByRole("slider", { name: "Brush size" });
  const penOnLeft = async () =>
    (await pen.boundingBox())!.x < (await undo.boundingBox())!.x;
  await expect(pen).toBeVisible();
  expect(await penOnLeft()).toBe(true);
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "32 px");
  await expect(page.locator(".brush-preview")).toBeVisible();
  await ink.click();
  await page.getByRole("button", { name: "Color Blue", exact: true }).click();
  await page
    .getByRole("button", { name: "Use Coral ink", exact: true })
    .click();
  await ink.click();
  await expect(
    page.getByRole("button", { name: "Recent Blue ink" }),
  ).toBeInViewport();
  const toggle = page.getByRole("checkbox", { name: "Left-handed layout" });
  await toggle.check();
  expect(await penOnLeft()).toBe(false);
  await page.getByRole("button", { name: "Recent Blue ink" }).click();
  await expect(ink).toHaveAccessibleName("Ink color: Blue");
  await ink.click();
  await expect(
    page.getByRole("button", { name: "Recent Blue ink" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Recent Coral ink" }),
  ).toBeVisible();
  await toggle.press("Escape");
  await expect(ink).toBeFocused();
  await page.reload();
  await page
    .getByRole("button", { name: "Join the room", exact: true })
    .click();
  await ink.click();
  await expect(toggle).toBeChecked();
  await toggle.uncheck();
  expect(await penOnLeft()).toBe(true);
});
