import { expect, test, joinInvite } from "./fixtures";
import { roomQrUrl } from "../packages/client/src/inviteQr";

test("the QR code and clipboard carry the same complete invitation", async ({
  page,
}) => {
  const room = `qr-${Date.now().toString(36)}`;
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined });
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (link: string) => {
          document.body.dataset.copied = link;
        },
      },
    });
  });
  await joinInvite(page, room, "Kim", "classic");
  await expect(
    page.getByRole("heading", { name: "You’re hosting" }),
  ).toBeVisible();
  const trigger = page.getByRole("button", { name: "Show room QR code" });
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Scan to join" });
  const close = dialog.getByRole("button", { name: "Close invitation" });
  await expect(close).toBeFocused();
  await expect(dialog).toContainText(room);
  const qr = dialog.getByRole("img", { name: "Room QR code" });
  await expect(qr).toHaveAttribute("src", roomQrUrl(page.url()));
  await expect(qr).toBeInViewport({ ratio: 1 });
  await dialog.getByRole("button", { name: "Copy room link" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-copied", page.url());
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("the relay QR invitation uses the native share sheet and leaves a manual fallback", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      value: async ({ url }: ShareData) => {
        document.body.dataset.shared = url;
        throw new Error("Unavailable");
      },
    });
    Object.defineProperty(navigator, "clipboard", { value: undefined });
    document.execCommand = () => false;
  });
  await joinInvite(page, `relayqr-${Date.now().toString(36)}`, "Kim", "relay");
  await page.getByRole("button", { name: "Show room QR code" }).click();
  const dialog = page.getByRole("dialog", { name: "Scan to join" });
  await expect(
    dialog.getByRole("img", { name: "Room QR code" }),
  ).toHaveAttribute("src", roomQrUrl(page.url()));
  await dialog.getByRole("button", { name: "Share room link" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-shared", page.url());
  await expect(dialog.getByRole("textbox")).toHaveValue(page.url());
  await dialog.getByRole("button", { name: "Close invitation" }).click();
  await expect(
    page.getByRole("textbox", { name: "Copy the room link" }),
  ).toHaveValue(page.url());
});
