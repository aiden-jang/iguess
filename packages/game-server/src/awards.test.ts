import { test } from "node:test";
import assert from "node:assert/strict";
import { awardsFor, type Round } from "@iguess/shared/awards";
import type { PlayerInfo } from "@iguess/shared";

const players: PlayerInfo[] = [
  { id: "a", name: "Ann" },
  { id: "b", name: "Bob" },
];
const r = (
  drawerId: string,
  word: string,
  guess: string | null,
  right: boolean,
): Round => ({
  drawerId,
  word,
  guess,
  right,
});

test("a drawer the machine read every time gets the legible award", () => {
  const out = awardsFor(
    [r("a", "cat", "cat", true), r("a", "sun", "sun", true)],
    players,
  );
  assert.ok(out.some((x) => x.title.includes("legible") && x.who === "Ann"));
});

test("nobody wins legible when two drawers tie on it", () => {
  const out = awardsFor(
    [
      r("a", "cat", "cat", true),
      r("a", "sun", "sun", true),
      r("b", "dog", "dog", true),
      r("b", "fish", "fish", true),
    ],
    players,
  );
  assert.ok(
    !out.some((x) => x.title.includes("legible")),
    "a shared award is not an award",
  );
});

test("one round is not enough to earn an award", () => {
  const out = awardsFor([r("a", "cat", "cat", true)], players);
  assert.ok(!out.some((x) => x.title.includes("legible")));
});

test("the worst take is the guess that missed by the widest margin", () => {
  const out = awardsFor(
    [r("a", "cat", "dog", false), r("b", "igloo", "extraordinary", false)],
    players,
  );
  const worst = out.find((x) => x.title.includes("worst take"));
  assert.equal(worst?.who, "“extraordinary”");
  assert.equal(worst?.detail, "it was igloo");
});

test("a game with no rounds produces no awards", () => {
  assert.deepEqual(awardsFor([], players), []);
});

test("human-only rounds cannot earn awards about the AI's guesses", () => {
  const rounds = [
    { ...r("a", "cat", null, false), aiParticipated: false },
    { ...r("a", "sun", null, false), aiParticipated: false },
  ];
  assert.deepEqual(awardsFor(rounds, players), []);
});

function art(drawerId: string, ...colors: string[]): Round {
  return {
    ...r(drawerId, "sun", null, false),
    aiParticipated: false,
    ops: colors.map((color, i) => ({
      kind: "start",
      point: { x: 0.5, y: 0.5 },
      strokeId: String(i),
      width: 3,
      color,
    })),
  };
}

test("drawing awards credit actual artists, even with identical names", () => {
  const rounds = [
    art("a", "#fc2b23", "#369caa"),
    art("b", ...Array(12).fill("#000000")),
    art("ai-drawer", ...Array(50).fill("#000000")),
  ];
  rounds[0]!.ops!.push({
    kind: "fill",
    point: { x: 0, y: 0 },
    strokeId: "fill",
    color: "#fefefe",
  });
  const out = awardsFor(
    rounds,
    players.map((p) => ({ ...p, name: "Ann" })),
  );
  assert.deepEqual(
    out.map((a) => [a.playerId, a.detail]),
    [
      ["a", "3 colors on “sun”"],
      ["b", "12 strokes on “sun”"],
    ],
  );
});

test("brush packets, erasers and case changes cannot inflate drawing awards", () => {
  const round = art("a", "#aaaaaa", "#AAAAAA", "#000000");
  for (let i = 0; i < 16; i++)
    round.ops!.push(
      { kind: "move", strokeId: "2", points: [{ x: 0, y: 1 }] },
      {
        kind: "start",
        width: 9,
        point: { x: 0, y: 1 },
        strokeId: String(i + 3),
        erase: true,
        color: "#ffffff",
      },
    );
  assert.deepEqual(awardsFor([round], players), []);
});

test("equal work by different artists ties, even when one repeats it", () => {
  const colors = ["#123123", "#456456", "#789789"];
  const a = art("a", ...colors);
  assert.equal(awardsFor([a, a], players).length, 1);
  assert.deepEqual(awardsFor([a, a, art("b", ...colors)], players), []);
});
