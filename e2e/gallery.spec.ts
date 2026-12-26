import { readFile } from "node:fs/promises";
import type { Page, Download } from "@playwright/test";
import { test, expect, joinInvite } from "./fixtures";
import { DEFAULT_SETTINGS, type ServerMessage } from "../shared/events";
import { capture } from "./visualProbe";
import { audit } from "./accessibility";

async function gallery(page: Page) {
  const room = "local-print-test";
  const you = { id: "a", name: "Mina", isHost: true };
  const guest = { id: "b", name: "Iris" };
  const players = [you, guest];
  let send!: (message: ServerMessage) => void;
  await page.routeWebSocket("**/rooms/**/ws?**", (socket) => {
    send = (message) => socket.send(JSON.stringify(message));
    send({
      type: "welcome",
      mode: "classic",
      roomId: room,
      you,
      settings: DEFAULT_SETTINGS,
      reconnectToken: "a".repeat(64),
    });
    send({ type: "presence", players });
    send({
      type: "game_state",
      state: {
        phase: "ended",
        drawerId: null,
        turnIndex: 9,
        totalTurns: 10,
        round: 5,
        totalRounds: 5,
        turnEndsAt: null,
        wordLength: 0,
        hint: "",
        scores: { a: 480, b: 360 },
        guessedIds: [],
        resultPlayers: players,
      },
    });
    send({ type: "canvas_sync", ops: [] });
    for (let i = 0; i < 10; i++) {
      const artist = players[i % 2]!;
      send({
        type: "gallery_turn",
        index: i,
        turn: {
          drawerId: artist.id,
          artist: artist.name,
          word: "Sketch " + (i + 1),
          ops: [
            {
              kind: "fill",
              strokeId: "p",
              point: { x: 0.2, y: 0.2 },
              color: i === 9 ? "#2673a2" : "#c43d29",
            },
            {
              kind: "start",
              strokeId: "e",
              point: { x: 0.5, y: 0.1 },
              color: "#000",
              width: 36,
              erase: true,
            },
            { kind: "move", strokeId: "e", points: [{ x: 0.5, y: 0.85 }] },
            { kind: "end", strokeId: "e" },
          ],
          guess: null,
          right: false,
          aiParticipated: false,
        },
      });
    }
    send({ type: "gallery_done", incomplete: false });
  });
  await joinInvite(page, room, you.name, "classic");
  await expect(page.locator(".drawing-card")).toHaveCount(10);
}

async function pixels(page: Page, download: Download, points: number[][]) {
  const data = (await readFile(await download.path())).toString("base64");
  return page.evaluate(
    async ({ data, points }) => {
      const image = new Image();
      image.src = "data:image/png;base64," + data;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(image, 0, 0);
      return [
        image.width,
        image.height,
        ...points.map(([x, y]) => [...ctx.getImageData(x!, y!, 1, 1).data]),
      ];
    },
    { data, points },
  );
}

test("gallery exports full-size ink, replays neighbors and restores focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
  await gallery(page);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const download = page.waitForEvent("download");
  await button("Save drawing: Sketch 1").click();
  const single = await download;
  expect(single.suggestedFilename()).toMatch(/^iguess-drawing-0-.*\.png$/);
  expect(
    await pixels(page, single, [
      [10, 10],
      [400, 200],
    ]),
  ).toEqual([800, 600, [196, 61, 41, 255], [255, 255, 255, 255]]);
  await button("Replay: Sketch 1").click();
  await expect(button("Previous replay")).toBeDisabled();
  await button("Next replay").click();
  await expect(page.locator(".gallery-player")).toContainText("Sketch 2");
  await expect(button("Show still: Sketch 2")).toBeVisible();
  await capture(page, "gallery-player");
  await page.keyboard.press("Escape");
  await expect(button("Replay: Sketch 1")).toBeFocused();
  await expect(page.locator(".gallery-player")).toHaveCount(0);
  await page.setViewportSize({ width: 568, height: 320 });
  const qr = await page.locator(".room-qr").boundingBox();
  const connection = await page.locator(".room-connection").boundingBox();
  expect(qr!.x + qr!.width).toBeLessThanOrEqual(connection!.x);
  await capture(page, "landscape-results");
});

test("a custom collage prints chosen drawings in order and retires stale files", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await gallery(page);
  await page.evaluate(() => {
    Object.defineProperty(navigator, "canShare", {
      value: () => true,
      configurable: true,
    });
    Object.defineProperty(navigator, "share", {
      value: async () => {},
      configurable: true,
    });
  });
  const pick = (i: number) =>
    page.getByRole("button", { name: new RegExp("^Pick " + i + ":") });
  const save = page.getByRole("button", { name: "Save collage" });
  await page.getByRole("button", { name: "Choose drawings" }).click();
  await expect(save).toBeDisabled();
  await pick(10).click();
  await pick(1).click();
  await capture(page, "collage-choices");
  await expect(pick(10)).toHaveText("1");
  const download = page.waitForEvent("download");
  await save.click();
  const collage = await download;
  expect(collage.suggestedFilename()).not.toContain("local-print-test");
  expect(
    await pixels(page, collage, [
      [210, 640],
      [770, 640],
    ]),
  ).toEqual([1280, 1096, [38, 115, 162, 255], [196, 61, 41, 255]]);
  const share = page.getByRole("button", { name: "Share image" });
  await expect(share).toBeVisible();
  await pick(1).click();
  await expect(share).toHaveCount(0);
  for (let i = 2; i <= 8; i++) await pick(i).click();
  await expect(pick(9)).toBeDisabled();
  await pick(4).click();
  await expect(pick(9)).toBeEnabled();
  await expect(pick(5)).toHaveText("4");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await audit(page);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Save the evidence" }),
  ).toBeVisible();
});

test("a pending collage is discarded if the player changes the selection", async ({
  page,
}) => {
  await gallery(page);
  const downloads: Download[] = [];
  page.on("download", (d) => downloads.push(d));
  await page.evaluate(() => {
    const encode = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (cb, ...args) {
      encode.call(
        this,
        (blob) => Object.assign(window, { finish: () => cb(blob) }),
        ...args,
      );
    };
  });
  await page.getByRole("button", { name: "Choose drawings" }).click();
  await page.getByRole("button", { name: /^Pick 3:/ }).click();
  await page.getByRole("button", { name: "Save collage" }).click();
  await page.waitForFunction(() => "finish" in window);
  await page.getByRole("button", { name: /^Pick 5:/ }).click();
  await page.evaluate(() =>
    (window as unknown as { finish: () => void }).finish(),
  );
  await expect(
    page.getByRole("button", { name: "Save collage" }),
  ).toBeEnabled();
  await expect(page.locator(".share-feedback")).toBeEmpty();
  expect(downloads).toHaveLength(0);
});
