import { test } from "node:test";
import assert from "node:assert/strict";
import { ogSvg } from "./ogSvg.ts";

test("invitations use the game labels for mode IDs and existing labeled links", () => {
  for (const [id, label] of [
    ["classic", "Classic"],
    ["ai", "AI Guesser"],
    ["ai-drawer", "AI Drawer"],
    ["team-battle", "Team Battle"],
    ["duel", "You vs AI"],
    ["relay", "Drawing Relay"],
  ] as const) {
    const svg = ogSvg("after-school", id);
    assert.ok(svg.includes(`>${label}</text>`), id);
    assert.equal(ogSvg("after-school", label), svg);
  }
});

test("a missing or unrecognized mode leaves the game choice to the host", () => {
  const generic = ogSvg("friends", "");
  assert.match(generic, /The host sets the mode/);
  for (const invalid of ["unlisted", "constructor", "<name/>"]) {
    assert.equal(ogSvg("friends", invalid), generic);
  }
});

test("room names remain plain text, even when passed directly to the renderer", () => {
  const svg = ogSvg('A&"B"<tag>\u0000', "ai");
  assert.ok(!svg.includes("<tag>"));
  assert.ok(!svg.includes("\u0000"));
  assert.match(svg, /A&amp;&quot;B&quot;&lt;tag&gt;/);
});

test("long room codes wrap intact and keep the bundled room font for CJK", () => {
  for (const code of ["W".repeat(32), "그림東京".repeat(8)]) {
    const svg = ogSvg(code, "classic");
    const name = [...svg.matchAll(/<text [^>]*>([^<]+)<\/text>/g)]
      .map(([, text]) => text)
      .filter((text) => code.includes(text));
    assert.equal(name.length, 2);
    assert.equal(name.join(""), code);
    if (code.includes("東京")) assert.match(svg, /iGuess Room Script/);
  }
});
