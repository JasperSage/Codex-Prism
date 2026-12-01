"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { watchRenderer } = require("../native/launch.cjs");

function rendererExit(code, skin) {
  let exited = !skin;
  const messages = [];
  const app = { exited: () => exited, done: Promise.resolve(code) };
  const bridge = {
    readState: "null",
    scan: async () => [{}],
    evaluate: async () => { exited = true; return { skin }; },
    syncActivity: async () => {},
    syncUsage: async () => {},
  };
  const result = watchRenderer(app, bridge, message => messages.push(message), new AbortController().signal);
  return { result, messages };
}

test("Windows requests original Codex only when the host fails before Prism is ready", { skip: process.platform !== "win32" }, async () => {
  assert.equal(await rendererExit(0).result, 0);
  const failed = rendererExit(1);
  assert.equal(await failed.result, 3);
  assert.match(failed.messages.join("\n"), /during startup/);
});

test("Prism does not treat an exit from a ready window as a startup failure", async () => {
  await assert.rejects(rendererExit(1, "mounted").result, /Codex exited with code 1/);
  assert.equal(await rendererExit(0, "paused").result, 0);
});
