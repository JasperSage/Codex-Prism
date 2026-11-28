"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const test = require("node:test");
const activityDirectory = require("../plugins/tideglass-activity/hooks/activity-directory.cjs");

test("the hook and renderer use the same per-user activity path", () => {
  const local = path.resolve("fixture-app-data");
  const override = path.resolve("fixture-activity");
  assert.equal(activityDirectory("win32", { LOCALAPPDATA: local }), path.join(local, "Tideglass", "activity"));
  assert.equal(activityDirectory("darwin", {}), path.join(os.homedir(), "Library", "Application Support", "Codex Prism", "activity"));
  assert.equal(activityDirectory("darwin", { TIDEGLASS_ACTIVITY_DIR: override }), override);
});

test("hook writes task state for the supplied activity directory", (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "prism-activity-test-"));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const script = path.resolve(__dirname, "../plugins/tideglass-activity/hooks/report.cjs");
  const env = { ...process.env, TIDEGLASS_ACTIVITY_DIR: directory };
  for (const [event, phase] of [["UserPromptSubmit", "working"], ["PermissionRequest", "attention"],
    ["Stop", "stopped"], ["PostToolUse", "stopped"]]) {
    const result = spawnSync(process.execPath, [script], {
      env, timeout: 5000,
      input: JSON.stringify({ hook_event_name: event, session_id: "fixture", turn_id: "turn", prompt: "sample text" }),
    });
    assert.equal(result.status, 0);
    const files = fs.readdirSync(directory);
    assert.equal(files.length, 1);
    assert.match(files[0], /^[a-f0-9]{24}\.json$/);
    const item = JSON.parse(fs.readFileSync(path.join(directory, files[0]), "utf8"));
    assert.deepEqual(Object.keys(item).sort(), ["at", "phase", "turn"]);
    assert.equal(item.phase, phase);
  }
});
