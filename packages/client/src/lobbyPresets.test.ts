import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, sanitizeSettings } from "@iguess/shared";
import { PACK_NAMES } from "@iguess/shared/words";
import {
  currentPreset,
  presetNames,
  presetPatch,
  wordSummary,
} from "./lobbyPresets";

test("presets round-trip through server validation without replacing custom words", () => {
  const saved = {
    ...DEFAULT_SETTINGS,
    customWords: ["moon", "teapot"],
    scoreTarget: 500,
  };
  for (const mode of ["classic", "ai", "team-battle", "duel", "ai-drawer"]) {
    for (const name of presetNames) {
      const patch = presetPatch(name, mode);
      assert.equal("customWords" in patch, false);
      const applied = sanitizeSettings({ ...saved, ...patch });
      assert.deepEqual(applied, { ...saved, ...patch });
      assert.equal(applied.scoreTarget, 0);
      assert.equal(currentPreset(applied, mode), name);
      for (const pack of applied.packs) assert.ok(PACK_NAMES.includes(pack));
    }
  }
});

test("Quick game and Party shorten or extend the default pace", () => {
  const quick = presetPatch("Quick game", "classic");
  const party = presetPatch("Party", "classic");
  assert.equal(currentPreset(DEFAULT_SETTINGS, "classic"), "Classic");
  assert.ok(
    quick.rounds < DEFAULT_SETTINGS.rounds &&
      quick.turnSeconds < DEFAULT_SETTINGS.turnSeconds,
  );
  assert.ok(
    party.rounds > DEFAULT_SETTINGS.rounds &&
      party.turnSeconds > DEFAULT_SETTINGS.turnSeconds,
  );
  assert.deepEqual(party.packs, []);
});

test("Chaos only changes skills and packs used by the current mode", () => {
  assert.deepEqual(presetPatch("Chaos", "ai-drawer"), {
    rounds: 3,
    turnSeconds: 30,
    scoreTarget: 0,
  });
  const classic = presetPatch("Chaos", "classic");
  assert.deepEqual(classic.packs, ["hard mode"]);
  assert.equal("aiSkill" in classic, false);
  for (const mode of ["ai", "team-battle", "duel"]) {
    assert.equal(presetPatch("Chaos", mode).aiSkill, "brutal");
    assert.equal(presetPatch("Classic", mode).aiSkill, "normal");
  }
});

test("custom rules are displayed from the room settings, not a local selection", () => {
  assert.equal(
    currentPreset({ ...DEFAULT_SETTINGS, scoreTarget: 500 }, "team-battle"),
    "Custom",
  );
  assert.equal(
    currentPreset({ ...DEFAULT_SETTINGS, aiSkill: "easy" }, "ai"),
    "Custom",
  );
  const custom = {
    ...DEFAULT_SETTINGS,
    packs: ["food"],
    customWords: ["moon"],
  };
  assert.equal(currentPreset(custom, "classic"), "Custom");
  assert.equal(wordSummary(custom, "classic"), "food + 1 custom");
  assert.equal(currentPreset(custom, "ai-drawer"), "Classic");
  assert.equal(wordSummary(custom, "ai-drawer"), "Curated doodles");
});
