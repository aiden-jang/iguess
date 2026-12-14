import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

const roomFor = () =>
  `recovery-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

async function join(page: Page, room: string) {
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Your name", exact: true })
    .fill("Returning player");
  await page
    .getByText("Room code & more ways to play", { exact: true })
    .click();
  await page.getByRole("textbox", { name: /^Room code/ }).fill(room);
  await page.getByRole("button", { name: /AI Guesser/i }).click();
  await page.getByRole("button", { name: /Enter room|Join the room/i }).click();
  await expect(page.getByText("Connected", { exact: true })).toBeVisible();
}

test("a dropped socket preserves the draft and restores usable controls", async ({
  page,
}) => {
  let dropConnection: (() => void) | undefined;
  let interrupted = false;
  await page.routeWebSocket("**/rooms/**/ws?**", (socket) => {
    if (interrupted) {
      socket.close();
      return;
    }
    const server = socket.connectToServer();
    dropConnection = () => {
      server.close();
      socket.close();
    };
  });
  await join(page, roomFor());
  const input = page.getByRole("textbox", { name: "Chat message" });
  await input.fill("Still here. Allegedly.");
  await expect(input).toBeFocused();
  interrupted = true;
  dropConnection!();
  await expect(page.getByRole("alert")).toContainText(/reconnecting/i);
  await expect(page.getByRole("alert")).toContainText("Draft kept in this tab");
  await expect(
    page.getByRole("button", { name: "Send", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Start game", exact: true }),
  ).toBeDisabled();
  await expect(input).toHaveValue("Still here. Allegedly.");
  interrupted = false;
  await expect(page.getByText("Connected", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Send", exact: true }),
  ).toBeEnabled();
  await expect(input).toBeFocused();
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(input).toHaveValue("");
  await expect(page.getByRole("log")).toContainText("Still here. Allegedly.");
});

test("refreshing and rejoining retains the drawer identity and current word", async ({
  page,
}) => {
  const room = roomFor();
  await join(page, room);
  const credential = await page.evaluate(
    (code) => sessionStorage.getItem(`iguess_reconnect_${code}`),
    room,
  );
  expect(credential).toMatch(/^[a-f0-9]{64}$/);
  await page.getByRole("button", { name: "Start game", exact: true }).click();
  await page.locator(".word-tiles button").first().click();
  await expect(page.locator(".play-banner")).toHaveAttribute(
    "data-phase",
    "playing",
  );
  const title = page.getByRole("heading", { name: /^Your word is / });
  await expect(title).not.toHaveText("Your word is …");
  const word = await title.innerText();
  await page.reload();
  await page.getByRole("button", { name: /Enter room|Join the room/i }).click();
  await expect(page.getByText("Connected", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(
      (code) => sessionStorage.getItem(`iguess_reconnect_${code}`),
      room,
    ),
  ).toBe(credential);
  await expect(title).toHaveText(word);
  await expect(page.getByTitle("undo the last stroke")).toBeEnabled();
});

test("mobile rotation keeps the canvas and chat reachable without horizontal overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await join(page, roomFor());
  for (const size of [
    { width: 844, height: 390 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size);
    await expect(page.locator("canvas")).toBeVisible();
    const chat = page.getByRole("textbox", { name: "Chat message" });
    await chat.scrollIntoViewIfNeeded();
    await chat.fill("Rotation check");
    await expect(chat).toHaveValue("Rotation check");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("a first visit supports keyboard joining and saving a drawing", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Your name", exact: true })
    .fill("Keyboard player");
  await page
    .getByText("Room code & more ways to play", { exact: true })
    .click();
  await page.getByRole("textbox", { name: /^Room code/ }).fill(roomFor());
  await page
    .getByRole("textbox", { name: "Your name", exact: true })
    .press("Enter");
  await expect(page.getByText("Connected", { exact: true })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByTitle("save the masterpiece").click();
  const drawing = await download;
  expect(drawing.suggestedFilename()).toMatch(/\.png$/);
  expect(await drawing.failure()).toBeNull();
});

test("a rejected clipboard operation reports a useful recovery", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async () => {
          throw new Error("Clipboard blocked");
        },
      },
      configurable: true,
    });
    document.execCommand = () => false;
  });
  await join(page, roomFor());
  await page
    .getByRole("button", { name: "Invite friends", exact: true })
    .click();
  const link = page.getByRole("textbox", {
    name: "Copy the room link",
    exact: true,
  });
  await expect(link).toHaveValue(page.url());
  await link.click();
  expect(
    await link.evaluate((element: HTMLTextAreaElement) =>
      element.value.slice(element.selectionStart, element.selectionEnd),
    ),
  ).toEqual(page.url());
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          sessionStorage.setItem("copied-invite", text);
        },
      },
    });
  });
  const retry = page.getByRole("button", { name: "Try again", exact: true });
  await expect(retry).toBeEnabled();
  await retry.click();
  await expect(link).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Link copied ✓", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => sessionStorage.getItem("copied-invite")),
  ).toBe(page.url());
});

test("light and dark mobile join screens stay within the viewport with reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Draw badly/ }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Let’s play", exact: true }).click();
    await expect(
      page.getByRole("textbox", { name: "Your name", exact: true }),
    ).toBeInViewport();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});

test("a pending relay invite identifies the full room and offers keyboard return", async ({
  page,
}) => {
  const room = roomFor();
  let rejectFull: (() => Promise<void>) | undefined;
  await page.routeWebSocket("**/rooms/**/ws?**", (socket) => {
    rejectFull = () => socket.close({ code: 4009, reason: "Room full" });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/r/${room}?mode=relay`);
  await expect(
    page.getByRole("heading", { name: room, exact: true }),
  ).toBeVisible();
  await expect(page.locator(".join-invitation")).toContainText("Drawing Relay");
  await page.getByLabel("Your name", { exact: true }).fill("Mia");
  await page
    .getByRole("button", { name: "Join the room", exact: true })
    .click();
  await expect.poll(() => !!rejectFull).toBe(true);
  await expect(page.getByRole("status")).toContainText(`#${room}`);
  await rejectFull!();
  const alert = page.getByRole("alert");
  await expect(alert).toContainText("This room is full.");
  await expect(alert).toContainText(`#${room}`);
  const back = page.getByRole("button", { name: "Back to join" });
  await expect(back).toBeInViewport({ ratio: 1 });
  await back.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Your name", { exact: true })).toHaveValue(
    "Mia",
  );
  await expect(
    page.getByRole("button", { name: "Enter room", exact: true }),
  ).toBeVisible();
});
