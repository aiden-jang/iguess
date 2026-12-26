import { test, expect, joinInvite } from "./fixtures";
import {
  DEFAULT_SETTINGS,
  type PublicGameState,
  type ServerMessage,
  type DrawOp,
} from "../shared/events";
import type { Page } from "@playwright/test";

async function finished(
  page: Page,
  host: boolean,
  scores = { a: 840, b: 720, c: 610 },
) {
  const room = "last-edition";
  const players = [
    { id: "a", name: "Mina", avatar: "🐱", isHost: true },
    { id: "b", name: "Aiden", avatar: "🐶" },
    { id: "c", name: "Leo", avatar: "🐸" },
  ];
  const you = players[host ? 0 : 1]!;
  const state: PublicGameState = {
    phase: "ended",
    drawerId: null,
    turnIndex: 2,
    totalTurns: 3,
    round: 1,
    totalRounds: 1,
    turnEndsAt: null,
    wordLength: 0,
    hint: "",
    scores,
    guessedIds: [],
    resultPlayers: players,
  };
  let send!: (frame: ServerMessage) => void;
  let started = false;
  await page.routeWebSocket("**/rooms/**/ws?**", (socket) => {
    send = (frame) => socket.send(JSON.stringify(frame));
    socket.onMessage((data) => {
      const msg = JSON.parse(String(data));
      if (msg.type === "start_game") started = true;
      if (msg.type === "ready")
        send({
          type: "presence",
          players: players.map((p) =>
            p.id === you.id ? { ...p, ready: msg.ready } : p,
          ),
        });
    });
    send({
      type: "welcome",
      mode: "classic",
      roomId: room,
      you,
      settings: DEFAULT_SETTINGS,
      reconnectToken: "d".repeat(64),
    });
    send({ type: "presence", players });
    send({ type: "game_state", state });
    send({ type: "canvas_sync", ops: [] });
  });
  await joinInvite(page, room, you.name, "classic");
  const lines = (colors: string[]): DrawOp[] =>
    colors.flatMap((color, index): DrawOp[] => {
      const strokeId = String(index);
      const y = 0.3 + index * 0.13;
      return [
        { kind: "start", strokeId, color, width: 12, point: { x: 0.25, y } },
        {
          kind: "move",
          strokeId,
          points: [
            { x: 0.46, y: y - 0.15 },
            { x: 0.65, y: y - 0.06 },
            { x: 0.75, y },
          ],
        },
        { kind: "end", strokeId },
      ];
    });
  players.forEach(({ id, name }, index) =>
    send({
      type: "gallery_turn",
      index,
      turn: {
        drawerId: id,
        artist: name,
        word: ["pizza", "rainbow", "whale"][index]!,
        ops: lines(
          index === 1 ? ["#ed4d24", "#ffd354", "#48a38a"] : ["#211e19"],
        ),
        right: false,
        guess: null,
        aiParticipated: false,
      },
    }),
  );
  return { state, players, send, started: () => started };
}

test("a guest can signal a rematch and see their award without changing the final roster", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const { send, started } = await finished(page, false, {
    a: 720,
    b: 720,
    c: 0,
  });
  const awards = page.getByRole("list", { name: "Game awards" });
  await expect(
    page.getByRole("heading", { name: "It’s a tie!" }),
  ).toBeVisible();
  await expect(page.locator(".result-podium [data-winner=true]")).toHaveCount(
    2,
  );
  await expect(awards).toHaveCount(0);
  send({ type: "gallery_done", incomplete: false });
  await expect(awards).toContainText("Color wizard");
  await expect(awards).toContainText("Aiden You");
  await expect(awards).toContainText("3 colors on “rainbow”");
  const ready = page.locator(".result-rematch");
  await ready.click();
  await expect(ready).toHaveAttribute("aria-pressed", "true");
  const roster = page.locator(".room-roster > summary");
  await roster.click();
  const guest = page.locator(".score-row").filter({ hasText: "Aiden" });
  await expect(guest.locator(".player-role")).toContainText("Ready");
  await expect(guest.locator("span").first()).toHaveText("1");
  await roster.click();
  await ready.click();
  await expect(ready).toHaveAttribute("aria-pressed", "false");
  expect(started()).toBe(false);
  expect(
    await page
      .locator(".pane-canvas")
      .evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBeLessThanOrEqual(1);
});

test("only a connected host with enough players can restart a scoreless Classic game", async ({
  page,
}) => {
  const { send, players, started } = await finished(page, true, {
    a: 0,
    b: 0,
    c: 0,
  });
  send({ type: "gallery_done", incomplete: true });
  send({ type: "presence", players: players.slice(0, 1) });
  const start = page.getByRole("button", { name: "Play again", exact: true });
  await expect(start).toBeDisabled();
  await expect(page.getByRole("heading", { name: "No points!" })).toBeVisible();
  await expect(page.locator(".result-podium li")).toHaveCount(3);
  await expect(page.locator(".result-podium [data-winner=true]")).toHaveCount(
    0,
  );
  await expect(page.getByRole("list", { name: "Game awards" })).toHaveCount(0);
  send({
    type: "presence",
    players: [players[0]!, { ...players[1]!, ready: true }],
  });
  await expect(
    page.getByRole("status").filter({ hasText: "1 of 1 guest ready" }),
  ).toBeVisible();
  await start.click();
  await expect.poll(started).toBe(true);
});
