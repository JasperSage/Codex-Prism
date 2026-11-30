"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const createSceneRecipes = require("../native/scene-recipes.cjs");

const settings = {
  geometry: "ribbon", tone: "mint", layout: "studio", motion: "enhanced", strength: 74, rim: 36,
};
const windows = createSceneRecipes(false);
const mac = createSceneRecipes(true);

test("scene recipes round-trip only visual settings and adapt enhanced motion on Windows", () => {
  const privatePreferences = { ...settings, usage: true, entrance: false, position: { x: 120, y: 400 } };
  const encoded = mac.encode(privatePreferences);
  assert.deepEqual(JSON.parse(encoded), { format: "codex-prism-scene", version: 1, settings });
  assert.deepEqual(mac.decode(encoded), { settings, motionAdjusted: false });
  assert.deepEqual(windows.decode(encoded), { settings: { ...settings, motion: "live" }, motionAdjusted: true });
  assert.equal(windows.same(settings, mac.settingsOf(privatePreferences)), true);
  assert.equal(windows.same(settings, { ...settings, layout: "classic" }), false);
});

test("scene recipes reject unsupported fields, formats, versions, and values", () => {
  const valid = JSON.parse(mac.encode(settings));
  const invalidSettings = [
    { ...settings, usage: true },
    { ...settings, ["__proto__"]: { usage: true } },
    { ...settings, asset: "https://example.invalid/image.png" },
    { ...settings, motion: "idle" },
    { ...settings, layout: [] },
    { ...settings, geometry: "url(https://example.invalid)" },
    { ...settings, tone: "inherit" },
    { ...settings, strength: -1 },
    { ...settings, strength: 58.9 },
    { ...settings, rim: 101 },
    { ...settings, rim: "36" },
    Object.fromEntries(Object.entries(settings).filter(([key]) => key !== "motion")),
  ];
  for (const candidate of invalidSettings) {
    assert.equal(mac.decode(JSON.stringify({ ...valid, settings: candidate })), null);
  }
  for (const envelope of [
    { ...valid, format: "other" },
    { ...valid, version: 2 },
    { ...valid, author: "Example" },
    { ...valid, settings: null },
    [],
  ]) {
    assert.equal(mac.decode(JSON.stringify(envelope)), null);
  }
  assert.equal(mac.decode(mac.encode(settings).padEnd(mac.maxLength + 1)), null);
  assert.equal(mac.decode("{"), null);
  assert.equal(mac.decode(123), null);
});
