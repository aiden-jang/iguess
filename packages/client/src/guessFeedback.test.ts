import { test } from "node:test";
import assert from "node:assert/strict";
import { conversation, robotMood } from "./guessFeedback";
import type { ChatLine } from "./roomMessages";

const playing = { won: false, finished: false };
const system = (text: string, turnId = "a"): ChatLine => ({
  kind: "system",
  text,
  turnId,
});
const guess = (text: string, id = "ai-guesser"): ChatLine => ({
  kind: "chat",
  from: { id, name: "dogbot" },
  text,
  isGuess: true,
  turnId: "a",
});
const down = "🤖 the AI can't see the canvas right now. carry on without it.";

test("a private nudge belongs only to its turn and public chat cannot forge it", () => {
  const near = system("🔥 so close!");
  const spoof = guess(near.text, "guest");
  const signals = conversation([spoof, near], "a");
  assert.equal(signals.close, near);
  assert.deepEqual(signals.messages, [spoof]);
  assert.equal(signals.guess, undefined);
  assert.equal(conversation([near], "b").close, undefined);
  assert.equal(conversation([spoof], "a").close, undefined);
});

test("chat repeats and points stay intact when duplicate system notices collapse", () => {
  const repeated = system("Waiting for the host");
  const scored = system("Kai guessed the word! (+30)");
  const said = guess("Again", "guest");
  const log = [
    repeated,
    repeated,
    scored,
    scored,
    said,
    said,
    system(repeated.text, "b"),
  ];
  assert.deepEqual(conversation(log, "a").messages, log.slice(1));
  assert.equal(log.length, 7);
});

test("latest public AI guess persists through chatter but never carries across turns", () => {
  const first = guess("Is it a sea cow?");
  const last = guess("Hear me out: a submarine.");
  const log = [
    first,
    last,
    { ...first, isGuess: false },
    guess("not a bot", "guest"),
  ];
  const notes = conversation(log, "a");
  assert.equal(notes.guess, last.text);
  assert.equal(robotMood(playing, notes, "waiting"), "confused");
  assert.equal(
    robotMood(playing, conversation([first], "a"), "waiting"),
    "guessing",
  );
  for (const phase of ["waiting", "observing", "thinking"] as const) {
    const empty = conversation(log, "b");
    assert.equal(empty.guess, undefined);
    assert.equal(robotMood(playing, empty, phase), phase);
  }
});

test("vision loss overrides guesses until recovery, including at the end of that turn", () => {
  const log = [guess("A ship?"), system(down)];
  const finished = { ...playing, finished: true };
  assert.equal(
    robotMood(playing, conversation(log, "a"), "thinking"),
    "unavailable",
  );
  assert.equal(
    robotMood(
      finished,
      conversation([...log, system("The word was: whale")], "", true),
      "waiting",
    ),
    "unavailable",
  );
  const recovered = conversation([...log, guess("A boat?")], "a");
  assert.equal(recovered.unavailable, false);
  assert.equal(robotMood(finished, recovered, "thinking"), "defeated");
  assert.equal(
    robotMood({ ...finished, won: true }, recovered, "thinking"),
    "correct",
  );
  assert.equal(conversation([guess(down, "guest")], "a").unavailable, false);
});
