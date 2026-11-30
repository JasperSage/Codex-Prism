"use strict";

const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const test = require("node:test");
const { getActivity } = require("../native/launch.cjs");
const activityDirectory = require("../plugins/tideglass-activity/hooks/activity-directory.cjs");

test("the hook and renderer use the same per-user activity path", () => {
  const local = path.resolve("fixture-app-data");
  const override = path.resolve("fixture-activity");
  assert.equal(activityDirectory("win32", { LOCALAPPDATA: local }), path.join(local, "Tideglass", "activity"));
  assert.equal(activityDirectory("darwin", {}), path.join(os.homedir(), "Library", "Application Support", "Codex Prism", "activity"));
  assert.equal(activityDirectory("darwin", { TIDEGLASS_ACTIVITY_DIR: override }), override);
});

test("retains the selected thread's most recent completed turn and scopes live activity", (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "prism-activity-test-"));
  t.after(() => {
    for (const name of fs.readdirSync(directory)) fs.unlinkSync(path.join(directory, name));
    fs.rmdirSync(directory);
  });
  const script = path.resolve(__dirname, "../plugins/tideglass-activity/hooks/report.cjs");
  const env = { ...process.env, TIDEGLASS_ACTIVITY_DIR: directory };
  const thread = "00000000-0000-7000-8000-000000000001";
  const other = "00000000-0000-7000-8000-000000000002";
  const file = path.join(directory, createHash("sha256").update(thread).digest("hex").slice(0, 24) + ".json");
  const readRecord = () => JSON.parse(fs.readFileSync(file, "utf8"));
  const post = (event, turn = "turn-a", session = thread, extra = {}) => {
    const result = spawnSync(process.execPath, [script], {
      env, timeout: 5000,
      input: JSON.stringify({ hook_event_name: event, session_id: session, turn_id: turn, prompt: "sample text", ...extra }),
    });
    assert.equal(result.status, 0);
  };
  post("UserPromptSubmit");
  assert.deepEqual(Object.keys(readRecord()).sort(), ["at", "phase", "turn"]);
  assert.equal(readRecord().phase, "working");
  post("PermissionRequest");
  assert.equal(readRecord().phase, "attention");
  post("Stop");
  const first = readRecord();
  const turn = createHash("sha256").update("turn-a").digest("hex").slice(0, 16);
  assert.deepEqual(first, { phase: "stopped", turn, at: first.at, completed: { turn, at: first.at } });
  post("PostToolUse");
  assert.deepEqual(readRecord(), first);
  post("UserPromptSubmit", "other-turn", other);
  const { summary, scoped } = getActivity([thread, "../invalid.json"], directory);
  assert.equal(summary.phase, "working");
  assert.equal(scoped.size, 1);
  assert.deepEqual(scoped.get(thread), {
    current: { thread, phase: "stopped", at: first.at, turn },
    completed: { thread, turn, at: first.at },
  });
  post("UserPromptSubmit", "background-turn", thread, { agent_id: "background-agent" });
  assert.deepEqual(readRecord(), first);
  post("UserPromptSubmit", "turn-b");
  assert.equal(readRecord().phase, "working");
  post("Stop", "turn-a");
  assert.equal(readRecord().phase, "working");
  post("Interrupt", "turn-b");
  assert.equal(readRecord().phase, "interrupted");
  post("SessionEnd", null);
  assert.equal(readRecord().phase, "idle");
  assert.deepEqual(readRecord().completed, first.completed);
  assert.equal(getActivity([thread], directory, first.at + 2 * 86400000 + 1).scoped.get(thread).completed, null);
  assert.equal(fs.readdirSync(directory).length, 2);
});

test("accepts a previous-version completion record with a valid hashed turn", (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "prism-activity-legacy-"));
  const thread = "00000000-0000-7000-8000-000000000001";
  const file = path.join(directory, createHash("sha256").update(thread).digest("hex").slice(0, 24) + ".json");
  t.after(() => {
    fs.unlinkSync(file);
    fs.rmdirSync(directory);
  });
  const now = Date.now();
  const turn = "0123456789abcdef";
  fs.writeFileSync(file, JSON.stringify({ phase: "stopped", turn, at: now }));
  const result = getActivity([thread], directory, now);
  assert.deepEqual(result.scoped.get(thread).completed, { thread, turn, at: now });
  for (const invalid of ["raw-turn-id", "", null]) {
    fs.writeFileSync(file, JSON.stringify({ phase: "stopped", turn: invalid, at: now }));
    assert.equal(getActivity([thread], directory, now).scoped.get(thread).completed, null);
  }
});
