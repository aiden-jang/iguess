import type { Page } from "@playwright/test";
import { expect, joinInvite, test } from "./fixtures";

const canvas = (page: Page) => page.locator(".canvas-wrap canvas");

async function line(page: Page, y: number) {
  await page.bringToFront();
  const rect = (await canvas(page).boundingBox())!;
  await page.mouse.move(rect.x + rect.width * 0.2, rect.y + rect.height * y);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width * 0.8, rect.y + rect.height * y, {
    steps: 3,
  });
  await page.mouse.up();
}

const bands = (page: Page) =>
  canvas(page).evaluate((el: HTMLCanvasElement) => {
    const ctx = el.getContext("2d")!;
    return [0.25, 0.5, 0.75].map((at) => {
      const pixels = ctx.getImageData(
        el.width / 2,
        el.height * at - 5,
        1,
        11,
      ).data;
      return pixels.some((v, i) => i % 4 === 3 && v > 0);
    });
  });

test("a reconnected artist can redo without replacing a friend's newer ink", async ({
  page,
  browser,
}) => {
  const room = "sync-" + Date.now().toString(36);
  const guest = await browser.newPage({
    viewport: { width: 390, height: 800 },
  });
  let drop!: () => void;
  let hold = false;
  let resume: (() => void) | undefined;
  await page.routeWebSocket("**/rooms/**/ws?**", (socket) => {
    const server = socket.connectToServer();
    drop = () => {
      server.close();
      socket.close();
    };
    const queued: (string | Buffer)[] = [];
    server.onMessage((data) => {
      if (!hold) return socket.send(data);
      queued.push(data);
      if (JSON.parse(String(data)).type === "canvas_sync")
        resume = () => {
          hold = false;
          for (const data of queued) socket.send(data);
        };
    });
  });
  try {
    await joinInvite(page, room, "First", "classic");
    await joinInvite(guest, room, "Second", "classic");
    const redo = page.getByRole("button", { name: "Redo", exact: true });
    await line(page, 0.25);
    await expect.poll(() => bands(guest)).toEqual([true, false, false]);
    await line(guest, 0.5);
    await expect.poll(() => bands(page)).toEqual([true, true, false]);
    await page.bringToFront();
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect(redo).toBeEnabled();
    await expect.poll(() => bands(guest)).toEqual([false, true, false]);
    await expect(
      guest.getByRole("button", { name: "Redo", exact: true }),
    ).toBeDisabled();
    hold = true;
    drop();
    await expect.poll(() => !!resume).toBe(true);
    await expect(page.locator(".room-connection")).toHaveAttribute(
      "data-connected",
      "false",
    );
    await line(guest, 0.75);
    await expect.poll(() => bands(guest)).toEqual([false, true, true]);
    resume!();
    await page.bringToFront();
    await expect.poll(() => bands(page)).toEqual([false, true, true]);
    await redo.click();
    for (const target of [page, guest])
      await expect.poll(() => bands(target)).toEqual([true, true, true]);
    await expect(redo).toBeDisabled();
    await page.getByRole("button", { name: "Clear", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect.poll(() => bands(page)).toEqual([true, true, true]);
    await page.getByRole("button", { name: "Clear", exact: true }).click();
    await page
      .getByRole("button", { name: "Clear drawing", exact: true })
      .click();
    await expect.poll(() => bands(guest)).toEqual([false, false, false]);
    await expect(redo).toBeDisabled();
  } finally {
    await guest.close();
  }
});
