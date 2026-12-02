"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { StringDecoder } = require("node:string_decoder");
const { setTimeout: wait } = require("node:timers/promises");

const compatibility = require("./compatibility.json");
const supportedPackages = new Set(compatibility.versions.map((version) =>
  (compatibility.package + "_" + version + "_x64__" + compatibility.publisherId).toLowerCase()));

function connectPipe(child) {
  const requests = new Map();
  const listeners = new Set();
  const decoder = new StringDecoder("utf8");
  let nextId = 1;
  let buffer = "";
  let closed;

  function close(error) {
    if (closed) return;
    closed = error;
    for (const { fail } of requests.values()) fail(error);
  }

  child.once("error", close);
  child.once("exit", () => close(new Error("Codex exited.")));
  child.stdio[3].on("error", close);
  child.stdio[4].on("error", close);
  child.stdio[4].once("end", () => close(new Error("The debug pipe closed.")));
  child.stdio[4].on("data", (chunk) => {
    if (closed) return;
    buffer += decoder.write(chunk);
    for (let end; (end = buffer.indexOf("\0")) >= 0;) {
      const record = buffer.slice(0, end);
      buffer = buffer.slice(end + 1);
      let message;
      try { message = JSON.parse(record); }
      catch { close(new Error("Invalid response from the debug pipe.")); return; }
      const request = requests.get(message.id);
      if (request) {
        if (message.error) request.fail(new Error(request.method + " returned " + message.error.code));
        else request.finish(message.result);
      } else if (message.method) {
        for (const listener of listeners) listener(message);
      }
    }
    if (buffer.length > 8 * 1024 * 1024) close(new Error("Codex returned an oversized debug response."));
  });

  function call(method, params = {}, sessionId, timeout = 3200) {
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
  }
  function onEvent(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }
  function disconnect() {
    close(new Error("Prism disconnected from Codex."));
    listeners.clear();
    child.stdio[3].destroy();
    child.stdio[4].destroy();
  }
  return { call, onEvent, disconnect };
}

function assertStoreExecutable(file) {
  if (!file || !path.isAbsolute(file)) throw new Error("Missing the Microsoft Store Codex executable.");
  const folder = path.dirname(file);
  const packageFolder = path.dirname(folder);
  if (path.basename(file).toLowerCase() !== "chatgpt.exe" ||
      path.basename(folder).toLowerCase() !== "app" ||
      !supportedPackages.has(path.basename(packageFolder).toLowerCase()) ||
      path.basename(path.dirname(packageFolder)).toLowerCase() !== "windowsapps") {
    throw new Error("Supported Microsoft Store Codex versions: " + compatibility.versions.join(", "));
  }
}

function spawnHost(executable, { isolated = false, isolatedLocale } = {}) {
  const env = { ...process.env };
  delete env.CODEX_PRISM_TASKBAR;
  if (process.platform === "darwin") {
    env.CODEX_PRISM_NODE = process.execPath;
  } else {
    const pathKey = Object.keys(env).find((key) => key.toLowerCase() === "path") ?? "Path";
    env[pathKey] = [path.dirname(process.execPath), env[pathKey]].filter(Boolean).join(path.delimiter);
  }
  delete env.ELECTRON_RUN_AS_NODE;
  const args = ["--remote-debugging-pipe"];
  let scratch;
  if (isolated) {
    const locale = isolatedLocale ? new Intl.Locale(isolatedLocale).baseName : null;
    scratch = fs.mkdtempSync(path.join(os.tmpdir(), "tideglass-native-"));
    const profile = path.join(scratch, "electron-profile");
    const config = path.join(scratch, "codex-home");
    fs.mkdirSync(profile);
    fs.mkdirSync(config);
    if (locale) {
      fs.writeFileSync(path.join(config, "config.toml"), "[desktop]\nlocaleOverride = " + JSON.stringify(locale) + "\n", "utf8");
    }
    env.CODEX_ELECTRON_USER_DATA_PATH = profile;
    env.CODEX_HOME = config;
    for (const name of Object.keys(env)) {
      if (/^(OPENAI_API_KEY|CODEX_API_KEY|CHATGPT_AUTH_TOKEN|CODEX_AUTH_TOKEN|OPENAI_ACCESS_TOKEN|NODE_OPTIONS|CODEX_CLI_PATH|CODEX_EXEC_SERVER_URL)$/i.test(name)) delete env[name];
    }
    args.push("--user-data-dir=" + profile);
  }

  const child = spawn(executable, args, {
    cwd: path.dirname(executable),
    env,
    windowsHide: true,
    stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"],
  });
  let finished = false;
  const done = new Promise((resolve) => {
    child.once("exit", (code) => { finished = true; resolve(code); });
    child.once("error", () => { finished = true; resolve(1); });
  });
  const { call, onEvent, disconnect } = connectPipe(child);

  return {
    call,
    onEvent,
    done,
    pid: child.pid,
    scratch,
    exited: () => finished,
    disconnect() {
      disconnect();
      child.unref();
    },
    async endIsolated() {
      if (!isolated) throw new Error("Only an isolated test instance can be closed by the launcher.");
      if (!finished) await call("Browser.close", {}, undefined, 1000).catch(() => {});
      await Promise.race([done, wait(800)]);
      if (!finished && child.pid) child.kill();
      await Promise.race([done, wait(1500)]);
      disconnect();
      // The async removal handles read-only Git pack files created during Codex startup on Windows.
      if (finished) await fs.promises.rm(scratch, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
      else child.unref();
    },
  };
}

function launchStoreApp(executable, options) {
  assertStoreExecutable(executable);
  return spawnHost(executable, options);
}

function launchMacApp(executable, options) {
  // The AppKit entry point validates the bundle's signature and compatibility before spawning Node.
  if (!executable || !path.isAbsolute(executable) || !/\.app\/Contents\/MacOS\/[^/]+$/.test(executable)) {
    throw new Error("Missing the validated macOS Codex executable.");
  }
  return spawnHost(executable, options);
}

module.exports = { connectPipe, launchStoreApp, launchMacApp };
