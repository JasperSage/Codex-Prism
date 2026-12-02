"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { setTimeout: wait } = require("node:timers/promises");
const { connectPipe } = require("../native/devtools.cjs");
const { catalogs } = require("../native/i18n.cjs");
const { rendererSource, verifySceneTransfer } = require("../native/launch.cjs");

async function run(browserPath, outputDir, mac, captureDownloads) {
  const fixture = fs.readFileSync(path.join(__dirname, "fixture.html"));
  const server = http.createServer((request, response) => {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(fixture);
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const port = server.address().port;
  const temp = fs.realpathSync(os.tmpdir());
  const profile = fs.mkdtempSync(path.join(temp, "prism-preview-"));
  const browser = spawn(browserPath, [
    "--headless=new", "--no-first-run", "--disable-background-networking", "--disable-gpu",
    "--user-data-dir=" + profile, "--remote-debugging-pipe",
  ], { windowsHide: true, stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
  let exited = false;
  const done = new Promise((resolve) => {
    browser.once("exit", () => { exited = true; resolve(); });
    browser.once("error", () => { exited = true; resolve(); });
  });
  const app = connectPipe(browser);
  const { call } = app;
  const thread = "00000000-0000-7000-8000-000000000001";
  const otherThread = "00000000-0000-7000-8000-000000000002";
  const turnId = "00000000-0000-7000-8000-000000000003";
  const baselineId = "00000000-0000-7000-8000-000000000004";
  const turn = createHash("sha256").update(turnId).digest("hex").slice(0, 16);
  const baseline = createHash("sha256").update(baselineId).digest("hex").slice(0, 16);
  const snapshot = {
    total: 183462, input: 171228, output: 12234, cached: 81612, context: 64860, capacity: 150000,
    history: [
      { output: 234, seconds: 16 }, { output: 1190, seconds: 38 }, { output: 621, seconds: 21 },
      { output: 915, seconds: 32 }, { output: 448, seconds: 29 }, { output: 757, seconds: 33 },
      { output: 610, seconds: 26, turn: baseline }, { output: 1110, seconds: 22.4, turn },
    ],
  };
  try {
    await call("Browser.getVersion", {}, undefined, 30000);
    const { targetId } = await call("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true });
    const cmd = (method, params) => call(method, params, sessionId, 7000);
    const evaluate = async (expression) => {
      const prefix = 'const s=document.getElementById("tideglass-native-companion")?.shadowRoot;const u=document.getElementById("tideglass-native-usage")?.shadowRoot;const a=globalThis.__tideglassNative;';
      let response;
      try {
        response = await cmd("Runtime.evaluate", {
          expression: "(() => {" + prefix + "return (" + expression + ");})()",
          returnByValue: true,
        });
      } catch (error) {
        throw new Error("Fixture expression failed: " + expression.replace(/\s+/g, " ").slice(0, 110) + ". " + error.message, { cause: error });
      }
      if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || "Fixture evaluation failed");
      return response.result.value;
    };
    const until = async (expression) => {
      for (let attempt = 0; attempt < 30; attempt++) {
        if (await evaluate(expression)) return;
        await wait(60);
      }
      const page = await evaluate(`({
        url: location.href, ready: document.readyState, visibility: document.visibilityState,
        focused: document.hasFocus(), reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
        mounted: a?.state().mounted, introDuration: globalThis.prismPreviewIntroDuration,
      })`);
      throw new Error("Timed out waiting for " + expression + " " + JSON.stringify(page));
    };
    async function click(selector, root = "s") {
      if (root === "s" && selector !== ".handle") await until("s.querySelector('.panel').getAnimations({ subtree: true }).length === 0");
      if (root === "u") await until("u.querySelector('.usage').getAnimations().length === 0");
      const control = root + ".querySelector(" + JSON.stringify(selector) + ")";
      const point = await evaluate(`(() => {
        const el = ${control};
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
        const rect = el.getBoundingClientRect();
        const x = rect.x + rect.width / 2;
        const y = rect.y + rect.height / 2;
        const hit = el.getRootNode().elementFromPoint(x, y);
        return { x, y, hit: el.contains(hit), received: hit?.className, tag: hit?.tagName };
      })()`);
      assert.ok(point.hit, selector + " is covered: " + JSON.stringify(point));
      const { x, y } = point;
      await cmd("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, x, y });
      await cmd("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", clickCount: 1, x, y });
    }
    async function openUsage() {
      await until("document.querySelector('[data-tg-readout]')?.hidden === false");
      if (await evaluate("u.querySelector('.usage').hidden")) {
        await click("[data-tg-readout]", "document");
      }
      await until("!u.querySelector('.usage').hidden && s.querySelector('.panel').hidden");
    }
    async function openRayTab(selector) {
      if (await evaluate("s.querySelector('.handle').getAttribute('aria-expanded') === 'false'")) {
        await click(".handle");
      }
      await click(selector);
      await until("s.querySelector('.panel').getAnimations({ subtree: true }).length === 0");
    }
    const change = (selector, value, event = "change", root = "s") => evaluate(`(() => {
      const control = ${root}.querySelector(${JSON.stringify(selector)});
      control.value = ${JSON.stringify(value)};
      control.dispatchEvent(new Event(${JSON.stringify(event)}));
    })()`);
    const dropScene = (scene, name) => evaluate(`(() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([${JSON.stringify(scene)}], ${JSON.stringify(name)}, { type: "application/json" }));
      return !s.querySelector('.recipe-drop').dispatchEvent(new DragEvent('drop', { dataTransfer: transfer, cancelable: true }));
    })()`);
    const captureDownload = captureDownloads ? async (name, type) => {
      const url = await evaluate("globalThis.prismDownloadRequests.get(" + JSON.stringify(name) + ")");
      if (!url) return null;
      const prefix = "data:" + type + ",";
      assert.ok(url.startsWith(prefix), "Unexpected download type for " + name);
      return decodeURIComponent(url.slice(prefix.length));
    } : undefined;
    const task = (phase, taskThread = thread, completed) => {
      const at = Date.now();
      return evaluate("a.setActivity(" + JSON.stringify({
        connected: true, phase, count: phase === "working" || phase === "attention" ? 1 : 0,
        current: phase === "idle" ? null : { thread: taskThread, phase, at },
        completed: completed ? { thread: taskThread, turn: completed, at } : null,
      }) + ")");
    };
    const resize = (width, height, deviceScaleFactor = mac ? 2 : 1) =>
      cmd("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false });
    async function assertPanelAnchor() {
      const anchor = await evaluate(`(() => {
        const handle = s.querySelector('.handle').getBoundingClientRect();
        const panel = s.querySelector('.panel');
        return [parseFloat(getComputedStyle(panel).transformOrigin), handle.left + handle.width / 2 - panel.getBoundingClientRect().left];
      })()`);
      assert.ok(Math.abs(anchor[0] - anchor[1]) <= 1, "The panel animation should originate from Ray");
    }
    async function capture(name) {
      if (!outputDir) return;
      assert.equal(await evaluate("document.documentElement.lang"), "en");
      assert.equal(await evaluate("a.state().locale"), "en");
      const containsCjk = await evaluate("/[\\u3000-\\u30ff\\u3400-\\u9fff\\uac00-\\ud7af]/u.test(document.body.textContent + s.textContent + u.textContent + (document.querySelector('[data-tg-studio]')?.shadowRoot.textContent || ''))");
      assert.equal(containsCjk, false, "Product screenshots use English throughout");
      const { data } = await cmd("Page.captureScreenshot", { format: "png", fromSurface: true });
      fs.mkdirSync(outputDir, { recursive: true });
      fs.writeFileSync(path.join(outputDir, name), Buffer.from(data, "base64"));
    }

    async function switchLanguage(host, locale) {
      await evaluate("document.documentElement.lang = " + JSON.stringify(host));
      await until("a.state().locale === " + JSON.stringify(locale));
      const labels = await evaluate("[u.querySelector('#tg-usage-title').textContent, s.querySelector('.geometry option').textContent, s.querySelector('.handle').getAttribute('aria-label')]");
      const catalog = catalogs[locale];
      assert.deepEqual(labels, [catalog["tab.usage"], catalog["effects.facets"], catalog["companion.open"]]);
      assert.deepEqual(await evaluate("Array.from(s.querySelectorAll('.scenes [data-i18n]'), el => el.textContent)"),
        ["title", "custom", "undo", "focus", "review", "showcase"].map(key => catalog["scene." + key]));
      assert.equal(await evaluate("s.querySelector('.scene-undo').getAttribute('aria-label')"), catalog["scene.undoLabel"]);
      assert.equal(await evaluate("s.querySelector('.scene-rules summary span').textContent"), catalog["rules.title"]);
      assert.deepEqual(await evaluate("['#tg-tab-data','.recipe-import','.recipe-export'].map(selector => s.querySelector(selector).textContent).concat(['.usage-export','#tg-compare-title'].map(selector => u.querySelector(selector).textContent))"),
        ["tab.data", "data.import", "data.export", "data.exportUsage", "compare.title"].map(key => catalog[key]));
      assert.equal(await evaluate("s.querySelector('.recap-jump').textContent"), catalog["recap.jump"]);
      if (mac) {
        assert.deepEqual(await evaluate("Array.from(s.querySelector('.motion').options, option => option.textContent)"),
          [catalog["effects.gentle"], catalog["effects.enhanced"], catalog["effects.still"]]);
      }
    }

    await resize(1536, 864);
    await cmd("Page.enable");
    await cmd("Page.bringToFront");
    await cmd("Emulation.setFocusEmulationEnabled", { enabled: true });
    await cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    const captureTime = outputDir ? (mac ? 180 : 320) : null;
    const observeEntrance = `new MutationObserver((records, observer) => {
      const intro = document.querySelector('[data-tg-intro]');
      const animation = intro?.getAnimations()[0];
      if (!animation) return;
      globalThis.prismPreviewIntroDuration = animation.effect.getTiming().duration;
      if (${JSON.stringify(captureTime)} !== null) {
        for (const item of intro.getAnimations({ subtree: true })) {
          item.pause();
          item.currentTime = ${JSON.stringify(captureTime)};
        }
      }
      observer.disconnect();
    }).observe(document, { childList: true, attributes: true, attributeFilter: ['hidden'], subtree: true });`;
    const { identifier } = await cmd("Page.addScriptToEvaluateOnNewDocument", {
      source: `if (!sessionStorage.getItem('prism-test-migration')) {
        localStorage.setItem('tideglass-native-usage', 'false');
        sessionStorage.setItem('prism-test-migration', '1');
      }\n` + rendererSource({ fixture: true, platform: mac ? "darwin" : "win32", launchId: "preview" }) + "\n" + observeEntrance,
    });
    await cmd("Page.navigate", { url: "http://127.0.0.1:" + port + "/#/local/" + thread });
    await until("a?.state().mounted && typeof globalThis.prismPreviewIntroDuration === 'number'");
    assert.equal(await evaluate("globalThis.prismPreviewIntroDuration"), mac ? 480 : 1180);
    if (mac) {
      assert.equal(await evaluate("s.querySelector('.handle canvas').width"), 224);
    }
    if (outputDir) {
      await capture("startup.png");
      await evaluate(`document.querySelector('[data-tg-intro]').getAnimations({ subtree: true }).forEach(animation => animation.play())`);
    }
    await until("document.querySelector('[data-tg-intro]').hidden");
    const request = await evaluate("a.usageRequest()");
    assert.equal(request.thread, thread);
    assert.equal(await evaluate("u.querySelector('.usage-enabled').checked"), true);
    await evaluate("location.hash = " + JSON.stringify("/local/" + otherThread));
    await until("a.usageRequest()?.thread === " + JSON.stringify(otherThread));
    await until("document.querySelectorAll('[data-tg-particle]').length === 3");
    assert.match(await evaluate("document.querySelector('[data-tg-particle][data-number]').textContent"), /^\d$/);
    await evaluate("location.hash = " + JSON.stringify("/local/" + thread));
    await until("a.usageRequest()?.thread === " + JSON.stringify(thread));
    await wait(650);
    await evaluate(`(() => {
      history.pushState(null, "", "#/settings/profile");
      const section = document.createElement("section");
      section.setAttribute("data-settings-panel-slug", "profile");
      section.innerHTML = '<h2>Profile</h2><div role="tablist"><button role="tab" aria-selected="false">Preferences</button></div>';
      document.querySelector("[data-app-shell-main-surface]").append(section);
    })()`);
    await until("!document.querySelector('[data-tg-readout]') && document.querySelectorAll('[data-tg-particle]').length === 3");
    await until("!document.querySelector('[data-tg-particle]')");
    await evaluate("document.querySelector('[role=tab][aria-selected=false]').setAttribute('aria-selected', 'true')");
    await until("document.querySelectorAll('[data-tg-particle]').length === 3");
    await evaluate(`(() => {
      document.querySelector("[data-settings-panel-slug]").remove();
      history.pushState(null, "", "#/local/" + ${JSON.stringify(thread)});
    })()`);
    await until("document.querySelector('[data-tg-readout]')?.hidden === false && a.usageRequest()?.thread === " + JSON.stringify(thread));
    const currentRequest = await evaluate("a.usageRequest()");
    Object.assign(request, currentRequest);
    await evaluate("a.setUsage(" + JSON.stringify({ ...request, snapshot }) + ")");
    await until("s.querySelector('.panel').hidden && document.querySelector('[data-tg-readout]')?.hidden === false");
    await evaluate('a.setActivity({phase:"working",connected:true,count:1})');
    await click(".handle");
    if (mac) {
      assert.equal(await evaluate("s.querySelector('.panel').getAnimations().length"), 1);
      await until("s.querySelector('.panel').getAnimations().length === 0");
      await assertPanelAnchor();
    }
    await openUsage();
    await until("u.querySelector('.usage').getAnimations().length === 0");
    assert.equal(await evaluate("s.querySelector('#tg-usage-title')"), null);
    assert.equal(await evaluate("u.activeElement === u.querySelector('.usage-close')"), true);
    assert.equal(await evaluate("u.querySelectorAll('.turn-bars button').length"), 8);
    assert.equal(await evaluate('u.querySelector("[data-reading=context]").textContent'), "43%");
    assert.equal(await evaluate("document.querySelector('[data-tg-readout]').getBoundingClientRect().bottom <= document.querySelector('[data-codex-composer-root]').getBoundingClientRect().top"), true);
    assert.equal(await evaluate("u.querySelector('.usage').getBoundingClientRect().bottom < document.querySelector('[data-tg-readout]').getBoundingClientRect().top"), true);
    await capture("usage.png");
    await click(".turn-bars button", "u");
    assert.equal(await evaluate('u.querySelector(".turn-detail").textContent.startsWith("234")'), true);
    for (const [host, locale] of [["zh-CN", "zh-CN"], ["zh-HK", "zh-TW"], ["ja", "ja"], ["ko", "ko"], ["es-MX", "en"], ["en", "en"]]) {
      await switchLanguage(host, locale);
      const messages = catalogs[locale];
      const content = await evaluate("[s.querySelector('.phase').textContent, document.querySelector('[data-metric=context]').textContent, u.querySelector('.turn-bars [data-selected]').getAttribute('aria-label')]");
      assert.deepEqual(content, [
        messages["phase.working"].replace("{count}", "1"),
        messages["usage.footerContext"].replace("{percent}", "43%"),
        messages["usage.turnLabel"].replace("{index}", "1").replace("{value}", messages["usage.turnValue"].replace("{output}", "234").replace("{speed}", "14.6")),
      ]);
      assert.equal(await evaluate("u.querySelector('.usage-enabled').checked && !u.querySelector('.usage').hidden"), true);
    }
    if (mac) {
      await evaluate("u.querySelector('.turn-bars button').focus()");
      const updated = { ...snapshot, history: [...snapshot.history, { output: 900, seconds: 20 }] };
      await evaluate("a.setUsage(" + JSON.stringify({ ...request, snapshot: updated }) + ")");
      assert.equal(await evaluate("u.querySelector('.turn-bars button:last-child .bar-fill').getAnimations().length"), 1);
      assert.equal(await evaluate("u.activeElement === u.querySelector('.turn-bars button')"), true);
      await evaluate("location.hash = " + JSON.stringify("/local/" + otherThread));
      await until("a.usageRequest()?.thread === " + JSON.stringify(otherThread));
      await evaluate("a.setUsage(" + JSON.stringify({ ...request, snapshot }) + ")");
      await until("u.querySelectorAll('.turn-bars button').length === 0");
    }
    await click(".usage-close", "u");
    assert.ok(await evaluate("document.activeElement.matches('[data-tg-readout]')"));
    await evaluate("document.querySelector('[data-codex-composer-root]').hidden = true");
    await until(`(() => {
      const rect = document.querySelector("[data-tg-readout]")?.getBoundingClientRect();
      return rect && rect.top < 110 && rect.width > 0;
    })()`);
    await openUsage();
    assert.ok(await evaluate("u.querySelector('.usage').getBoundingClientRect().top > document.querySelector('[data-tg-readout]').getBoundingClientRect().bottom"));
    await evaluate("document.querySelector('[data-codex-composer-root]').hidden = false");
    await click(".usage-enabled", "u");
    await until("a.usageRequest() === null && document.querySelector('[data-tg-readout]')?.textContent.includes('Off')");
    await openRayTab("#tg-tab-effects");
    const selectedScene = () => evaluate("s.querySelector('.scene-choices [aria-pressed=true]')?.dataset.scene ?? null");
    assert.equal(await selectedScene(), "review");
    await click(".entrance-enabled");
    await evaluate("s.querySelector('[data-scene=focus]').focus()");
    assert.equal(await evaluate("s.activeElement?.dataset.scene"), "focus");
    await cmd("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", text: "\r", windowsVirtualKeyCode: 13 });
    await cmd("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
    assert.equal(await selectedScene(), "focus");
    await until("document.documentElement.dataset.tgGeometry === 'linear' && !a.state().workbench && s.querySelector('.preview-entry').disabled");
    assert.equal(await evaluate("s.querySelector('.strength').value"), "16");
    await click("[data-scene=review]");
    await until("a.state().workbench && document.documentElement.dataset.tgSpectrum === 'ice' && !s.querySelector('.preview-entry').disabled");
    assert.equal(await evaluate("!s.querySelector('.entrance-enabled').checked && !u.querySelector('.usage-enabled').checked && a.usageRequest() === null"), true);
    await evaluate("(() => {const el=s.querySelector('.strength');el.value=0;el.dispatchEvent(new Event('input'));})()");
    await until("!a.state().optics.active");
    assert.equal(await selectedScene(), null);
    assert.equal(await evaluate("s.querySelector('.scene-custom').hidden"), false);
    await evaluate("(() => {const el=s.querySelector('.rim-strength');el.value=14;el.dispatchEvent(new Event('input'));})()");
    await until("parseFloat(document.querySelector('[data-tg-rim]').style.getPropertyValue('--tg-rim-power')) < .15");
    assert.equal(await evaluate("s.querySelector('.scene-undo').hidden"), true);
    const effectsValues = () => evaluate("['.spectrum','.layout','.motion','.geometry','.strength','.rim-strength'].map(selector => s.querySelector(selector).value)");
    const manualSettings = await effectsValues();
    await click("[data-scene=showcase]");
    await click("[data-scene=showcase]");
    await click(".entrance-enabled");
    assert.equal(await evaluate("!s.querySelector('.scene-undo').hidden"), true);
    await click(".scene-undo");
    assert.deepEqual(await effectsValues(), manualSettings);
    assert.equal(await evaluate("s.querySelector('.entrance-enabled').checked && !u.querySelector('.usage-enabled').checked && s.querySelector('.scene-undo').hidden"), true);
    await click(".reset-effects");
    await until("a.state().optics.active && document.documentElement.style.getPropertyValue('--tg-field-level') === '72%'");
    assert.equal(await selectedScene(), "review");

    await evaluate("location.hash = " + JSON.stringify("/local/" + thread));
    await click(".scene-rules summary");
    await change("#tg-rule-working", "focus");
    await change("#tg-rule-attention", "showcase");
    await change("#tg-rule-stopped", "review");
    await click('[data-rule-phase="working"] .rule-preview');
    await until("document.documentElement.dataset.tgGeometry === 'linear' && a.state().workbench");
    assert.equal(await selectedScene(), "review");
    assert.equal(await evaluate("s.querySelector('.rule-state').textContent"), "Previewing Focus");
    await click('[data-rule-phase="working"] .rule-preview');
    await until("document.documentElement.dataset.tgGeometry === 'facets'");
    await task("working", otherThread);
    assert.equal(await evaluate("s.querySelector('.rule-summary').textContent"), "");
    await task("working");
    await until("document.documentElement.dataset.tgGeometry === 'linear'");
    await task("attention");
    await until("document.documentElement.dataset.tgSpectrum === 'amber' && a.state().workbench");
    assert.equal(await evaluate("JSON.parse(localStorage.getItem('tideglass-native-optics')).tone"), "ice");
    if (outputDir) {
      await resize(1536, 940);
      await until("innerHeight === 940");
      await evaluate(`(() => {
        const handle = s.querySelector('.handle');
        for (let i = 0; i < 4; i++) handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true }));
      })()`);
      await evaluate("s.querySelector('.panel').scrollTop = 0");
      await capture("live-scenes.png");
      await resize(1536, 864);
    }
    await cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await until("s.querySelector('.preview-entry').disabled && a.state().animations === 0");
    assert.equal(await evaluate("document.documentElement.dataset.tgSpectrum"), "amber");
    await cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    await change(".geometry", "facets");
    await until("document.documentElement.dataset.tgSpectrum === 'ice'");
    assert.equal(await evaluate("s.querySelector('.rule-state').textContent"), "Manual lighting for this stage.");
    await task("working");
    await until("document.documentElement.dataset.tgGeometry === 'linear'");
    await evaluate("location.hash = " + JSON.stringify("/local/" + otherThread));
    await until("document.documentElement.dataset.tgGeometry === 'facets'");
    await evaluate("location.hash = " + JSON.stringify("/local/" + thread));
    await task("idle");
    await click(".scene-rules summary");

    await evaluate("s.getElementById('tg-tab-effects').focus()");
    for (const type of ["keyDown", "keyUp"]) {
      await cmd("Input.dispatchKeyEvent", { type, key: "End", code: "End", windowsVirtualKeyCode: 35 });
    }
    await until("s.activeElement === s.getElementById('tg-tab-data') && !s.getElementById('tg-view-data').hidden && !s.getElementById('tg-view-data').getAnimations().length");
    assert.ok(await evaluate("u.querySelector('.usage-export').disabled && !s.querySelector('.usage-export')"));
    if (captureDownloads) {
      await evaluate(`(() => {
        globalThis.prismDownloadRequests = new Map();
        const onDownload = (event) => {
          const link = event.target.closest('a[download]');
          if (!link || !['codex-prism-scene.json','codex-prism-usage.csv'].includes(link.download)) return;
          event.preventDefault();
          globalThis.prismDownloadRequests.set(link.download, link.href);
        };
        s.addEventListener('click', onDownload);
        u.addEventListener('click', onDownload);
      })()`);
    }
    const downloads = await verifySceneTransfer({ app, sessionId, evaluate, activate: click, scratch: profile, captureDownload });
    await evaluate("Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject() } })");
    await click(".recipe-copy");
    const share = JSON.parse(await evaluate("s.getElementById('tg-scene-recipe').value"));
    assert.deepEqual(share, { format: "codex-prism-scene", version: 1, settings: {
      geometry: "facets", tone: "ice", layout: "studio", motion: "live", strength: 72, rim: 68,
    } });
    await until("s.querySelector('.recipe-status').textContent === 'Recipe selected. Use your copy shortcut.'");
    await change("#tg-scene-recipe", JSON.stringify({ ...share, command: "unexpected" }), "input");
    await click(".recipe-check");
    assert.equal(await evaluate("s.getElementById('tg-scene-recipe').getAttribute('aria-invalid')"), "true");
    const custom = { ...share, settings: { ...share.settings, tone: "mint", strength: 48 } };
    await change("#tg-scene-recipe", JSON.stringify(custom), "input");
    await click(".recipe-check");
    assert.equal(await evaluate("s.querySelector('.recipe-preview').hidden"), false);
    assert.equal(await selectedScene(), "review");
    await click(".recipe-apply");
    await until("document.documentElement.dataset.tgSpectrum === 'mint'");
    assert.equal(await selectedScene(), null);
    await click(".data-undo");
    assert.equal(await selectedScene(), "review");
    await click(".recipe-paste summary");
    assert.ok(await dropScene("x".repeat(2049), "large-scene.json"));
    await until("s.querySelector('.recipe-preview').hidden && s.querySelector('.recipe-status').textContent === 'Enter a valid Prism scene recipe.'");
    assert.ok(await dropScene(JSON.stringify(custom), "shared-scene.JSON"));
    await until("!s.querySelector('.recipe-preview').hidden && s.activeElement === s.querySelector('.recipe-apply')");
    assert.equal(await selectedScene(), "review");
    await click(".recipe-apply");
    await click(".data-undo");

    await evaluate(`(() => {
      const prompt = document.querySelector('[data-user-message-bubble]');
      prompt.dataset.localConversationUserAnchor = 'true';
      prompt.parentElement.dataset.turnKey = ${JSON.stringify(turnId)};
      prompt.scrollIntoView = () => { document.body.dataset.prismJumped = 'true'; };
      const group = document.createElement('div');
      group.id = 'prism-baseline';
      group.dataset.contentSearchTurnKey = ${JSON.stringify(baselineId)};
      const question = document.createElement('p');
      question.dataset.localConversationUserAnchor = 'true';
      question.dataset.userMessageBubble = '';
      question.textContent = 'Report invalid rows in the import summary.';
      question.scrollIntoView = () => { document.body.dataset.prismJumped = 'baseline'; };
      group.append(question);
      prompt.before(group);
    })()`);
    await task("stopped", thread, turn);
    await openRayTab("#tg-tab-chat");
    await until("!s.querySelector('.task-recap').hidden && !s.querySelector('.recap-jump').disabled");
    await until("s.querySelector('.panel').getAnimations().length === 0 && s.querySelector('#tg-view-chat').getAnimations().length === 0");
    assert.equal(await evaluate("s.querySelector('.recap-metrics').hidden"), true);
    await click(".recap-jump");
    await until("document.body.dataset.prismJumped === 'true'");
    await openUsage();
    await click(".usage-enabled", "u");
    const recapRequest = await evaluate("a.usageRequest()");
    await evaluate("a.setUsage(" + JSON.stringify({ ...recapRequest, snapshot }) + ")");
    await openRayTab("#tg-tab-chat");
    await until("s.querySelector('.recap-metrics').textContent.includes('1,110')");
    await evaluate("s.querySelector('.panel').scrollTop = 0");
    await until("s.querySelector('#tg-view-chat').getAnimations().length === 0");
    await capture("task-recap.png");
    await task("stopped", thread, "0123456789abcdef");
    await until("s.querySelector('.recap-metrics').hidden && s.querySelector('.recap-jump').disabled");
    await task("stopped", otherThread, turn);
    await until("s.querySelector('.task-recap').hidden");
    await openUsage();
    await until("!u.querySelector('.compare-jump[data-side=baseline]').disabled && !u.querySelector('.compare-jump[data-side=candidate]').disabled");
    assert.deepEqual(await evaluate("['.compare-baseline','.compare-candidate'].map(selector => u.querySelector(selector).selectedOptions[0].textContent)"), ["Turn 7", "Turn 8"]);
    assert.deepEqual(await evaluate("Array.from(u.querySelectorAll('.compare-delta'), item => item.textContent)"), ["+500", "-3.6", "+26.1"]);
    await change(".compare-candidate", "6", "change", "u");
    assert.ok(await evaluate("u.querySelector('.compare-metrics').hidden && u.querySelector('.compare-state').textContent === 'Choose two different turns.'"));
    await change(".compare-candidate", "7", "change", "u");
    const withAnotherTurn = { ...snapshot, history: [...snapshot.history, { output: 600, seconds: 20 }] };
    await evaluate("a.setUsage(" + JSON.stringify({ ...recapRequest, snapshot: withAnotherTurn }) + ")");
    assert.deepEqual(await evaluate("['.compare-baseline','.compare-candidate'].map(selector => u.querySelector(selector).value)"), ["6", "7"]);
    await evaluate("a.setUsage(" + JSON.stringify({ ...recapRequest, snapshot }) + ")");
    await evaluate(`(() => {
      const group = document.getElementById('prism-baseline');
      const duplicate = group.cloneNode(true);
      duplicate.id = 'prism-duplicate';
      group.after(duplicate);
    })()`);
    await until("u.querySelector('.compare-jump[data-side=baseline]').disabled && !u.querySelector('.compare-jump[data-side=candidate]').disabled");
    await evaluate("document.getElementById('prism-duplicate').remove()");
    await until("!u.querySelector('.compare-jump[data-side=baseline]').disabled");
    await evaluate("u.querySelector('.usage').scrollTop = u.querySelector('.usage').scrollHeight");
    assert.ok(await evaluate(`(() => {
      const tabs = u.querySelector('.usage-header').getBoundingClientRect();
      const panel = u.querySelector('.usage').getBoundingClientRect();
      return tabs.top >= panel.top && tabs.bottom <= panel.bottom;
    })()`));
    if (outputDir) {
      await resize(1536, 980);
      await until("innerHeight === 980");
      await evaluate("u.querySelector('.usage').scrollTop = 0");
      await capture("compare-turns.png");
    }
    await click(".compare-jump[data-side=baseline]", "u");
    await until("document.body.dataset.prismJumped === 'baseline' && document.querySelector('#prism-baseline [data-tg-question-target]')");
    await openUsage();
    await until("!u.querySelector('.usage-export').disabled");
    await click(".usage-export", "u");
    const csvFile = path.join(downloads, "codex-prism-usage.csv");
    if (captureDownload) {
      const content = await captureDownload("codex-prism-usage.csv", "text/csv;charset=utf-8");
      assert.ok(content, "Usage export did not generate CSV");
      fs.writeFileSync(csvFile, content, "utf8");
    }
    for (let i = 0; i < 70 && !fs.existsSync(csvFile); i++) await wait(60);
    const csv = fs.readFileSync(csvFile, "utf8").trimEnd().split("\r\n");
    assert.equal(csv.length, 10);
    assert.equal(csv[0], "scope,turn_in_sample,input_tokens,output_tokens,cached_input_tokens,total_tokens,context_tokens,context_window_tokens,duration_seconds,average_output_tokens_per_second");
    assert.equal(csv[1], "thread,,171228,12234,81612,183462,64860,150000,,");
    assert.equal(csv.at(-1), "turn,8,,1110,,,,,22.4,49.55");
    assert.ok(csv.slice(1).every(row => /^(?:thread|turn),(?:[\d.]*,){8}[\d.]*$/.test(row)));
    if (outputDir) {
      await openRayTab("#tg-tab-data");
      assert.ok(await dropScene(JSON.stringify(custom), "shared-scene.json"));
      await until("!s.querySelector('.recipe-preview').hidden");
      await evaluate("s.querySelector('.panel').scrollTop = 0");
      await capture("data.png");
      await resize(1536, 864);
    }
    await evaluate("location.hash = " + JSON.stringify("/local/" + otherThread));
    await until("a.usageRequest()?.thread === " + JSON.stringify(otherThread));
    await evaluate("a.setUsage(" + JSON.stringify({ ...recapRequest, snapshot }) + ")");
    assert.ok(await evaluate("u.querySelector('.usage-export').disabled && u.querySelector('.usage-data').hidden && !document.querySelector('[data-tg-question-target]')"));
    await evaluate("location.hash = " + JSON.stringify("/local/" + thread));
    await until("a.usageRequest()?.thread === " + JSON.stringify(thread));
    await openUsage();
    await click(".usage-enabled", "u");
    assert.ok(await evaluate("a.usageRequest() === null && u.querySelector('.usage-export').disabled"));
    await task("idle");
    await openRayTab("#tg-tab-effects");

    await click("[data-scene=showcase]");
    await evaluate("document.documentElement.dataset.theme='light'");
    await until("!a.state().workbench && document.documentElement.dataset.tgGeometry === 'ribbon' && document.documentElement.dataset.tgSpectrum === 'amber' && document.documentElement.dataset.tideglass === 'day'");
    assert.equal(await selectedScene(), "showcase");
    assert.equal(await evaluate("s.querySelector('.scene-custom').hidden && s.querySelector('.strength').value === '90' && s.querySelector('.rim-strength').value === '84'"), true);
    await until("s.querySelector('#tg-view-effects').getAnimations().length === 0");
    await capture("effects.png");
    await resize(390, 640, 1);
    await until("(() => {const r=s.querySelector('.panel').getBoundingClientRect();return !a.state().workbench && r.left >= 0 && r.right <= innerWidth;})()");
    if (mac) await until("s.querySelector('.handle canvas').width === 112");
    await openRayTab("#tg-tab-data");
    for (const locale of Object.keys(catalogs)) {
      await switchLanguage(locale, locale);
      assert.equal(await evaluate("s.querySelector('.panel').scrollWidth <= s.querySelector('.panel').clientWidth"), true, locale);
    }
    await openUsage();
    await click(".usage-enabled", "u");
    const narrowRequest = await evaluate("a.usageRequest()");
    await evaluate("a.setUsage(" + JSON.stringify({ ...narrowRequest, snapshot }) + ")");
    for (const locale of Object.keys(catalogs)) {
      await switchLanguage(locale, locale);
      assert.ok(await evaluate(`(() => {
        const table = u.querySelector('.compare-metrics');
        return table.getBoundingClientRect().width > 0 && table.scrollWidth <= table.clientWidth;
      })()`), locale);
    }
    await switchLanguage("en", "en");
    await openRayTab("#tg-tab-effects");
    if (mac) {
      await evaluate("(() => {const el=s.querySelector('.motion');el.value='enhanced';el.dispatchEvent(new Event('change'));})()");
      assert.equal(await evaluate("a.state().motion"), "enhanced");
      await evaluate("a.setActivity({ phase:'stopped', connected:true, count:0 })");
      assert.ok(await evaluate("a.state().animations > 0"));
      await evaluate("window.dispatchEvent(new Event('blur'))");
      await until("a.state().animations === 0 && !a.state().optics.drawing");
      const frames = await evaluate("a.state().optics.frames");
      await wait(260);
      const afterBlur = await evaluate("a.state().optics");
      assert.ok(!afterBlur.drawing && afterBlur.frames - frames <= 1, "The background field may repaint once after motion stops");
      await evaluate("window.dispatchEvent(new Event('focus'))");
    }
    await cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await until("s.querySelector('.preview-entry').disabled");
    await click("[data-scene=focus]");
    await click("[data-scene=showcase]");
    assert.equal(await evaluate("s.querySelector('.preview-entry').disabled && a.state().animations === 0"), true);
    await evaluate("location.hash = " + JSON.stringify("/local/" + otherThread));
    await until("a.usageRequest()?.thread === " + JSON.stringify(otherThread));
    await wait(100);
    assert.equal(await evaluate("document.querySelectorAll('[data-tg-particle]').length"), 0);
    await evaluate("location.hash = " + JSON.stringify("/local/" + thread));
    await until("a.usageRequest()?.thread === " + JSON.stringify(thread));
    if (mac) {
      await openRayTab("#tg-tab-chat");
      assert.equal(await evaluate("s.querySelector('#tg-view-chat').getAnimations().length"), 0);
      await openRayTab("#tg-tab-effects");
    }
    await click(".toggle");
    await until("!a.state().enabled && !document.querySelector('[data-tg-chrome]')");
    await cmd("Page.reload");
    await until("a?.state().mounted && !a.state().enabled && !document.querySelector('[data-tg-chrome]') && a.usageRequest() === null");
    assert.equal(await evaluate("u.querySelector('.usage-enabled').checked"), true);
    await click(".handle");
    assert.ok(await evaluate("!s.getElementById('tg-view-effects').hidden && getComputedStyle(s.querySelector('.tabs')).display === 'none'"));
    await click(".toggle");
    await until("a.state().enabled && !!document.querySelector('[data-tg-chrome]')");
    assert.equal(await evaluate("a.usageRequest()?.thread"), thread);
    await openUsage();
    await click(".usage-enabled", "u");
    await openRayTab("#tg-tab-effects");
    if (mac) {
      await evaluate("(() => {const button = s.querySelector('.panel-head .close');button.focus();button.dispatchEvent(new KeyboardEvent('keydown',{ key:'Escape', bubbles:true }));})()");
      assert.ok(await evaluate("s.querySelector('.panel').hidden && s.activeElement === s.querySelector('.handle') && a.state().animations === 0"));
      await cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    } else await click(".panel-head .close");
    const origin = await evaluate("s.querySelector('.handle').getBoundingClientRect().toJSON()");
    const x = origin.left + origin.width / 2;
    const y = origin.top + origin.height / 2;
    await cmd("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await evaluate("(() => {window.dragTrace=[];for (const event of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']) window.addEventListener(event,(e)=>window.dragTrace.push([event,e.clientX,e.clientY,e.button,e.buttons]),true);})()");
    await cmd("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", x, y, clickCount: 1 });
    await cmd("Input.dispatchMouseEvent", { type: "mouseMoved", button: "left", buttons: 1, x: x - 70, y: y - 60 });
    await cmd("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", x: x - 70, y: y - 60, clickCount: 1 });
    if (mac) assert.ok(await evaluate("s.querySelector('.handle').getAnimations().length === 1"));
    await until("s.querySelector('.handle').getBoundingClientRect().left < " + (origin.left - 50)).catch(async (error) => {
      throw new Error(error.message + " " + JSON.stringify(await evaluate("window.dragTrace")));
    });
    await cmd("Page.reload");
    await until("a?.state().mounted && document.documentElement.dataset.tgGeometry === 'ribbon' && document.querySelector('[data-tg-intro]').hidden");
    assert.ok(await evaluate("!u.querySelector('.usage-enabled').checked && a.usageRequest() === null"));
    assert.equal(await selectedScene(), "showcase");
    assert.equal(await evaluate("s.querySelector('.scene-undo').hidden"), true);
    assert.equal(await evaluate("s.getElementById('tg-rule-working').value"), "focus");
    assert.ok(await evaluate("s.querySelector('.handle').getBoundingClientRect().left < " + (origin.left - 50)));
    await click(".handle");
    await openRayTab("#tg-tab-effects");
    await evaluate("(() => {const el=s.querySelector('.rim-strength');el.value=37;el.dispatchEvent(new Event('input'));})()");
    await evaluate(`(() => {
      const settingsKey = 'tideglass-native-optics';
      const previous = JSON.parse(localStorage.getItem(settingsKey));
      localStorage.setItem(settingsKey, JSON.stringify({ ...previous, usage: false }));
      localStorage.removeItem('tideglass-native-usage');
    })()`);
    await cmd("Page.reload");
    await until("a?.state().mounted && s.querySelector('.panel').hidden && s.querySelector('.rim-strength').value === '37'");
    assert.ok(await evaluate("!u.querySelector('.usage-enabled').checked && localStorage.getItem('tideglass-native-usage') === 'false'"));
    await evaluate(`(() => {
      const sibling = document.createElement('iframe');
      sibling.hidden = true;
      document.body.append(sibling);
      sibling.contentWindow.localStorage.setItem('tideglass-native-usage', 'true');
      sibling.remove();
    })()`);
    await until("u.querySelector('.usage-enabled').checked && a.usageRequest()?.thread === " + JSON.stringify(thread));
    await evaluate("location.hash = " + JSON.stringify("/remote/" + thread));
    await until("a.usageRequest() === null && !document.querySelector('[data-tg-readout]')");
    await evaluate("location.hash = " + JSON.stringify("/local/" + thread));
    await until("a.usageRequest()?.thread === " + JSON.stringify(thread));
    assert.equal(await selectedScene(), null);
    assert.equal(await evaluate("s.querySelector('.scene-custom').hidden"), false);
    if (mac) {
      assert.equal(await evaluate("a.state().motion"), "enhanced");
      await evaluate(`(() => {
        const handle = s.querySelector('.handle');
        for (const key of ['ArrowUp', 'ArrowLeft']) {
          for (let i = 0; i < 28; i++) handle.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey: true }));
        }
      })()`);
      assert.ok(await evaluate("s.querySelector('.handle').getBoundingClientRect().top >= document.querySelector('[data-app-shell-main-titlebar]').getBoundingClientRect().bottom + 7"));
      assert.ok(await evaluate("s.querySelector('.handle').getBoundingClientRect().left <= 9"));
      await click(".handle");
      await until("s.querySelector('.panel').hasAttribute('data-below') && s.querySelector('.panel').getAnimations().length === 0");
      await assertPanelAnchor();
      await evaluate("s.querySelector('.handle').focus()");
      for (const type of ["keyDown", "keyUp"]) {
        await cmd("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
      }
      await until("s.querySelector('.panel').hidden && s.activeElement === s.querySelector('.handle')");
      await cmd("Page.removeScriptToEvaluateOnNewDocument", { identifier });
      await evaluate("a.destroy()");
      assert.ok(await evaluate("!a && !document.querySelector('#tideglass-native-companion, #tideglass-native-usage, [data-tg-readout], [data-tg-chrome], [data-tg-reserve]')"));
      await cmd("Page.reload");
      await until("document.readyState === 'complete' && !a");
    }
    console.log(mac
      ? "Verified macOS renderer interaction, scene JSON and usage CSV files, turn comparison, locales, layout, and teardown."
      : "Verified Windows renderer interaction, scene JSON and usage CSV files, turn comparison, locales, layout, and reload.");
  } finally {
    server.close();
    server.closeAllConnections?.();
    if (!exited) await call("Browser.close", {}, undefined, 1500).catch(() => {});
    await Promise.race([done, wait(2000)]);
    if (!exited) browser.kill();
    await Promise.race([done, wait(1000)]);
    app.disconnect();
    if (!exited) {
      browser.kill("SIGKILL");
      await Promise.race([done, wait(1000)]);
    }
    if (!exited) {
      browser.unref();
      throw new Error("The isolated Chromium process did not exit.");
    }
    if (exited && fs.existsSync(profile) && path.dirname(fs.realpathSync(profile)) === temp) {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
  }
}

const options = process.argv.slice(2);
const flags = ["--macos", "--capture-downloads"];
const [browserPath, outputDir] = options.filter(value => !flags.includes(value));
if (!browserPath) throw new Error("Pass the Chrome or Edge path, an optional screenshot directory, and --macos to exercise Mac motion.");
run(browserPath, outputDir, options.includes("--macos"), options.includes("--capture-downloads"))
  .catch((error) => { console.error(error); process.exitCode = 1; });
