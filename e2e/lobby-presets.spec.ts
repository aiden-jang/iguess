import { expect, joinInvite, test } from "./fixtures";

test("host presets sync to guests and preserve custom words", async ({
  page,
  browser,
}) => {
  const room = `preset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  await joinInvite(page, room, "Host", "classic");
  const guest = await browser.newPage();
  try {
    await joinInvite(guest, room, "Guest", "classic");
    await guest.getByRole("button", { name: "I’m ready", exact: true }).click();
    await expect(page.locator(".lobby-status")).toContainText("1 of 2 ready");

    await page.getByText("Game settings", { exact: true }).click();
    await guest.getByText("Game settings", { exact: true }).click();
    const hostRules = page.getByRole("dialog");
    const guestRules = guest.getByRole("dialog");
    const guestWords = guestRules.getByLabel("Custom words", { exact: true });
    const guestTime = guestRules.getByRole("combobox", { name: "Turn time" });
    const guestLength = guestRules.getByRole("combobox", {
      name: "Game length",
    });
    await expect(guestWords).toBeDisabled();
    await expect(guestTime).toBeDisabled();
    await expect(guestLength).toBeDisabled();
    await expect(
      guestRules.getByRole("group", { name: "Game presets" }),
    ).toHaveCount(0);

    const words = hostRules.getByLabel("Custom words", { exact: true });
    await words.fill("moon, teapot");
    await words.press("Enter");
    await expect(guestWords).toHaveValue("moon, teapot");

    for (const [name, seconds, rounds] of [
      ["Quick game", "30", "r1"],
      ["Chaos", "30", "r3"],
      ["Party", "90", "r5"],
      ["Classic", "60", "r3"],
    ] as const) {
      const preset = hostRules.getByRole("button", { name, exact: true });
      await preset.click();
      await expect(preset).toHaveAttribute("aria-pressed", "true");
      await expect(guestTime).toHaveValue(seconds);
      await expect(guestLength).toHaveValue(rounds);
      await expect(
        guestRules.getByRole("button", {
          name: name === "Chaos" ? "Hard mode" : "All words",
          exact: true,
        }),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(guestWords).toHaveValue("moon, teapot");
    }

    await hostRules
      .getByRole("button", { name: "Custom", exact: true })
      .click();
    const turn = hostRules.getByRole("combobox", { name: "Turn time" });
    await expect(turn).toBeFocused();
    await turn.selectOption("45");
    await expect(guestTime).toHaveValue("45");
    await guestRules.getByRole("button", { name: "Done", exact: true }).click();
    await expect(guest.locator(".lobby-rules")).toContainText("Custom · 45s");
  } finally {
    await guest.close();
  }
});
