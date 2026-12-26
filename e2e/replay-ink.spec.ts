import { expect, test, joinInvite } from "./fixtures";
import {
  DEFAULT_SETTINGS,
  type DrawOp,
  type ServerMessage,
} from "../shared/events";

const ops: DrawOp[] = [
  {
    kind: "start",
    strokeId: "pen",
    point: { x: 0.05, y: 0.5 },
    color: "#ff0000",
    width: 12,
  },
  {
    kind: "move",
    strokeId: "pen",
    points: [
      { x: 0.8, y: 0.5 },
      { x: 0.95, y: 0.5 },
    ],
    widths: [12, 30],
  },
  { kind: "end", strokeId: "pen" },
  {
    kind: "start",
    strokeId: "erase",
    point: { x: 0.5, y: 0.25 },
    color: "#000000",
    width: 20,
    erase: true,
  },
  { kind: "move", strokeId: "erase", points: [{ x: 0.5, y: 0.75 }] },
  { kind: "end", strokeId: "erase" },
  {
    kind: "fill",
    strokeId: "green",
    point: { x: 0.15, y: 0.5 },
    color: "#00ff00",
  },
];

test("replay seeks inside a pen packet and restores erasing and fill after rewind", async ({
  page,
}) => {
  const room = "replay-ink",
    you = { id: "artist", name: "Artist" };
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.routeWebSocket("**/rooms/**/ws?**", (socket) => {
    const send = (msg: ServerMessage) => socket.send(JSON.stringify(msg));
    send({
      type: "welcome",
      mode: "classic",
      roomId: room,
      you,
      settings: DEFAULT_SETTINGS,
      reconnectToken: "a".repeat(64),
    });
    send({ type: "presence", players: [you] });
    send({
      type: "game_state",
      state: {
        phase: "ended",
        drawerId: null,
        turnIndex: 0,
        totalTurns: 1,
        round: 1,
        totalRounds: 1,
        turnEndsAt: null,
        wordLength: 0,
        hint: "",
        scores: { artist: 10 },
        guessedIds: [],
      },
    });
    send({ type: "canvas_sync", ops: [] });
    send({
      type: "gallery_turn",
      index: 0,
      turn: {
        word: "pencil",
        drawerId: you.id,
        artist: you.name,
        ops,
        guess: null,
        right: false,
        aiParticipated: false,
      },
    });
    send({ type: "gallery_done", incomplete: false });
  });
  await joinInvite(page, room, you.name, "classic");
  await page
    .getByRole("button", { name: "Replay: pencil", exact: true })
    .click();
  const canvas = page.getByRole("img", {
    name: "Animated replay of the drawing",
  });
  const slider = page.getByRole("slider", { name: "Replay position" });
  const pixels = () =>
    canvas.evaluate((node: HTMLCanvasElement) => {
      const ctx = node.getContext("2d")!;
      return [150, 400, 700].map((x) =>
        Array.from(ctx.getImageData(x, 300, 1, 1).data),
      );
    });
  const red = [255, 0, 0, 255],
    green = [0, 255, 0, 255],
    clear = [0, 0, 0, 0];
  await expect(slider).toHaveAttribute("aria-valuetext", "100% complete");
  expect(await pixels()).toEqual([green, clear, red]);
  await slider.press("Home");
  expect(await pixels()).toEqual([clear, clear, clear]);
  for (let i = 0; i < 5; i++) await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "25% complete");
  expect(await pixels()).toEqual([red, clear, clear]);
  await slider.press("ArrowLeft");
  await expect(slider).toHaveAttribute("aria-valuetext", "20% complete");
  await page
    .getByRole("combobox", { name: "Replay speed" })
    .selectOption("0.5");
  await slider.press("Space");
  await expect(
    page.getByRole("button", { name: "Pause", exact: true }),
  ).toBeVisible();
  await slider.press("End");
  await expect(slider).toHaveAttribute("aria-valuetext", "100% complete");
  expect(await pixels()).toEqual([green, clear, red]);
});
