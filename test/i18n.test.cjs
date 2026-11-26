"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { catalogs, createLocalizer } = require("../native/i18n.cjs");

test("resolves Codex language and regional variants with an English fallback", () => {
  const localizer = createLocalizer(catalogs);
  for (const [host, expected] of [
    ["en-US", "en"], ["zh", "zh-CN"], ["zh_Hans_SG", "zh-CN"], ["zh-Hant", "zh-TW"],
    ["zh-HK", "zh-TW"], ["zh-MO", "zh-TW"], ["zh-TW", "zh-TW"], ["ZH-hANS-TW", "zh-CN"],
    ["ja-JP", "ja"], ["ko-KR", "ko"], ["es-MX", "en"], ["ar-SA", "en"], ["", "en"],
  ]) {
    localizer.setLocale(host);
    assert.equal(localizer.locale, expected, host);
  }
  assert.equal(localizer.setLocale("en-GB"), false);
  assert.equal(localizer.setLocale("ja-JP"), true);
  assert.equal(localizer.text("usage.turnLabel", { index: 2, value: "100" }), "ターン 2 · 100");
  assert.equal(localizer.number(0.43, "percent"), "43%");
});

test("every language has the same non-empty keys and named placeholders", () => {
  const placeholders = (text) => (text.match(/\{[a-z]+\}/g) || []).sort();
  const keys = Object.keys(catalogs.en).sort();
  for (const [locale, messages] of Object.entries(catalogs)) {
    assert.deepEqual(Object.keys(messages).sort(), keys, locale);
    for (const key of keys) {
      assert.ok(typeof messages[key] === "string" && messages[key].trim(), locale + " " + key);
      assert.deepEqual(placeholders(messages[key]), placeholders(catalogs.en[key]), locale + " " + key);
    }
  }
  for (const file of ["companion.html", "renderer.cjs", "usage-view.cjs"]) {
    const source = fs.readFileSync(path.join(__dirname, "../native", file), "utf8");
    for (const match of source.matchAll(/(?:data-i18n(?:-aria-label|-placeholder)?="|\btext\(")([\w.]+)"/g)) {
      assert.ok(Object.hasOwn(catalogs.en, match[1]), file + " " + match[1]);
    }
  }
});
