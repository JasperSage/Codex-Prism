"use strict";

const fs = require("node:fs");
const { createHash } = require("node:crypto");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { setTimeout: wait } = require("node:timers/promises");
const { launchStoreApp, launchMacApp } = require("./devtools.cjs");
const activityDirectory = require("../plugins/tideglass-activity/hooks/activity-directory.cjs");
const compatibility = require("./compatibility.json");
const installRenderer = require("./renderer.cjs");
const createOpticalField = require("./optics.cjs");
const createUsageView = require("./usage-view.cjs");
const createSceneRecipes = require("./scene-recipes.cjs");
const { createUsageReader } = require("./usage.cjs");
const { catalogs, createLocalizer } = require("./i18n.cjs");
const world = "tideglass-native-2026";
const binding = "tideglassNativeAction";
const mac = process.platform === "darwin";
const windows = process.platform === "win32";
const startupFailureExitCode = 3;

function isNativePage(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "app:" && parsed.hostname === "-" && parsed.pathname === "/index.html";
  } catch { return false; }
}

function getActivity(threads, directory = activityDirectory(), now = Date.now()) {
  const summary = { connected: false, phase: "idle", count: 0 };
  const scoped = new Map();
  if (!directory) return { summary, scoped };
  const matchingThreads = new Map();
  for (const thread of new Set(threads)) {
    if (typeof thread !== "string" || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(thread)) continue;
    const file = createHash("sha256").update(thread).digest("hex").slice(0, 24) + ".json";
    matchingThreads.set(file, thread);
  }
  let latest = 0;
  let attention = false;
  try {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (!entry.isFile() || !/^[a-f0-9]{24}\.json$/i.test(entry.name)) continue;
      const file = path.join(directory, entry.name);
      try {
        if (fs.statSync(file).size > 1024) continue;
        const item = JSON.parse(fs.readFileSync(file, "utf8"));
        if (!Number.isSafeInteger(item.at) || now < item.at - 5000 ||
            !["idle", "working", "attention", "stopped", "interrupted"].includes(item.phase)) continue;
        const age = now - item.at;
        const running = ["working", "attention"].includes(item.phase) && age <= 30 * 60 * 1000;
        summary.connected = true;
        if (running) {
          summary.count++;
          attention ||= item.phase === "attention";
        }
        if (age <= 18000 && item.at > latest) {
          latest = item.at;
          summary.phase = item.phase;
        }
        const thread = matchingThreads.get(entry.name);
        if (!thread) continue;
        const finished = item.completed ?? (item.phase === "stopped" ? { turn: item.turn, at: item.at } : null);
        const completed = finished && typeof finished.turn === "string" && /^[a-f0-9]{16}$/.test(finished.turn) &&
          Number.isSafeInteger(finished.at) && now - finished.at <= 2 * 86400000 && finished.at <= now + 5000
          ? { thread, turn: finished.turn, at: finished.at } : null;
        const turn = typeof item.turn === "string" && /^[a-f0-9]{16}$/.test(item.turn) ? item.turn : null;
        const current = running || age <= 18000 ? { thread, phase: item.phase, at: item.at, turn } : null;
        scoped.set(thread, { current, completed });
      } catch {}
    }
  } catch {}
  if (summary.count) summary.phase = attention ? "attention" : "working";
  return { summary, scoped };
}

function openAction(payload) {
  if (typeof payload !== "string" || payload.length > 3000) return;
  let action;
  try { action = JSON.parse(payload); } catch { return; }
  if (!action || typeof action !== "object") return;

  let uri;
  if (action.kind === "draft" && typeof action.text === "string") {
    const prompt = action.text.trim();
    if (!prompt || prompt.length > 360) return;
    uri = "codex://new?" + new URLSearchParams({ prompt }).toString();
  } else if (action.kind === "connect") {
    const marketplacePath = path.resolve(__dirname, "..", ".agents", "plugins", "marketplace.json");
    if (!fs.existsSync(marketplacePath)) return;
    uri = "codex://plugins/tideglass-activity?" + new URLSearchParams({ marketplacePath }).toString();
  }
  if (!uri) return;

  if (mac) {
    const processUri = spawn("/usr/bin/open", ["-b", compatibility.macOS.bundleId, uri], { stdio: "ignore" });
    processUri.on("error", () => {});
    return;
  }
  const systemPowerShell = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  const processUri = spawn(systemPowerShell, ["-NoProfile", "-NonInteractive", "-Command", "Start-Process -FilePath $env:TIDEGLASS_OPEN_URI"], {
    windowsHide: true,
    env: { ...process.env, TIDEGLASS_OPEN_URI: uri },
    stdio: "ignore",
  });
  processUri.on("error", () => {});
}

function rendererSource(options) {
  const skin = fs.readFileSync(path.join(__dirname, "skin.css"), "utf8");
  const companionCss = fs.readFileSync(path.join(__dirname, "companion.css"), "utf8");
  const companionHtml = fs.readFileSync(path.join(__dirname, "companion.html"), "utf8");
  return "(" + installRenderer.toString() + ")(" + JSON.stringify({ skin, companionCss, companionHtml, catalogs, ...options }) + "," +
    createOpticalField.toString() + "," + createUsageView.toString() + "," + createLocalizer.toString() + "," +
    createSceneRecipes.toString() + ");";
}

function createBridge(app, { smoke }) {
  const targets = new Map();
  const sessions = new Map();
  const source = rendererSource({ smoke, platform: process.platform, launchId: Date.now().toString(36) });
  const readUsage = smoke ? null : createUsageReader();
  const readState = "globalThis.__tideglassNative?.state()";
  const onEvent = app.onEvent(({ method, params, sessionId }) => {
    if (!params) return;
    if (method === "Target.detachedFromTarget") {
      const record = sessions.get(params.sessionId);
      if (record) targets.delete(record.targetId);
      sessions.delete(params.sessionId);
      return;
    }
    const record = sessions.get(sessionId);
    if (!record) return;
    if (method === "Page.frameNavigated" && !params.frame.parentId) {
      record.frameId = params.frame.id;
      record.native = isNativePage(params.frame.url);
      record.needsSync = record.native;
    }
    if (method === "Runtime.executionContextCreated" && params.context.name === world &&
        params.context.auxData?.frameId === record.frameId && record.native) {
      record.contextId = params.context.id;
      record.lastActivity = "";
      record.lastUsage = "";
    }
    if (method === "Runtime.executionContextsCleared" ||
        (method === "Runtime.executionContextDestroyed" && params.executionContextId === record.contextId)) {
      record.contextId = null;
      record.lastActivity = "";
      record.lastUsage = "";
      record.needsSync = record.native;
    }
    if (method === "Runtime.bindingCalled" && !smoke && record.contextId === params.executionContextId &&
        params.name === binding && record.native) openAction(params.payload);
  });

  async function evaluate(record, expression) {
    if (!record.native || !record.contextId) return undefined;
    const response = await app.call("Runtime.evaluate", {
      expression,
      contextId: record.contextId,
      returnByValue: true,
    }, record.sessionId);
    if (response.exceptionDetails) {
      const description = response.exceptionDetails.exception?.description || "";
      throw new Error("The renderer script raised " + (description.match(/^[\w ]{1,45}(?=:)/)?.[0] || "an error") + ".");
    }
    return response.result.value;
  }

  async function attach(target) {
    const { sessionId } = await app.call("Target.attachToTarget", { targetId: target.targetId, flatten: true });
    const record = { sessionId, targetId: target.targetId, contextId: null, native: false, needsSync: true, lastActivity: "", lastUsage: "" };
    sessions.set(sessionId, record);
    try {
      const command = (method, params) => app.call(method, params, sessionId);
      await command("Page.enable");
      await command("Runtime.enable");
      await command("Runtime.addBinding", { name: binding, executionContextName: world });
      const { identifier } = await command("Page.addScriptToEvaluateOnNewDocument", { source, worldName: world });
      record.script = identifier;
      await ensureCurrentWorld(record);
      targets.set(target.targetId, record);
      return record;
    } catch (error) {
      await clearRecord(record);
      throw error;
    }
  }

  async function ensureCurrentWorld(record) {
    const { frameTree } = await app.call("Page.getFrameTree", {}, record.sessionId);
    record.native = isNativePage(frameTree.frame.url);
    if (!record.native) {
      record.contextId = null;
      return;
    }
    record.frameId = frameTree.frame.id;
    const { executionContextId } = await app.call("Page.createIsolatedWorld", { frameId: record.frameId, worldName: world }, record.sessionId);
    record.contextId = executionContextId;
    await evaluate(record, source);
    record.lastActivity = "";
    record.lastUsage = "";
    record.needsSync = false;
  }

  async function scan() {
    const response = await app.call("Target.getTargets");
    for (const target of response.targetInfos) {
      if (target.type !== "page" || !isNativePage(target.url)) continue;
      const record = targets.get(target.targetId);
      if (!record) await attach(target);
      else if (record.needsSync || !record.contextId) await ensureCurrentWorld(record);
    }
    return [...targets.values()];
  }

  async function startup() {
    const deadline = Date.now() + 28500;
    let lastError;
    while (Date.now() < deadline) {
      try {
        const records = await scan();
        if (records.length) return records[0];
      } catch (error) { lastError = error; }
      if (app.exited()) throw lastError ?? new Error("Codex exited during startup.");
      await wait(480);
    }
    throw lastError ?? new Error("No supported Codex renderer appeared.");
  }

  async function syncActivity(records, readings) {
    const { summary, scoped } = getActivity(readings.map((state) => state?.thread));
    for (const [index, record] of records.entries()) {
      const payload = JSON.stringify({ ...summary, ...scoped.get(readings[index]?.thread) });
      if (record.lastActivity === payload || !record.contextId || !record.native) continue;
      await evaluate(record, "globalThis.__tideglassNative?.setActivity(" + payload + ")");
      record.lastActivity = payload;
    }
  }

  async function syncUsage(records, readings) {
    if (!readUsage) return;
    for (const [index, record] of records.entries()) {
      const request = readings[index]?.usage;
      if (!request?.thread) { record.lastUsage = ""; continue; }
      const contextId = record.contextId;
      if (!contextId || !record.native) continue;
      const payload = JSON.stringify({ ...request, ...await readUsage(request.thread) });
      if (record.contextId !== contextId || !record.native || record.lastUsage === payload) continue;
      await evaluate(record, "globalThis.__tideglassNative?.setUsage(" + payload + ")");
      if (record.contextId === contextId) record.lastUsage = payload;
    }
  }

  async function clearRecord(record) {
    const { sessionId } = record;
    if (record.script) {
      await app.call("Page.removeScriptToEvaluateOnNewDocument", { identifier: record.script }, sessionId, 1200).catch(() => {});
    }
    await evaluate(record, "(() => { globalThis.__tideglassNative?.destroy(); delete globalThis.tideglassNativeAction; })()").catch(() => {});
    await app.call("Runtime.removeBinding", { name: binding }, sessionId, 1200).catch(() => {});
    await app.call("Target.detachFromTarget", { sessionId }, undefined, 1200).catch(() => {});
    sessions.delete(sessionId);
    targets.delete(record.targetId);
  }

  async function dispose() {
    try {
      if (!app.exited()) await Promise.all([...sessions.values()].map(clearRecord));
    } finally {
      onEvent();
    }
  }

  return { startup, scan, readState, evaluate, syncActivity, syncUsage, dispose };
}

async function verifySceneTransfer({ app, sessionId, evaluate, activate, scratch, captureDownload }) {
  const downloads = fs.mkdtempSync(path.join(scratch, "prism-transfer-"));
  const exported = path.join(downloads, "codex-prism-scene.json");
  const imported = path.join(downloads, "import-scene.json");
  const read = expression => evaluate(`(() => {
    const panel = document.getElementById('tideglass-native-companion').shadowRoot;
    return (${expression});
  })()`);
  async function waitFor(check, message) {
    for (let i = 0; i < 70; i++) {
      const value = await check();
      if (value) return value;
      await wait(60);
    }
    throw new Error(message);
  }
  const savedSettings = () => read("['.geometry','.spectrum','.layout','.motion','.strength','.rim-strength'].map(selector => panel.querySelector(selector).value)");
  const saved = JSON.stringify(await savedSettings());
  if (!captureDownload) await app.call("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloads, eventsEnabled: true });
  const downloadEvents = [];
  const unbindDownload = app.onEvent(({ method, params }) => {
    if (method === "Browser.downloadWillBegin") downloadEvents.push("started");
    if (method === "Browser.downloadProgress") downloadEvents.push(params.state);
  });
  try {
    await activate(".recipe-export");
    if (captureDownload) {
      const content = await waitFor(() => captureDownload("codex-prism-scene.json", "application/json"), "The scene export did not generate JSON.");
      fs.writeFileSync(exported, content, "utf8");
    }
    await waitFor(() => fs.existsSync(exported), "The browser did not save the scene export.");
  } catch (error) {
    const state = await read("({ status: panel.querySelector('.recipe-status').textContent, visible: !panel.getElementById('tg-view-data').hidden, focused: document.hasFocus() })")
      .catch(() => null);
    throw new Error(error.message + " " + JSON.stringify({ ...state, downloadEvents }));
  } finally {
    unbindDownload();
  }
  const recipe = JSON.parse(fs.readFileSync(exported, "utf8"));
  const keys = ["geometry", "tone", "layout", "motion", "strength", "rim"];
  if (recipe.format !== "codex-prism-scene" || recipe.version !== 1 ||
      JSON.stringify(keys.map(key => String(recipe.settings[key]))) !== saved) {
    throw new Error("The downloaded scene does not match the saved settings.");
  }
  const tone = recipe.settings.tone === "mint" ? "amber" : "mint";
  fs.writeFileSync(imported, JSON.stringify({ ...recipe, settings: { ...recipe.settings, tone } }), "utf8");
  await app.call("Page.setInterceptFileChooserDialog", { enabled: true }, sessionId);
  let picker;
  const unsubscribe = app.onEvent(event => {
    if (event.sessionId === sessionId && event.method === "Page.fileChooserOpened") picker = event.params.backendNodeId;
  });
  try {
    await activate(".recipe-import");
    const backendNodeId = await waitFor(() => picker, "The scene import button did not open a file picker.");
    await app.call("DOM.setFileInputFiles", { files: [imported], backendNodeId }, sessionId);
    await waitFor(() => read("!panel.querySelector('.recipe-preview').hidden"), "The scene file did not produce a preview.");
    if (JSON.stringify(await savedSettings()) !== saved) throw new Error("Scene import changed the workspace before application.");
    await activate(".recipe-apply");
    await waitFor(() => read(`panel.querySelector('.spectrum').value === ${JSON.stringify(tone)}`), "The imported scene was not applied.");
    await activate(".data-undo");
    if (JSON.stringify(await savedSettings()) !== saved) throw new Error("Undo did not restore the exported scene.");
  } finally {
    unsubscribe();
    await app.call("Page.setInterceptFileChooserDialog", { enabled: false }, sessionId);
  }
  return downloads;
}

async function smokeTest(app, bridge, configuredLocale, report, shellOnly = false) {
  const record = await bridge.startup();
  const requireComposer = mac && !shellOnly;
  async function waitForMount(reloading = false) {
    let failure;
    const attempts = requireComposer && !reloading ? 340 : 24;
    if (requireComposer && !reloading) report("Waiting for the composer in the disposable profile. Sign in there if prompted, then open a local Codex thread.");
    for (let i = 0; i < attempts && !app.exited(); i++) {
      try {
        await bridge.scan();
        const result = await bridge.evaluate(record, "(() => { const style = getComputedStyle(document.documentElement); return { state: " + bridge.readState + ", previous: document.documentElement.hasAttribute('data-tg-old-document'), skin: document.documentElement.dataset.tideglass || '', surface: style.getPropertyValue('--color-surface').trim(), workspace: style.getPropertyValue('--tg-workspace').trim(), field: document.querySelector('[data-tg-field]') instanceof HTMLCanvasElement }; })()");
        if (result?.state?.mounted && (!requireComposer || result.state.hasComposer) && result.skin && result.workspace &&
            result.surface === result.workspace && result.field && (!reloading || !result.previous)) return result;
      } catch (error) { failure = error; }
      await wait(350);
    }
    if (failure) throw failure;
    if (requireComposer) throw new Error(reloading ? "The composer and skin did not remount after reload." : "No Codex composer appeared in the disposable profile.");
    throw new Error(reloading ? "The skin and companion did not remount after reload." : "The native renderer did not mount the skin and companion.");
  }
  await waitForMount();
  const languageUpdates = [
    ["en-GB", "en"], ["zh-Hans-CN", "zh-CN"], ["zh-Hant-HK", "zh-TW"],
    ["ja-JP", "ja"], ["ko-KR", "ko"], ["fr-FR", "en"],
  ];
  const readLanguage = "(() => { const dock = document.getElementById('tideglass-native-companion'); " +
    "if (!dock) return; const panel = dock.shadowRoot; return { host: document.documentElement.lang, locale: dock.lang, " +
    "labels: [...panel.querySelectorAll('[data-i18n]')].map(element => [element.dataset.i18n, element.textContent]), " +
    "scene: panel.querySelector('button[data-scene][aria-pressed=true]')?.dataset.scene, " +
    "geometry: panel.querySelector('.geometry').value, motion: panel.querySelector('.motion').value, " +
    "open: panel.querySelector('.handle').getAttribute('aria-label'), " +
    "placeholder: panel.querySelector('#tg-draft').placeholder, " +
    "pause: panel.querySelector('.toggle').textContent, phase: panel.querySelector('.phase').textContent }; })()";
  async function verifyLanguage(locale, hostMatches, description, scene = "review") {
    const messages = catalogs[locale];
    const expected = {
      open: messages["companion.open"], placeholder: messages["draft.placeholder"],
      pause: messages["effects.pause"], phase: messages["phase.disconnected"],
      scene, geometry: scene === "focus" ? "linear" : "facets", motion: scene === "focus" ? "still" : "live",
    };
    let translated;
    let mismatches = [];
    for (let i = 0; i < 40; i++) {
      translated = await bridge.evaluate(record, readLanguage);
      if (translated?.locale === locale && hostMatches(translated.host)) {
        mismatches = translated.labels.filter(([key, value]) => messages[key] !== value).map(([key]) => key);
        for (const [key, value] of Object.entries(expected)) if (translated[key] !== value) mismatches.push(key);
        if (translated.labels.length >= 30 && !mismatches.length) return translated.host;
      }
      await wait(180);
    }
    throw new Error("Native UI mismatch while checking " + description + ". " + JSON.stringify({
      host: translated?.host, locale: translated?.locale, labels: translated?.labels?.length, mismatches,
    }));
  }

  let configuredHost;
  if (configuredLocale) {
    const detector = createLocalizer(catalogs);
    configuredHost = await verifyLanguage(configuredLocale, (host) => {
      detector.setLocale(host);
      return detector.locale === configuredLocale && (configuredLocale !== "en" || /^en(?:-|$)/i.test(host));
    }, "the isolated Codex display preference " + configuredLocale);
  }
  const panelRoot = "document.getElementById('tideglass-native-companion').shadowRoot";
  if (await bridge.evaluate(record, "document.querySelector('#tideglass-native-usage')?.shadowRoot.querySelector('.usage-enabled').checked") !== true) {
    throw new Error("Local usage did not start enabled in the disposable profile.");
  }
  await bridge.evaluate(record, `(() => { const panel = ${panelRoot}; panel.querySelector('.handle').click();
    panel.getElementById('tg-tab-effects').click(); panel.querySelector('[data-scene=focus]').click(); })()`);
  for (const [host, locale] of languageUpdates) {
    await bridge.evaluate(record, "document.documentElement.lang = " + JSON.stringify(host));
    await verifyLanguage(locale, (current) => current === host, "the Codex language signal " + host, "focus");
  }
  await bridge.evaluate(record, `${panelRoot}.querySelector('.scene-undo').click()`);
  const [lastHost, lastLocale] = languageUpdates.at(-1);
  await verifyLanguage(lastLocale, (host) => host === lastHost, "undoing Focus to restore Review");
  await app.call("Page.bringToFront", {}, record.sessionId);
  await app.call("Emulation.setFocusEmulationEnabled", { enabled: true }, record.sessionId);
  const press = async (selector) => {
    const focused = await bridge.evaluate(record, `(() => {
      const panel = ${panelRoot};
      const control = panel.querySelector(${JSON.stringify(selector)});
      control.focus();
      return panel.activeElement === control;
    })()`);
    if (!focused) throw new Error("The native control could not receive keyboard focus: " + selector);
    const key = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 };
    await app.call("Input.dispatchKeyEvent", { ...key, type: "keyDown", text: "\r" }, record.sessionId);
    await app.call("Input.dispatchKeyEvent", { ...key, type: "keyUp" }, record.sessionId);
  };
  await press("#tg-tab-data");
  await verifySceneTransfer({
    app, sessionId: record.sessionId, evaluate: expression => bridge.evaluate(record, expression), activate: press, scratch: app.scratch,
  });
  await bridge.evaluate(record, "document.documentElement.setAttribute('data-tg-old-document', '1')");
  await app.call("Page.reload", {}, record.sessionId);
  const result = await waitForMount(true);
  const removed = await bridge.evaluate(record, "(() => { globalThis.__tideglassNative.destroy(); return !document.querySelector('#tideglass-native-companion, #tideglass-native-workbench, #tideglass-native-usage, [data-tg-readout], [data-tg-reserve], [data-tg-chrome]') && !document.documentElement.dataset.tideglass; })()");
  if (!removed) throw new Error("The native skin did not fully remove its runtime elements.");
  console.log(JSON.stringify({ nativeRenderer: "app://-/index.html", skin: result.skin, surface: result.surface,
    fieldMounted: true, companionMounted: true, reloaded: true, actualComposerPresent: result.state.hasComposer,
    scenes: ["focus", "review"], sceneFiles: ["export", "import", "apply", "undo"],
    languages: languageUpdates.map(([host, locale]) => host + " → " + locale),
    ...(configuredLocale && { configuredLocale, configuredHost }), fullyRemoved: true }));
}

function reportLaunch(logPath, message, failed = false) {
  if (failed) console.error(message);
  else console.log(message);
  if (!logPath) return;
  try { fs.appendFileSync(logPath, `${new Date().toISOString()} [renderer] ${message}\n`, { encoding: "utf8", mode: 0o600 }); }
  catch {}
}

async function watchRenderer(app, bridge, report, signal) {
  const readSkin = `(() => {
    const state = ${bridge.readState};
    const skin = !state?.active || !state.mounted ? "waiting" :
      !state.enabled ? "paused" : document.documentElement.dataset.tideglass ? "mounted" : "waiting";
    return { skin, thread: state?.enabled ? globalThis.__tideglassNative.localThread() : null,
      usage: globalThis.__tideglassNative?.usageRequest(), usageVisible: state?.usageVisible };
  })()`;
  let lastMessage;
  let mounted = false;
  let reportedUsage = false;
  while (!app.exited() && !signal.aborted) {
    let message;
    let failed = false;
    try {
      const records = await bridge.scan();
      const states = await Promise.all(records.map((record) => bridge.evaluate(record, readSkin)));
      if (!reportedUsage && states.some((state) => state?.usageVisible)) {
        report("Usage summary is displaying counts for the open local thread.");
        reportedUsage = true;
      }
      if (states.some((state) => state?.skin === "mounted")) {
        mounted = true;
        message = "Prism is active. Look for Ray in the Codex window.";
      } else if (states.some((state) => state?.skin === "paused")) {
        mounted = true;
        message = "Prism is paused. Open Ray to resume it.";
      } else {
        message = records.length ? "Connected to Codex. Waiting for the workspace." : "Startup pipe connected. Waiting for the Codex window.";
      }
      if (states.some((state) => state && state.skin !== "paused")) {
        await bridge.syncActivity(records, states).catch(() => {});
      }
      await bridge.syncUsage(records, states).catch(() => {});
    } catch (error) {
      if (app.exited()) break;
      failed = true;
      message = "Prism is retrying the connection. " + error.message;
    }
    if (message !== lastMessage) {
      report(message, failed);
      lastMessage = message;
    }
    await Promise.race([app.done, wait(1200, undefined, { signal }).catch((error) => {
      if (!signal.aborted) throw error;
    })]);
  }
  if (signal.aborted) return 0;
  const code = await app.done;
  if (code === 0 && (windows || mounted)) return 0;
  if (windows && !mounted) {
    report(`Codex exited during startup with code ${code ?? "unknown"}.`, true);
    return startupFailureExitCode;
  }
  if (!mounted) throw new Error("Codex closed before Prism could load.");
  throw new Error(`Codex exited with code ${code ?? "unknown"}.`);
}

async function probeHost(app, report) {
  const browser = await app.call("Browser.getVersion", {}, undefined, 12000);
  for (let i = 0; i < 24 && !app.exited(); i++) {
    const { targetInfos } = await app.call("Target.getTargets");
    if (targetInfos.some((target) => target.type === "page" && isNativePage(target.url))) {
      report(JSON.stringify({ transport: "inherited pipe", architecture: process.arch, product: browser.product, nativeRenderer: true }));
      return;
    }
    await wait(350);
  }
  throw new Error("The debug pipe answered, but no supported Codex renderer appeared.");
}

async function main(executable, { probe, smoke, shellOnly, smokeLocale, report }) {
  if (smokeLocale && !Object.hasOwn(catalogs, smokeLocale)) throw new Error("Unknown smoke test locale.");
  const launch = mac ? launchMacApp : launchStoreApp;
  const app = launch(executable, { isolated: smoke || probe, isolatedLocale: smokeLocale });
  if (windows && !smoke && !probe && app.pid && process.env.CODEX_PRISM_TASKBAR === "1") {
    console.log("PRISM_CODEX_PROCESS " + app.pid);
  }
  async function closeIsolated() {
    try { await app.endIsolated(); }
    catch (error) {
      report("Could not clean up the isolated Codex test: " + error.message, true);
      process.exitCode = 1;
    }
  }
  if (probe) {
    try { await probeHost(app, report); }
    finally { await closeIsolated(); }
    return;
  }
  const bridge = createBridge(app, { smoke });
  const stop = new AbortController();
  const onStop = () => stop.abort();
  if (mac && !smoke) process.once("SIGTERM", onStop);
  try {
    if (mac || smoke) await app.call("Browser.getVersion", {}, undefined, 12000);
    if (smoke) {
      await smokeTest(app, bridge, smokeLocale, report, shellOnly);
    } else {
      process.exitCode = await watchRenderer(app, bridge, report, stop.signal);
    }
  } finally {
    await bridge.dispose();
    if (smoke) await closeIsolated();
    else if (mac) {
      if (stop.signal.aborted && !app.exited()) {
        // Closing the inherited pipe also closes this Codex build. Keep it open after detaching.
        try { fs.writeSync(process.stdout.fd, "PRISM_OVERLAY_DETACHED\n"); } catch {}
        await app.done;
      }
      app.disconnect();
      process.off("SIGTERM", onStop);
    }
  }
}

if (require.main === module) {
  const [, , executable, option, locale] = process.argv;
  const shellOnly = mac && option === "--smoke-shell";
  const smoke = option === "--smoke" || shellOnly;
  const probe = mac && option === "--probe";
  const logPath = smoke || probe ? undefined : option;
  const report = (message, failed) => reportLaunch(logPath, message, failed);
  main(executable, { probe, smoke, shellOnly, smokeLocale: smoke ? locale : undefined, report }).catch((error) => { report(error.message, true); process.exitCode = 1; });
}
module.exports = { getActivity, rendererSource, verifySceneTransfer, watchRenderer };
