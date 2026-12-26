import { expect, test, joinInvite, setKeyboardHeight } from "./fixtures";
import {
  DEFAULT_SETTINGS,
  type PublicGameState,
  type ServerMessage,
} from "../shared/events";
import type { Page } from "@playwright/test";

const you = { id: "reader", name: "Reader" };
const artist = { id: "artist", name: "Artist" };
const bot = { id: "ai-guesser", name: "dogbot" };

async function openTurn(page: Page) {
  const room = "guess-feedback";
  const state: PublicGameState = {
    phase: "playing",
    drawerId: artist.id,
    turnId: "one",
    turnIndex: 0,
    totalTurns: 3,
    round: 1,
    totalRounds: 3,
    turnEndsAt: Date.now() + 75000,
    wordLength: 5,
    hint: "_____",
    scores: {},
    guessedIds: [],
  };
  let send!: (frame: ServerMessage) => void;
  let sent: string | undefined;
  await page.routeWebSocket("**/rooms/**/ws?**", (socket) => {
    send = (frame) => socket.send(JSON.stringify(frame));
    socket.onMessage((data) => {
      const msg = JSON.parse(String(data));
      if (msg.type === "chat") sent = msg.id;
    });
    send({
      type: "welcome",
      mode: "ai",
      roomId: room,
      you,
      settings: DEFAULT_SETTINGS,
      reconnectToken: "a".repeat(64),
    });
    send({ type: "presence", players: [artist, you, bot] });
    send({ type: "game_state", state });
    send({ type: "canvas_sync", ops: [] });
  });
  await joinInvite(page, room, you.name, "ai");
  return { state, send, lastId: () => sent };
}

test("the closing seconds and a correct guess show the clock and earned points", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { state, send } = await openTurn(page);
  const timer = page.getByRole("timer");
  await expect(timer).toHaveAttribute("data-urgent", "false");
  const serverNow = Date.now() + 60_000;
  send({
    type: "game_state",
    state: {
      ...state,
      serverNow,
      turnEndsAt: serverNow + 3000,
      scores: { [you.id]: 120 },
      guessedIds: [you.id],
    },
  });
  await expect(timer).toHaveAttribute("data-final", "true");
  await expect(page.locator(".score-note")).toHaveText(
    "+120 · Correct guess · 120 total",
  );
  await expect(page.locator(".score-note")).toBeInViewport();
  await expect(timer).toContainText("Time’s up.");
});

test("near-miss feedback preserves the next draft and stays above the phone keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const { state, send, lastId } = await openTurn(page);
  const field = page.getByRole("textbox", { name: "Your guess" });
  await field.fill("whal");
  await field.press("Enter");
  await expect.poll(lastId).toBeTruthy();
  await field.fill("unfinished draft");
  await setKeyboardHeight(page, 310);
  send({ type: "system", text: "🔥 so close!" });
  send({ type: "chat", from: you, text: "whal" });
  send({ type: "chat_ack", id: lastId()! });
  await expect(page.getByText("So close!", { exact: true })).toBeVisible();
  await expect(field).toHaveValue("unfinished draft");
  await expect(field).toBeFocused();
  const bounds = await field.boundingBox();
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(311);
  await setKeyboardHeight(page, null);
  send({ type: "game_state", state: { ...state, guessedIds: [you.id] } });
  await expect(page.locator(".guess-complete")).toContainText("Correct.");
  await expect(page.locator(".guess-close")).toHaveCount(0);
});

test("the AI panel follows public guesses and resets on a new turn", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { state, send } = await openTurn(page);
  const panel = page.locator(".ai-comment");
  await expect(panel).toHaveAttribute("data-mood", "waiting");
  const draw = (strokeId: string) =>
    send({
      type: "draw",
      op: {
        kind: "start",
        strokeId,
        color: "#201e1a",
        width: 6,
        point: { x: 0.3, y: 0.4 },
      },
    });
  draw("ink");
  await expect(panel).toHaveAttribute("data-mood", /observing|thinking/);
  send({ type: "draw", op: { kind: "clear" } });
  await expect(panel).toHaveAttribute("data-mood", "erased");
  draw("new-ink");
  send({ type: "draw", op: { kind: "clear" } });
  await expect(panel).toHaveAttribute("data-mood", "waiting");
  send({ type: "chat", from: bot, text: "A submarine?", isGuess: true });
  await expect(panel).toContainText("A submarine?");
  send({ type: "chat", from: bot, text: "A blue bus?", isGuess: true });
  await expect(panel).toHaveAttribute("data-mood", "confused");
  await expect(panel).toContainText("A blue bus?");
  send({
    type: "system",
    text: "🤖 the AI can't see the canvas right now. carry on without it.",
  });
  await expect(panel).toHaveAttribute("data-mood", "unavailable");
  send({
    type: "game_state",
    state: { ...state, turnId: "two", turnIndex: 1 },
  });
  await expect(panel).toHaveAttribute("data-mood", "waiting");
  await expect(panel).not.toContainText("bus");
  send({
    type: "game_state",
    state: { ...state, turnId: "two", turnIndex: 1, guessedIds: [bot.id] },
  });
  await expect(panel).toHaveAttribute("data-mood", "correct");
  await expect(page.getByLabel("Your guess", { exact: true })).toBeEnabled();
});

test("a shorter chat follows the latest guess until the reader scrolls back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { send } = await openTurn(page);
  const log = page.getByRole("log", { name: "game chat and guesses" });
  for (let i = 1; i <= 8; i++) {
    send({ type: "chat", from: you, text: `Guess ${i}` });
  }
  await expect(log.getByText("Guess 8")).toBeInViewport();
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(log.getByText("Guess 8")).toBeInViewport();
  await log.evaluate((el) => el.scrollTo(0, 0));
  await expect(log.getByText("Guess 1")).toBeInViewport();
  send({ type: "chat", from: bot, text: "A microscope?", isGuess: true });
  await expect(log.getByText("Guess 1")).toBeInViewport();
  await page.getByRole("button", { name: /new messages/ }).click();
  await expect(log.getByText("A microscope?")).toBeInViewport();
});
