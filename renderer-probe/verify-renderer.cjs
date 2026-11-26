"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { StringDecoder } = require("node:string_decoder");
const { setTimeout: wait } = require("node:timers/promises");

function connectPipe(child) {
  const requests = new Map();
  const decoder = new StringDecoder("utf8");
  let nextId = 1;
  let buffer = "";
  let closed;

  function close(error) {
    closed = error;
    for (const { fail } of requests.values()) fail(error);
  }

  child.once("error", close);
  child.once("exit", () => close(new Error("The isolated Codex process exited.")));
  child.stdio[3].on("error", close);
  child.stdio[4].on("error", close);
  child.stdio[4].on("data", (chunk) => {
    buffer += decoder.write(chunk);
    for (let end; (end = buffer.indexOf("\0")) >= 0;) {
      const record = buffer.slice(0, end);
      buffer = buffer.slice(end + 1);
      try {
        const message = JSON.parse(record);
        const request = requests.get(message.id);
        if (!request) continue;
        if (message.error) request.fail(new Error(request.method + " returned " + message.error.code));
        else request.finish(message.result);
      } catch {
        close(new Error("The debug pipe returned an invalid message."));
        return;
      }
    }
    if (buffer.length > 8 * 1024 * 1024) close(new Error("The debug pipe response is too large."));
  });

  return function call(method, params = {}, sessionId, timeout = 3000) {
    if (closed) return Promise.reject(closed);
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => fail(new Error(method + " timed out.")), timeout);
      function settle(callback, value) {
        if (!requests.delete(id)) return;
        clearTimeout(timer);
        callback(value);
      }
      function fail(error) {
        settle(reject, error);
      }
      requests.set(id, { method, fail, finish: (result) => settle(resolve, result) });
      const message = { id, method, params };
      if (sessionId) message.sessionId = sessionId;
      child.stdio[3].write(JSON.stringify(message) + "\0");
    });
  };
}

async function findNativeTarget(call) {
  const deadline = Date.now() + 27000;
  while (Date.now() < deadline) {
    const { targetInfos } = await call("Target.getTargets");
    const target = targetInfos.find((entry) => entry.type === "page" && entry.url.startsWith("app:"));
    if (target) return target.targetId;
    await wait(650);
  }
  throw new Error("The isolated Codex renderer did not expose an app: page.");
}

async function verifyStyle(call, sessionId) {
  const page = (method, params) => call(method, params, sessionId);
  await page("DOM.enable");
  await page("CSS.enable");
  const key = "--tideglass-native-verification";
  const marker = "renderer-overlay-works";
  const color = "rgb(15, 47, 54)";
  let lastFailure;
  for (let attempt = 0; attempt < 6; attempt++) {
    await wait(650);
    let styleSheetId;
    try {
      const tree = await page("Page.getFrameTree");
      if (!tree.frameTree.frame.url.startsWith("app:")) continue;
      const { root } = await page("DOM.getDocument", { depth: 1 });
      const { nodeId } = await page("DOM.querySelector", { nodeId: root.nodeId, selector: "html" });
      if (!nodeId) continue;
      const readStyle = async () => {
        const { computedStyle } = await page("CSS.getComputedStyleForNode", { nodeId });
        const read = (name) => computedStyle.find((entry) => entry.name === name)?.value.trim() ?? null;
        return { marker: read(key), background: read("background-color") };
      };
      const before = await readStyle();
      ({ styleSheetId } = await page("CSS.createStyleSheet", { frameId: tree.frameTree.frame.id }));
      await page("CSS.setStyleSheetText", {
        styleSheetId,
        text: "html { " + key + ": " + marker + "; background-color: " + color + " !important; }",
      });
      const covered = await readStyle();
      await page("CSS.setStyleSheetText", { styleSheetId, text: "" });
      styleSheetId = undefined;
      const after = await readStyle();
      if (covered.marker !== marker || covered.background !== color ||
          covered.background === before.background ||
          after.marker !== before.marker || after.background !== before.background) {
        throw new Error("The computed style did not demonstrate a reversible change.");
      }
      return { before: before.background, covered: covered.background, restored: after.background };
    } catch (error) {
      lastFailure = error;
    } finally {
      if (styleSheetId) {
        await page("CSS.setStyleSheetText", { styleSheetId, text: "" }).catch(() => {});
      }
    }
  }
  throw lastFailure ?? new Error("The native document was not ready for style verification.");
}

async function main() {
  const executable = process.argv[2];
  if (!executable || !path.isAbsolute(executable) || path.basename(executable).toLowerCase() !== "chatgpt.exe") {
    throw new Error("Run Verify-Renderer.ps1 to locate the Microsoft Store Codex executable.");
  }
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "tideglass-codex-renderer-probe-"));
  const profile = path.join(scratch, "electron-profile");
  const codexScratch = path.join(scratch, "codex-home");
  fs.mkdirSync(profile);
  fs.mkdirSync(codexScratch);
  const env = { ...process.env, CODEX_ELECTRON_USER_DATA_PATH: profile, CODEX_HOME: codexScratch };
  for (const name of Object.keys(env)) {
    if (/^(OPENAI_API_KEY|CODEX_API_KEY|CHATGPT_AUTH_TOKEN|CODEX_AUTH_TOKEN|OPENAI_ACCESS_TOKEN|ELECTRON_RUN_AS_NODE|NODE_OPTIONS)$/i.test(name)) {
      delete env[name];
    }
  }
  const child = spawn(executable, ["--user-data-dir=" + profile, "--remote-debugging-pipe"], {
    cwd: path.dirname(executable),
    env,
    windowsHide: true,
    stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"],
  });
  let exited = false;
  const done = new Promise((resolve) => {
    child.once("exit", () => { exited = true; resolve(); });
    child.once("error", () => { exited = true; resolve(); });
  });
  const call = connectPipe(child);
  try {
    const { product } = await call("Browser.getVersion", {}, undefined, 12000);
    const targetId = await findNativeTarget(call);
    const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true });
    const result = await verifyStyle(call, sessionId);
    console.log(JSON.stringify({ product, nativeTarget: "app:", ...result }));
  } finally {
    if (!exited) await call("Browser.close", {}, undefined, 1200).catch(() => {});
    await Promise.race([done, wait(800)]);
    if (!exited && child.pid) child.kill();
    child.stdio[3].destroy();
    child.stdio[4].destroy();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
