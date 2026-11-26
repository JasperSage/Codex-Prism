"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { setTimeout: wait } = require("node:timers/promises");
const { connectPipe } = require("../native/devtools.cjs");
const { rendererSource } = require("../native/launch.cjs");

async function run(browserPath, outputDir) {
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
  const { call } = connectPipe(browser);
  const thread = "00000000-0000-7000-8000-000000000001";
  const snapshot = {
    total: 183462, input: 171228, output: 12234, cached: 81612, context: 64860, capacity: 150000,
    history: [
      { output: 234, seconds: 16 }, { output: 1190, seconds: 38 }, { output: 621, seconds: 21 },
      { output: 915, seconds: 32 }, { output: 448, seconds: 29 }, { output: 757, seconds: 33 },
      { output: 610, seconds: 26 }, { output: 1110, seconds: 22.4 },
    ],
  };
  try {
    await call("Browser.getVersion", {}, undefined, 10000);
    const { targetId } = await call("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true });
    const cmd = (method, params) => call(method, params, sessionId, 7000);
    const evaluate = async (expression) => {
      const prefix = 'const s=document.getElementById("tideglass-native-companion")?.shadowRoot;const a=globalThis.__tideglassNative;';
      const response = await cmd("Runtime.evaluate", {
        expression: "(() => {" + prefix + "return (" + expression + ");})()",
        returnByValue: true,
      });
      if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || "Fixture evaluation failed");
      return response.result.value;
    };
    const until = async (expression) => {
      for (let attempt = 0; attempt < 30; attempt++) {
        if (await evaluate(expression)) return;
        await wait(60);
      }
      throw new Error("Timed out waiting for " + expression);
    };
    async function click(selector, inShadow = true) {
      const control = (inShadow ? "s" : "document") + ".querySelector(" + JSON.stringify(selector) + ")";
      const point = await evaluate("(() => {const el=" + control + ";el.scrollIntoView({block:'nearest'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
      await cmd("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, ...point });
      await cmd("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", clickCount: 1, ...point });
    }
    const resize = (width, height) => cmd("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    async function capture(name) {
      if (!outputDir) return;
      const { data } = await cmd("Page.captureScreenshot", { format: "png", fromSurface: true });
      fs.mkdirSync(outputDir, { recursive: true });
      fs.writeFileSync(path.join(outputDir, name), Buffer.from(data, "base64"));
    }

    await resize(1280, 760);
    await cmd("Page.enable");
    await cmd("Page.addScriptToEvaluateOnNewDocument", { source: rendererSource({ fixture: true, launchId: "preview" }) });
    await cmd("Page.navigate", { url: "http://127.0.0.1:" + port + "/#/local/" + thread });
    await until("a?.state().mounted && !document.querySelector('[data-tg-intro]').hidden");
    await wait(320);
    await capture("startup.png");
    await until("document.querySelector('[data-tg-intro]').hidden");
    assert.equal(await evaluate("a.usageRequest()"), null);
    await evaluate('a.setActivity({phase:"working",connected:true,count:1})');
    await click(".handle");
    await click("#tg-tab-usage");
    await click(".usage-enabled");
    const request = await evaluate("a.usageRequest()");
    assert.equal(request.thread, thread);
    await evaluate("a.setUsage(" + JSON.stringify({ ...request, snapshot }) + ")");
    await until("s.querySelectorAll('.turn-bars button').length === 8 && document.querySelector('[data-tg-readout]')?.hidden === false");
    assert.equal(await evaluate('s.querySelector("[data-reading=context]").textContent'), "43%");
    assert.equal(await evaluate("document.querySelector('[data-tg-readout]').getBoundingClientRect().top > document.querySelector('[data-codex-composer-root]').getBoundingClientRect().bottom"), true);
    await capture("usage.png");
    await click(".turn-bars button");
    assert.equal(await evaluate('s.querySelector(".turn-detail").textContent.startsWith("234")'), true);
    await click(".usage-enabled");
    await until("a.usageRequest() === null && !document.querySelector('[data-tg-readout]')");
    await click("#tg-tab-effects");
    await evaluate("(() => {const el=s.querySelector('.strength');el.value=0;el.dispatchEvent(new Event('input'));})()");
    await until("!a.state().optics.active");
    await evaluate("(() => {const el=s.querySelector('.rim-strength');el.value=14;el.dispatchEvent(new Event('input'));})()");
    await until("parseFloat(document.querySelector('[data-tg-rim]').style.getPropertyValue('--tg-rim-power')) < .15");
    await click(".reset-effects");
    await until("a.state().optics.active && document.documentElement.style.getPropertyValue('--tg-field-level') === '72%'");
    await evaluate("(() => {const el=s.querySelector('.geometry');el.value='ribbon';el.dispatchEvent(new Event('change'));document.documentElement.dataset.theme='light';})()");
    await until("document.documentElement.dataset.tgGeometry === 'ribbon' && document.documentElement.dataset.tideglass === 'day'");
    await capture("effects.png");
    await resize(390, 640);
    await until("(() => {const r=s.querySelector('.panel').getBoundingClientRect();return !a.state().workbench && r.left >= 0 && r.right <= innerWidth;})()");
    await cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await until("s.querySelector('.preview-entry').disabled");
    await click(".toggle");
    await until("!a.state().enabled && !document.querySelector('[data-tg-chrome]')");
    await click(".toggle");
    await until("a.state().enabled && !!document.querySelector('[data-tg-chrome]')");
    await click(".panel-head .close");
    const origin = await evaluate("s.querySelector('.handle').getBoundingClientRect().toJSON()");
    const x = origin.left + origin.width / 2;
    const y = origin.top + origin.height / 2;
    await cmd("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await evaluate("(() => {window.dragTrace=[];for (const event of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']) window.addEventListener(event,(e)=>window.dragTrace.push([event,e.clientX,e.clientY,e.button,e.buttons]),true);})()");
    await cmd("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", x, y, clickCount: 1 });
    await cmd("Input.dispatchMouseEvent", { type: "mouseMoved", button: "left", buttons: 1, x: x - 70, y: y - 60 });
    await cmd("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", x: x - 70, y: y - 60, clickCount: 1 });
    await until("s.querySelector('.handle').getBoundingClientRect().left < " + (origin.left - 50)).catch(async (error) => {
      throw new Error(error.message + " " + JSON.stringify(await evaluate("window.dragTrace")));
    });
    await cmd("Page.reload");
    await until("a?.state().mounted && document.documentElement.dataset.tgGeometry === 'ribbon' && document.querySelector('[data-tg-intro]').hidden");
    assert.ok(await evaluate("s.querySelector('.handle').getBoundingClientRect().left < " + (origin.left - 50)));
    console.log("Verified entrance, chart, token strip, opt-in, layer settings, reduced motion, drag, narrow layout, and reload.");
  } finally {
    server.close();
    if (!exited) await call("Browser.close", {}, undefined, 1500).catch(() => {});
    await Promise.race([done, wait(2000)]);
    if (!exited) browser.kill();
    await Promise.race([done, wait(1000)]);
    if (exited && fs.existsSync(profile) && path.dirname(fs.realpathSync(profile)) === temp) {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    }
  }
}

if (!process.argv[2]) throw new Error("Pass the path to Chrome or Edge, followed by an optional screenshot directory.");
run(process.argv[2], process.argv[3]).catch((error) => { console.error(error); process.exitCode = 1; });
