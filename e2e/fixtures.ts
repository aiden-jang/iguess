import { test as base, expect, type Page } from "@playwright/test";

let nextClient = 1;

// Local Workers accept this header; Cloudflare replaces it in production. Each test represents
// a different client so the per-IP connection limit doesn't throttle the entire browser suite.
export const test = base.extend<{ localClient: void }>({
  localClient: [
    async ({ context, baseURL }, use, testInfo) => {
      if (baseURL !== "http://127.0.0.1:33300")
        throw new Error("Browser fixtures require the local stack");
      await context.setExtraHTTPHeaders({
        "CF-Connecting-IP": `192.0.${testInfo.workerIndex % 255}.${(nextClient++ % 254) + 1}`,
      });
      await use();
    },
    { auto: true },
  ],
});

export { expect };

export async function joinByCode(
  page: Page,
  room: string,
  name: string,
  mode: string,
) {
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Your name", exact: true })
    .fill(name);
  await page
    .getByRole("button", {
      name: /^(Classic|Drawing Relay|Team Battle)$/.test(mode)
        ? /Choose group game/
        : /Choose AI game/,
    })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: new RegExp(mode, "i") })
    .click();
  await page
    .getByRole("button", { name: "Join with code", exact: true })
    .click();
  await page.getByRole("textbox", { name: /^Room code/ }).fill(room);
  await page.getByRole("button", { name: "Join the room" }).click();
  await expect(page.getByText("Connected", { exact: true })).toBeVisible();
}

export async function joinInvite(
  page: Page,
  room: string,
  name: string,
  mode: string,
) {
  await page.goto(`/r/${room}?mode=${mode}`);
  await page
    .getByRole("textbox", { name: "Your name", exact: true })
    .fill(name);
  await page
    .getByRole("button", { name: "Join the room", exact: true })
    .click();
  await expect(page.locator(".room-connection")).toHaveAttribute(
    "data-connected",
    "true",
  );
}

export async function sketch(page: Page) {
  const canvas = page.getByRole("img", { name: /Drawing canvas/ });
  await canvas.scrollIntoViewIfNeeded();
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.35);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6, {
    steps: 4,
  });
  await page.mouse.up();
}

export async function setKeyboardHeight(page: Page, height: number | null) {
  await page.evaluate((height) => {
    if (height !== null)
      Object.defineProperty(visualViewport!, "height", {
        configurable: true,
        get: () => height,
      });
    else Reflect.deleteProperty(visualViewport!, "height");
    visualViewport!.dispatchEvent(new Event("resize"));
  }, height);
}
