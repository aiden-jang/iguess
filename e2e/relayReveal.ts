import type { Page } from "@playwright/test";
import { expect } from "./fixtures";
import { capture } from "./visualProbe";

export async function checkRelayReveal(
  page: Page,
  late: Page,
  customWord: string,
) {
  await expect(
    page.getByRole("heading", { name: "Your chain", exact: true }),
  ).toBeVisible();
  await expect(
    late.getByRole("heading", { name: /Sam\s*’s chain/ }),
  ).toBeVisible();
  const browserControls = page.getByRole("group", { name: "Browse chains" });
  await expect(
    browserControls.getByRole("button", { name: /^View .*’s chain$/ }),
  ).toHaveCount(6);
  await expect(
    browserControls.getByRole("button", { name: "View Sam’s chain" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(late.getByRole("button", { name: "Play again" })).toHaveCount(0);
  await expect(
    page.getByRole("list", { name: "Passes in order" }).getByRole("listitem"),
  ).toHaveCount(6);
  await expect(
    page.getByRole("region", { name: "Chain summary" }),
  ).toContainText("Pass 6 from player 6");
  await expect(
    page.getByText("Pass 6 from player 6", { exact: true }).last(),
  ).toBeVisible();
  await capture(page, "relay-reveal");
  await page
    .getByRole("button", { name: /^Replay drawing by / })
    .first()
    .click();
  await expect(
    page.getByRole("img", { name: "Animated replay of the drawing" }),
  ).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "Drawing context" }),
  ).toContainText("Pass 2 from player 2");
  await page.getByRole("button", { name: /Next drawing/ }).click();
  await expect(
    page.getByRole("heading", { name: /Mina\s*’s drawing/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Back to chain" }).click();
  await expect(
    page.getByRole("button", { name: "Replay drawing by Sam, leg 1" }),
  ).toBeFocused();
  await browserControls.getByRole("button", { name: "Next chain" }).click();
  await expect(
    browserControls.getByRole("button", { name: "View Jo’s chain" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(customWord, { exact: true })).toBeVisible();
  await expect(
    page.getByText("Pass 6 from player 1", { exact: true }).last(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Play again", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Pick your starting word." }),
  ).toBeVisible();
  await expect(browserControls).toHaveCount(0);
  await capture(page, "relay-custom-word-desktop");
}
