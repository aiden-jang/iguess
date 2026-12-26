import { expect, test } from "./fixtures";
import { audit } from "./accessibility";
import { capture } from "./visualProbe";

test("two quick starts cover six games and keep the selected mode for each group", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/");
  const friends = page.getByRole("button", {
    name: "Play with friends",
    exact: true,
  });
  const ai = page.getByRole("button", { name: "Play with AI", exact: true });
  for (const button of [ai, friends])
    await expect(button).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Random name", exact: true }).click();
  await expect(page.getByLabel("Your name", { exact: true })).not.toHaveValue(
    "",
  );
  const dialog = page.getByRole("dialog");
  for (const [group, labels] of [
    ["AI", ["AI Guesser", "AI Drawer", "You vs AI"]],
    ["group", ["Classic", "Drawing Relay", "Team Battle"]],
  ] as const) {
    const open = page.getByRole("button", {
      name: new RegExp("Choose " + group + " game"),
    });
    await open.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { pressed: true })).toHaveCount(1);
    for (const label of labels)
      await expect(
        dialog.getByRole("button", { name: new RegExp("^" + label) }),
      ).toContainText("min");
    await expect(dialog).toContainText("Live AI unavailable");
    await audit(page);
    await capture(page, "modes-" + group);
    await dialog
      .getByRole("button", { name: new RegExp("^" + labels[2]) })
      .click();
    await expect(dialog).toBeHidden();
  }
  await expect(friends).toHaveAccessibleDescription("Team Battle");
  await expect(ai).toHaveAccessibleDescription("You vs AI");
  await ai.click();
  await expect(page.locator(".room-mode")).toHaveText("You vs AI");
  await expect(page).toHaveURL(/mode=duel$/);
});

test("a fresh game with friends accepts a guest who only has the code", async ({
  page,
  browser,
}) => {
  await page.goto("/");
  await page.getByLabel("Your name", { exact: true }).fill("Host");
  await page
    .getByRole("button", { name: "Play with friends", exact: true })
    .click();
  await expect(page.locator(".room-mode")).toHaveText("Classic");
  await expect(page).toHaveURL(/\/r\/[a-z]+-[a-z]+-\d{2}\?mode=classic$/);
  const room = new URL(page.url()).pathname.slice(3);
  const guest = await browser.newPage();
  try {
    await guest.goto("/");
    await guest.getByLabel("Your name", { exact: true }).fill("Guest");
    await guest.getByRole("button", { name: "Join with code" }).click();
    const code = guest.getByRole("textbox", { name: /^Room code/ });
    await expect(code).toBeFocused();
    await code.fill(room);
    await code.press("Enter");
    await expect(guest.locator(".room-mode")).toHaveText("Classic");
    await expect(
      page.getByText("2 players", { exact: true }).first(),
    ).toBeVisible();
  } finally {
    await guest.close();
  }
});

test("the local drawing demo can be paused and honors reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const cover = page.locator(".doodle-poster");
  const running = () =>
    cover.evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .some((a) => a.playState === "running"),
    );
  await expect.poll(running).toBe(true);
  await page.getByRole("button", { name: "Pause drawing demo" }).click();
  await expect.poll(running).toBe(false);
  await page.getByRole("button", { name: "Resume drawing demo" }).click();
  await expect.poll(running).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(
    page.getByRole("button", { name: "Pause drawing demo" }),
  ).toHaveCount(0);
  await expect.poll(running).toBe(false);
  await expect(cover.locator(".poster-cat")).toBeVisible();
});
