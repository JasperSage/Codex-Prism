"use strict";

const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { setTimeout: wait } = require("node:timers/promises");
const test = require("node:test");
const { createUsageReader } = require("../native/usage.cjs");

test("reads only the selected session and updates when a partial usage line completes", async (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "prism-usage-test-"));
  const days = ["sessions", "2026", "11", "26"].map((_, index, all) => path.join(home, ...all.slice(0, index + 1)));
  const thread = "00000000-0000-7000-8000-000000000001";
  const other = "00000000-0000-7000-8000-000000000002";
  const log = path.join(days.at(-1), "rollout-2026-11-26T12-00-00-" + thread + ".jsonl");
  const otherLog = path.join(days.at(-1), "rollout-2026-11-26T12-00-01-" + other + ".jsonl");
  fs.mkdirSync(days.at(-1), { recursive: true });
  t.after(() => {
    for (const file of [log, otherLog]) if (fs.existsSync(file)) fs.unlinkSync(file);
    for (const directory of [...days].reverse()) fs.rmdirSync(directory);
    fs.rmdirSync(home);
  });
  const event = (payload) => JSON.stringify({ timestamp: "2026-11-26T12:00:00.000Z", ordinal: 1, type: "event_msg", payload });
  const usage = (total) => event({
    type: "token_count",
    info: {
      total_token_usage: { total_tokens: total, input_tokens: 900, output_tokens: 100, cached_input_tokens: 200 },
      last_token_usage: { total_tokens: 700, output_tokens: 70 },
      model_context_window: 4000,
    },
  });
  fs.writeFileSync(otherLog, "");
  fs.writeFileSync(log, [
    event({ type: "task_started", turn_id: "turn-a" }),
    JSON.stringify({ type: "response_item", payload: { secret: "fixture".repeat(125000) } }),
    usage(1000),
    JSON.stringify({ type: "token_usage_record", payload: { turn_id: "turn-a", turn_token_usage: { output_tokens: 72 } } }),
    event({ type: "task_complete", turn_id: "turn-a", duration_ms: 4000, last_agent_message: "discarded fixture text" }),
    usage(2000),
  ].join("\n"));

  const read = createUsageReader(home);
  assert.deepEqual(await read("../26"), { state: "missing", snapshot: null });
  assert.deepEqual(await read("00000000-0000-7000-8000-000000000003"), { state: "missing", snapshot: null });
  assert.deepEqual(await read(other), { state: "waiting", snapshot: null });
  const initial = await read(thread);
  assert.equal(initial.state, "ready");
  assert.deepEqual(initial.snapshot, {
    total: 1000, input: 900, output: 100, cached: 200, context: 700, capacity: 4000,
    history: [{ turn: createHash("sha256").update("turn-a").digest("hex").slice(0, 16), output: 72, seconds: 4 }],
  });
  fs.appendFileSync(log, "\n");
  fs.appendFileSync(otherLog, JSON.stringify({ type: "token_usage_record", payload: {
    thread_token_usage: { input_tokens: 400, output_tokens: 20, cached_input_tokens: 100, total_tokens: 420 },
  } }) + "\n");
  await wait(1800);
  const updated = (await read(thread)).snapshot;
  assert.equal(updated.total, 2000);
  assert.equal(updated.history.length, 1);
  assert.deepEqual(await read(other), {
    state: "ready",
    snapshot: { total: 420, input: 400, output: 20, cached: 100, context: null, capacity: null, history: [] },
  });
});
