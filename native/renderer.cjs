"use strict";

function installRenderer({ skin, companionCss, companionHtml, catalogs, platform, launchId = "", fixture = false, smoke = false }, createOpticalField, createUsageView, createLocalizer, createSceneRecipes) {
  if (window.top !== window || (!fixture &&
      (location.protocol !== "app:" || location.hostname !== "-" || location.pathname !== "/index.html"))) return;
  if (globalThis.__tideglassNative) return;

  const mac = platform === "darwin";
  let root;
  const i18n = createLocalizer(catalogs);
  const lifecycle = new AbortController();
  const signal = lifecycle.signal;
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const systemPalette = matchMedia("(prefers-color-scheme: dark)");
  const sheets = [new CSSStyleSheet(), new CSSStyleSheet()];
  sheets[0].replaceSync(skin);
  sheets[1].replaceSync(companionCss);

  const chrome = document.createElement("div");
  chrome.setAttribute("data-tg-chrome", "");
  chrome.toggleAttribute("data-tg-mac", mac);
  chrome.setAttribute("aria-hidden", "true");
  const field = document.createElement("canvas");
  field.setAttribute("data-tg-field", "");
  field.hidden = true;
  const optics = createOpticalField(field, mac);
  const rim = document.createElement("div");
  rim.setAttribute("data-tg-rim", "");
  rim.hidden = true;
  const pulseLayer = document.createElement("div");
  pulseLayer.setAttribute("data-tg-pulse", "");
  const intro = document.createElement("div");
  intro.setAttribute("data-tg-intro", "");
  intro.innerHTML = "<i></i><i></i><i></i>";
  intro.hidden = true;
  chrome.append(field, rim, pulseLayer, intro);
  const readout = document.createElement("button");
  readout.type = "button";
  readout.setAttribute("data-tg-readout", "");
  readout.setAttribute("aria-haspopup", "dialog");
  readout.setAttribute("aria-expanded", "false");
  readout.dir = "ltr";
  readout.hidden = true;
  const usageLabel = document.createElement("strong");
  const usageMetrics = document.createElement("span");
  usageMetrics.setAttribute("data-tg-usage-metrics", "");
  readout.append(usageLabel, usageMetrics);

  const dock = document.createElement("div");
  dock.dir = "ltr";
  dock.id = "tideglass-native-companion";
  dock.setAttribute("data-tg-hidden", "");
  dock.toggleAttribute("data-tg-mac", mac);
  const shadow = dock.attachShadow({ mode: "open" });
  shadow.adoptedStyleSheets = [sheets[1]];
  shadow.innerHTML = companionHtml;

  const handle = shadow.querySelector(".handle");
  const panel = shadow.querySelector(".panel");
  const tabs = [...panel.querySelectorAll('[role="tab"]')];
  const effectsTab = shadow.getElementById("tg-tab-effects");
  const usageDock = document.createElement("div");
  usageDock.id = "tideglass-native-usage";
  usageDock.dir = "ltr";
  usageDock.setAttribute("data-tg-usage", "");
  usageDock.setAttribute("data-tg-hidden", "");
  usageDock.toggleAttribute("data-tg-mac", mac);
  const usageShadow = usageDock.attachShadow({ mode: "open" });
  usageShadow.adoptedStyleSheets = [sheets[1]];
  const usagePanel = shadow.querySelector(".usage");
  usageShadow.append(usagePanel);
  const usageClose = usagePanel.querySelector(".usage-close");
  const renderUsage = createUsageView(usageShadow, usageMetrics, i18n, animateBar, findUsageQuestion);
  const phaseLabel = shadow.querySelector(".phase");
  if (mac) phaseLabel.setAttribute("aria-live", "polite");
  const input = shadow.querySelector("textarea");
  const ask = shadow.querySelector(".primary");
  const status = shadow.querySelector(".status");
  const outline = shadow.querySelector(".outline");
  const outlineSection = shadow.querySelector(".outline-section");
  const recap = shadow.querySelector(".task-recap");
  const recapTime = recap.querySelector("time");
  const recapMetrics = recap.querySelector(".recap-metrics");
  const recapJump = recap.querySelector(".recap-jump");
  const recapState = recap.querySelector(".recap-state");
  const turnHashes = new Map();
  let recapScan = 0;
  let highlightedQuestion;
  let questionHighlightTimer;
  const canvas = shadow.querySelector("canvas");
  const context = canvas.getContext("2d");
  const studio = document.createElement("aside");
  studio.dir = "ltr";
  studio.id = "tideglass-native-workbench";
  studio.setAttribute("data-tg-studio", "");
  studio.setAttribute("data-tg-hidden", "");
  studio.toggleAttribute("data-tg-mac", mac);
  const studioShadow = studio.attachShadow({ mode: "open" });
  studioShadow.adoptedStyleSheets = [sheets[1]];
  studioShadow.innerHTML = '<section class="studio-card" data-i18n-aria-label="outline.title">' +
    '<header><div><h2 data-i18n="outline.title"></h2><p class="studio-count"></p></div><button type="button" class="close" data-i18n-aria-label="outline.close">×</button></header>' +
    '<div class="studio-outline"></div></section>';
  const studioList = studioShadow.querySelector(".studio-outline");
  const studioCount = studioShadow.querySelector(".studio-count");
  const selectors = {
    scene: "[data-app-shell-frame]",
    composer: "[data-codex-composer-root]",
    conversation: '[data-thread-find-target="conversation"]',
    sidebar: "[data-app-shell-leading-sidebar], [data-app-shell-left-panel-appearance]",
    frame: "[data-app-shell-main-surface]",
    layout: "[data-app-shell-main-content-layout]",
    title: "[data-app-shell-main-titlebar]",
    settings: "[data-settings-panel-slug], [data-settings-panel]",
  };

  const settingsKey = "tideglass-native-optics";
  const usageKey = "tideglass-native-usage";
  const usageRevisionKey = "tideglass-native-usage-migration";
  const enabledKey = "tideglass-native-enabled";
  const scenes = {
    focus: { tone: "mint", layout: "classic", motion: "still", geometry: "linear", strength: 16, rim: 26 },
    review: { tone: "ice", layout: "studio", motion: "live", geometry: "facets", strength: 72, rim: 68 },
    showcase: { tone: "amber", layout: "classic", motion: mac ? "enhanced" : "live", geometry: "ribbon", strength: 90, rim: 84 },
  };
  const defaults = { ...scenes.review, entrance: true };
  let stored = {};
  try { stored = JSON.parse(localStorage.getItem(settingsKey)) || {}; } catch {}
  const percent = (value, fallback) => Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : fallback;
  const preferences = {
    tone: ["amber", "mint"].includes(stored.tone) ? stored.tone : defaults.tone,
    layout: stored.layout === "classic" ? "classic" : defaults.layout,
    motion: stored.motion === "still" || (mac && stored.motion === "enhanced") ? stored.motion : defaults.motion,
    geometry: ["ribbon", "linear"].includes(stored.geometry) ? stored.geometry : defaults.geometry,
    strength: percent(stored.strength, defaults.strength),
    rim: percent(stored.rim, defaults.rim),
    entrance: stored.entrance !== false,
  };
  const rulePhases = ["working", "attention", "stopped"];
  const rules = Object.fromEntries(rulePhases.map((phase) => [
    phase, typeof stored.rules?.[phase] === "string" && Object.hasOwn(scenes, stored.rules[phase]) ? stored.rules[phase] : "",
  ]));
  let lighting = preferences;
  let rulePreview = "";
  let ruleThread = null;
  let manualStage = "";
  let usageEnabled = stored.usage !== false;
  try {
    const savedUsage = localStorage.getItem(usageKey);
    if (localStorage.getItem(usageRevisionKey) !== "1") {
      usageEnabled = true;
      localStorage.setItem(usageKey, "true");
      localStorage.setItem(usageRevisionKey, "1");
    } else if (savedUsage === "true" || savedUsage === "false") usageEnabled = savedUsage === "true";
    else if (typeof stored.usage === "boolean") localStorage.setItem(usageKey, String(stored.usage));
  } catch {}
  let usageThread = null;
  let usageRevision = 0;
  let usageSnapshot = null;
  let usageState = "waiting";
  let metricsAnchor = null;
  let route;
  let settingsPanel = null;
  let settingsSlug = null;
  let enabled = true;
  try { enabled = localStorage.getItem(enabledKey) !== "false"; } catch {}
  let active = false;
  let ready = false;
  let composer = null;
  let surface = null;
  let reserved = null;
  let lastOutline = [];
  let activity = { phase: "idle", connected: false, count: 0 };
  let draftStatus = "";
  let position = Number.isFinite(stored.position?.x) && Number.isFinite(stored.position?.y) ? stored.position : null;
  let drag = null;
  let clickWasDrag = false;
  let refreshFrame = 0;
  let rimFrame = 0;
  let petFrame = 0;
  let pointer;
  let wave;
  let entered = false;
  let panelOpen = false;
  let focused = document.hasFocus();
  let navigationAt = -Infinity;
  const animations = new Map();
  const composerSize = new ResizeObserver(queueRim);
  const layoutSize = new ResizeObserver(scheduleRefresh);
  const clamp = (v, a, b) => Math.max(a, Math.min(v, Math.max(a, b)));
  const listen = (element, event, handler, options = {}) => element.addEventListener(event, handler, { ...options, signal });
  const allowMotion = () => lighting.motion !== "still" && !media.matches;
  const canAnimate = () => active && enabled && !signal.aborted && !document.hidden && allowMotion() && (!mac || focused);
  const amplitude = () => lighting.motion === "enhanced" ? 1.5 : 1;

  function animateNavigation(anchor) {
    const now = performance.now();
    if (!canAnimate() || now - navigationAt < 350) return;
    navigationAt = now;
    requestAnimationFrame(() => {
      const target = anchor?.isConnected ? anchor : surface?.querySelector(selectors.title) || surface;
      if (!target || !canAnimate()) return;
      const rect = target.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      clearNavigationParticles();
      for (let index = 0; index < 3; index++) {
        const particle = document.createElement("i");
        particle.setAttribute("data-tg-particle", "");
        if (index === 0) {
          particle.setAttribute("data-number", "");
          particle.textContent = String(Math.floor(Math.random() * 10));
        }
        particle.style.left = clamp(rect.left + 20 + Math.random() * 68, 8, innerWidth - 10) + "px";
        particle.style.top = clamp(rect.top + Math.min(rect.height, 48) + Math.random() * 12, 50, innerHeight - 10) + "px";
        chrome.append(particle);
        const drift = (Math.random() - .5) * 16;
        const flight = particle.animate([
          { opacity: 0, transform: "translate(0, 2px) scale(.6)" },
          { opacity: .48, offset: .3 },
          { opacity: 0, transform: `translate(${drift}px, -${8 + Math.random() * 12}px) scale(1)` },
        ], { duration: 420 + Math.random() * 180, easing: "ease-out" });
        flight.onfinish = () => particle.remove();
        flight.oncancel = () => particle.remove();
      }
    });
  }

  function savePreferences() {
    try {
      localStorage.setItem(settingsKey, JSON.stringify({ ...preferences, position, rules }));
    } catch {}
  }

  function renderPet(lift = 0, sparkle = 0) {
    if (!context) return;
    if (mac) {
      const ratio = Math.min(3, window.devicePixelRatio || 1);
      const width = Math.round(112 * ratio);
      const height = Math.round(90 * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      context.setTransform(width / 112, 0, 0, height / 90, 0, 0);
    }
    const warm = lighting.tone === "amber";
    context.clearRect(0, 0, 112, 90);
    context.save();
    context.translate(2, -lift);
    const glow = context.createRadialGradient(54, 44, 5, 54, 44, 42);
    glow.addColorStop(0, warm ? "#ebae6866" : "#90f2d572");
    glow.addColorStop(1, "transparent");
    context.fillStyle = glow;
    context.fillRect(0, 0, 108, 88);

    const glass = context.createLinearGradient(9, 23, 83, 77);
    glass.addColorStop(0, warm ? "#fff1bd" : "#ebfff5");
    glass.addColorStop(.34, warm ? "#f0ba82" : "#8be4cc");
    glass.addColorStop(.69, warm ? "#af799f" : "#578bb9");
    glass.addColorStop(1, "#344f80");
    context.fillStyle = glass;
    context.strokeStyle = "#e1ffffad";
    context.lineWidth = 1.4;
    context.beginPath();
    context.moveTo(53, 34);
    context.bezierCurveTo(38, 27, 22, 17, 5, 24);
    context.bezierCurveTo(9, 39, 26, 50, 39, 58);
    context.bezierCurveTo(45, 72, 61, 74, 68, 60);
    context.bezierCurveTo(79, 51, 98, 31, 104, 19);
    context.bezierCurveTo(83, 15, 68, 33, 53, 34);
    context.fill();
    context.stroke();

    context.lineWidth = 2.4;
    context.lineCap = "round";
    context.strokeStyle = warm ? "#f7cda1" : "#9be5d7";
    context.beginPath();
    context.moveTo(58, 69);
    context.bezierCurveTo(71, 85, 83, 61, 95, 72);
    context.stroke();

    context.fillStyle = "#102337";
    const height = activity.phase === "idle" ? 3 : 8;
    context.beginPath();
    context.ellipse(47, 48, 3, height / 2, 0, 0, Math.PI * 2);
    context.ellipse(62, 48, 3, height / 2, 0, 0, Math.PI * 2);
    context.fill();

    if (sparkle > 0 || activity.phase === "attention") {
      const s = 4 + sparkle * 4;
      context.strokeStyle = activity.phase === "attention" ? "#ffd49b" : "#d0fff2";
      context.lineWidth = 1.6;
      context.beginPath();
      context.moveTo(86 - s, 17);
      context.lineTo(86 + s, 17);
      context.moveTo(86, 17 - s);
      context.lineTo(86, 17 + s);
      context.stroke();
    }
    context.restore();
  }

  function stopAnimation(element) {
    const current = animations.get(element);
    if (!current) return;
    animations.delete(element);
    current.animation.cancel();
    current.settle?.();
  }

  function animate(element, frames, duration, settle) {
    stopAnimation(element);
    const animation = element.animate(frames, { duration, easing: "cubic-bezier(.2,.7,.25,1)" });
    animations.set(element, { animation, settle });
    animation.addEventListener("finish", () => {
      if (animations.get(element)?.animation !== animation) return;
      animations.delete(element);
      settle?.();
    }, { once: true });
  }

  function stopMotion() {
    wave?.cancel();
    cancelAnimationFrame(petFrame);
    petFrame = 0;
    stopEntrance();
    for (const element of animations.keys()) stopAnimation(element);
    clearNavigationParticles();
  }

  function clearNavigationParticles() {
    for (const particle of chrome.querySelectorAll("[data-tg-particle]")) {
      for (const flight of particle.getAnimations()) flight.cancel();
      particle.remove();
    }
  }

  function animateBar(fill) {
    if (!canAnimate() || usagePanel.hidden) return;
    for (const element of animations.keys()) {
      if (!element.isConnected) stopAnimation(element);
    }
    animate(fill, [{ transform: "scaleY(.6)", opacity: .35 }, { transform: "scaleY(1)" }], 180);
  }

  function playPulse() {
    if (!canAnimate()) return;
    if (mac) {
      const distance = 4 * amplitude();
      const anchor = (composer || handle).getBoundingClientRect();
      pulseLayer.style.setProperty("--tg-wave-x", anchor.left + anchor.width * .72 + "px");
      pulseLayer.style.setProperty("--tg-wave-y", anchor.top + anchor.height * .55 + "px");
      const tint = activity.phase === "attention" ? "#eab87e80" : activity.phase === "interrupted" ? "#e8878975" : "#8fe7c480";
      pulseLayer.style.setProperty("--tg-wave-color", tint);
      animate(pulseLayer, [{ opacity: .7, transform: "scale(.72)" }, { opacity: 0, transform: "scale(1.2)" }], 260);
      animate(canvas, [{ transform: "translateY(0)" }, { transform: "translateY(-" + distance + "px)", offset: .4 },
        { transform: "translateY(0)" }], 240);
      return;
    }
    if (composer?.isConnected) {
      const rect = composer.getBoundingClientRect();
      optics.ripple(rect.left + rect.width * .74, rect.top + 4, activity.phase === "attention" ? 1 : 3);
    }
    wave?.cancel();
    const tint = activity.phase === "attention" ? "#eab87e55" : activity.phase === "interrupted" ? "#e8878955" : "#8fe7c455";
    pulseLayer.style.setProperty("--tg-wave-color", tint);
    wave = pulseLayer.animate([{ opacity: .8, transform: "scale(.76)" }, { opacity: 0, transform: "scale(1.35)" }], {
      duration: 1050,
      easing: "cubic-bezier(.15,.6,.28,1)",
    });
    cancelAnimationFrame(petFrame);
    let start;
    function frame(now) {
      if (start === undefined) start = now;
      const elapsed = (now - start) / 680;
      if (elapsed >= 1 || document.hidden) {
        renderPet();
        return;
      }
      const sine = Math.sin(Math.PI * elapsed);
      renderPet(7 * sine, sine);
      petFrame = requestAnimationFrame(frame);
    }
    petFrame = requestAnimationFrame(frame);
  }

  function stopEntrance() {
    for (const animation of intro.getAnimations({ subtree: true })) animation.cancel();
    intro.hidden = true;
  }

  function playEntrance() {
    if (!canAnimate()) return;
    stopEntrance();
    intro.hidden = false;
    const reach = mac ? amplitude() : 1;
    const timing = { duration: mac ? 480 : 1180, easing: "cubic-bezier(.18,.72,.22,1)" };
    const blend = intro.animate([
      { opacity: 0, transform: "scale(" + (1 - .03 * reach) + ")" },
      { opacity: .73, transform: "scale(1)", offset: .25 },
      { opacity: .48, transform: "scale(1.022)", offset: .62 },
      { opacity: 0, transform: "scale(" + (1 + .035 * reach) + ")" },
    ], timing);
    const [incident, crystal, rays] = intro.children;
    incident.animate([{ transform: "scaleX(.12)" }, { transform: "scaleX(1)" }], { duration: mac ? 200 : 490, easing: timing.easing });
    crystal.animate([{ opacity: 0 }, { opacity: 1, offset: .36 }, { opacity: .66 }], timing);
    rays.animate([{ transform: "scale(.10)", opacity: .1 }, { transform: "scale(1)", opacity: 1, offset: .53 }, { transform: "scale(1.18)", opacity: 0 }], timing);
    blend.addEventListener("finish", stopEntrance, { once: true });
  }

  function firstEntrance() {
    if (entered || document.hidden || (mac && !focused)) return;
    entered = true;
    let played = false;
    if (launchId) {
      try {
        played = sessionStorage.getItem("tideglass-native-launch") === launchId;
        sessionStorage.setItem("tideglass-native-launch", launchId);
      } catch {}
    }
    if (!played && preferences.entrance) playEntrance();
  }

  function readMode() {
    const requested = root.dataset.theme || document.body?.dataset.theme;
    return requested === "light" || root.classList.contains("light") ||
      (!requested && !root.classList.contains("dark") && !systemPalette.matches)
      ? "day" : "night";
  }

  function updatePosition(next) {
    if (dock.hasAttribute("data-tg-hidden")) return;
    const width = handle.offsetWidth || 134;
    const height = handle.offsetHeight || 46;
    let top = 8;
    if (mac) {
      const title = document.querySelector("[data-app-shell-titlebar]") ||
        surface?.querySelector(selectors.title);
      top = Math.min(Math.max(44, (title?.getBoundingClientRect().bottom ?? 36) + 8), Math.max(8, innerHeight - height - 8));
      chrome.style.setProperty("--tg-safe-top", top + "px");
    }
    const p = next ?? { x: innerWidth - width - 23, y: innerHeight - height - 25 };
    position = { x: clamp(p.x, 8, innerWidth - width - 8), y: clamp(p.y, top, innerHeight - height - 8) };
    dock.style.transform = "translate(" + position.x + "px," + position.y + "px)";
    const above = position.y - 17 - (top - 8);
    const below = innerHeight - position.y - height - 17;
    const openBelow = above < 410 && below > above;
    const panelWidth = Math.min(384, innerWidth - 16);
    const left = clamp(position.x + width - panelWidth, 8, innerWidth - panelWidth - 8);
    panel.style.setProperty("--tg-panel-left", left - position.x + "px");
    if (mac) panel.style.setProperty("--tg-panel-origin-x", position.x + width / 2 - left + "px");
    panel.toggleAttribute("data-below", openBelow);
    panel.style.setProperty("--tg-panel-space", Math.max(72, openBelow ? below : above) + "px");
  }

  function placeUsage() {
    if (!surface?.isConnected || !enabled || !localThread() || !readout.isConnected) {
      readout.hidden = true;
      toggleUsage(false);
      return;
    }
    const frame = surface.getBoundingClientRect();
    const titleBottom = surface.querySelector(selectors.title)?.getBoundingClientRect().bottom ?? frame.top;
    const safeLeft = Math.max(8, frame.left + 8);
    const safeRight = Math.min(innerWidth - 8, frame.right - 8);
    const safeTop = Math.max(mac ? 44 : 8, frame.top + 6, titleBottom + 6);
    const safeBottom = Math.min(innerHeight - 8, frame.bottom - 6);
    const anchor = metricsAnchor?.getBoundingClientRect();
    let left = Math.max(safeLeft, anchor?.left ?? safeLeft);
    let top = (anchor?.top ?? safeTop) - 33;
    let width = Math.min(safeRight, anchor?.right ?? safeRight) - left;
    if (width < 155 || top < safeTop || top + 28 > safeBottom || !anchor?.height) {
      left = safeLeft;
      width = safeRight - safeLeft;
      top = safeTop;
    }
    readout.hidden = width < 96 || safeBottom - safeTop < 30;
    if (readout.hidden) {
      toggleUsage(false);
      return;
    }
    readout.style.left = left + "px";
    readout.style.top = top + "px";
    readout.style.maxWidth = width + "px";
    readout.toggleAttribute("data-compact", width < 440);
    readout.toggleAttribute("data-small", width < 260);
    if (!usagePanel.hidden) {
      const rect = readout.getBoundingClientRect();
      const above = rect.top - safeTop - 8;
      const below = safeBottom - rect.bottom - 8;
      const opensAbove = above >= 260 || above >= below;
      usageDock.style.left = clamp(rect.left, 8, innerWidth - Math.min(460, innerWidth - 16) - 8) + "px";
      usageDock.style.top = opensAbove ? "auto" : rect.bottom + 8 + "px";
      usageDock.style.bottom = opensAbove ? innerHeight - rect.top + 8 + "px" : "auto";
      usageDock.style.setProperty("--tg-usage-space", Math.max(0, opensAbove ? above : below) + "px");
    }
  }

  function putRim() {
    rimFrame = 0;
    placeUsage();
    if (!active || !enabled || !composer?.isConnected) {
      rim.hidden = true;
      return;
    }
    const rect = composer.getBoundingClientRect();
    rim.hidden = rect.width < 40 || rect.height < 28 || rect.bottom <= 0 || rect.top >= innerHeight;
    if (rim.hidden) return;
    rim.style.left = rect.left + "px";
    rim.style.top = rect.top + "px";
    rim.style.width = rect.width + "px";
    rim.style.height = rect.height + "px";
    if (!pointer || !canAnimate()) {
      rim.style.setProperty("--tg-rim-power", String(.34 * lighting.rim / 100));
      return;
    }
    const x = pointer.x - rect.left;
    const y = pointer.y - rect.top;
    const near = x >= -38 && x <= rect.width + 38 && y >= -34 && y <= rect.height + 34;
    rim.style.setProperty("--tg-rim-x", clamp(x, 0, rect.width) + "px");
    rim.style.setProperty("--tg-rim-y", clamp(y, 0, rect.height) + "px");
    rim.style.setProperty("--tg-rim-power", String((near ? 1 : .34) * lighting.rim / 100));
  }

  function queueRim() {
    if (!rimFrame && (composer || !rim.hidden || readout.isConnected)) rimFrame = requestAnimationFrame(putRim);
  }

  function unreserve() {
    if (reserved) reserved.removeAttribute("data-tg-reserve");
    reserved = null;
    studio.setAttribute("data-tg-hidden", "");
  }

  function placeStudio(scene, region) {
    const layout = region?.closest(selectors.layout);
    const blocked = preferences.layout !== "studio" || !enabled || innerWidth < 1010 || innerHeight < 490 ||
      !layout || !composer || !layout.contains(composer) || !surface?.contains(layout) ||
      layout.closest('[inert], [hidden], [aria-hidden="true"]') ||
      layout.getAttribute("data-app-shell-workspace-layout") === "split" ||
      layout.getAttribute("data-app-shell-right-panel-full-width") === "true" ||
      scene?.getAttribute("data-app-shell-trailing-sidebar-visible") === "true";
    if (blocked) { unreserve(); return; }

    const outer = surface.getBoundingClientRect();
    const track = layout.getBoundingClientRect();
    const oldSpace = layout === reserved ? parseFloat(getComputedStyle(layout).marginInlineEnd) || 0 : 0;
    if (track.width + oldSpace < 815 || outer.right - track.right - oldSpace > 66 || outer.height < 430) {
      unreserve();
      return;
    }
    if (reserved !== layout) {
      unreserve();
      reserved = layout;
      layout.setAttribute("data-tg-reserve", "");
    }
    const title = surface.querySelector(selectors.title)?.getBoundingClientRect();
    const top = Math.max(outer.top + 60, (title?.bottom || 0) + 15);
    const left = Math.min(outer.right, track.right + oldSpace, innerWidth) - 207;
    studio.style.left = left + "px";
    studio.style.top = top + "px";
    studio.style.maxHeight = Math.max(172, Math.min(outer.bottom, innerHeight) - top - 24) + "px";
    studio.dataset.mode = dock.dataset.mode;
    studio.dataset.tone = lighting.tone;
    if (!studio.isConnected) document.body.append(studio);
    studio.removeAttribute("data-tg-hidden");
  }

  function pageRoute() {
    return location.hash.slice(1).split(/[?#]/, 1)[0];
  }

  function localThread() {
    if (!active) return null;
    return /^\/local\/([a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12})(?:\/|$)/i.exec(pageRoute())?.[1]?.toLowerCase() ?? null;
  }

  function usageRequest() {
    return enabled && usageEnabled ? localThread() : null;
  }

  function setUsageEnabled(value) {
    if (usageEnabled === value) return;
    usageEnabled = value;
    usageControl.checked = value;
    syncUsageRoute();
    scheduleRefresh();
  }

  function syncUsageRoute() {
    const next = usageRequest();
    if (next !== usageThread) {
      usageThread = next;
      usageRevision++;
      usageSnapshot = null;
      usageState = "waiting";
      usageExportStatusKey = "";
    }
    renderUsage(usageEnabled, usageThread, usageSnapshot, usageState);
    updateUsageExport();
    updateRecap();
  }

  function setUsage({ thread, revision, snapshot, state }) {
    if (!thread || thread !== usageRequest() || thread !== usageThread || revision !== usageRevision) return;
    const hadSnapshot = Boolean(usageSnapshot);
    usageThread = thread;
    usageSnapshot = snapshot;
    usageState = state;
    renderUsage(usageEnabled, thread, snapshot, usageState, hadSnapshot);
    queueRim();
    updateUsageExport();
    updateRecap();
  }

  function setMetricsAnchor(next, visible = false) {
    if (next !== metricsAnchor) {
      metricsAnchor?.removeAttribute("data-tg-metrics-anchor");
      metricsAnchor = next;
      next?.setAttribute("data-tg-metrics-anchor", "");
    }
    if (visible) {
      if (!readout.isConnected) document.body.append(readout);
    } else {
      toggleUsage(false);
      readout.hidden = true;
      readout.remove();
    }
  }

  function clearSkinSettings() {
    delete root.dataset.tideglass;
    delete root.dataset.tgSpectrum;
    delete root.dataset.tgGeometry;
    root.style.removeProperty("--tg-field-level");
  }

  function refresh() {
    refreshFrame = 0;
    if (!document.body || signal.aborted) return;
    syncLanguage();
    const scene = document.querySelector(selectors.scene);
    const editorRoot = [...(scene?.querySelectorAll(selectors.composer) ?? [])].find(element =>
      element.getClientRects().length && !element.closest('[hidden], [inert], [aria-hidden="true"]'));
    const editor = editorRoot?.querySelector("[data-composer-body]") || editorRoot;
    const before = active;
    active = Boolean((scene && (editor || scene.querySelector(selectors.sidebar) || scene.querySelector(selectors.settings))) || smoke);
    if (usageRequest() !== usageThread) syncUsageRoute();
    const next = active ? editor : null;
    if (next !== composer) {
      composerSize.disconnect();
      composer = next;
      if (composer) composerSize.observe(composer);
    }
    const frame = editor?.closest(selectors.frame) || scene?.querySelector(selectors.frame);
    if (frame !== surface) {
      layoutSize.disconnect();
      surface = frame;
      if (surface) layoutSize.observe(surface);
    }
    const nextRoute = pageRoute();
    const nextSettings = [...(scene?.querySelectorAll(selectors.settings) ?? [])].find(element =>
      element.getClientRects().length && !element.closest('[hidden], [inert], [aria-hidden="true"]')) ?? null;
    const nextSettingsSlug = nextSettings?.getAttribute("data-settings-panel-slug") ?? null;
    const navigated = route !== nextRoute && /^\/(?:local|settings)(?:\/|$)/.test(nextRoute);
    const settingsChanged = nextSettings && (nextSettings !== settingsPanel || nextSettingsSlug !== settingsSlug);
    if (route !== undefined && (navigated || settingsChanged)) {
      animateNavigation(nextSettings?.querySelector("h1, h2"));
    }
    if (route !== nextRoute) {
      clearQuestionHighlight();
      route = nextRoute;
      updateLiveScene();
    }
    settingsPanel = nextSettings;
    settingsSlug = nextSettingsSlug;
    dock.dataset.mode = readMode();
    dock.dataset.tone = lighting.tone;
    previewEntrance.disabled = !enabled || !allowMotion();
    if (!allowMotion()) stopEntrance();
    if (active && enabled) {
      if (!document.adoptedStyleSheets.includes(sheets[0])) document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheets[0]];
      root.dataset.tideglass = dock.dataset.mode;
      root.dataset.tgSpectrum = lighting.tone;
      root.dataset.tgGeometry = lighting.geometry;
      root.style.setProperty("--tg-field-level", lighting.strength + "%");
      if (!chrome.isConnected) document.body.append(chrome);
      optics.surface((frame || scene || document.documentElement).getBoundingClientRect(), {
        mode: dock.dataset.mode,
        tone: lighting.tone,
        geometry: lighting.geometry,
        strength: lighting.strength / 100,
        motion: allowMotion() && (!mac || focused),
      });
      const local = Boolean(localThread());
      setMetricsAnchor(local ? editorRoot ?? null : null, local);
      placeStudio(scene, frame?.querySelector(selectors.conversation));
      firstEntrance();
    } else {
      clearSkinSettings();
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => sheet !== sheets[0]);
      optics.surface(null, {});
      setMetricsAnchor(null);
      stopEntrance();
      unreserve();
      chrome.remove();
    }
    if (active && !dock.isConnected) document.body.append(dock);
    if (active && !usageDock.isConnected) document.body.append(usageDock);
    usageDock.dataset.mode = dock.dataset.mode;
    usageDock.dataset.tone = lighting.tone;
    dock.toggleAttribute("data-tg-hidden", !active);
    if (active && (before !== active || mac)) updatePosition(position);
    if (!studio.hasAttribute("data-tg-hidden") || panelOpen) updateOutline();
    queueRim();
  }

  function scheduleRefresh() {
    if (!refreshFrame) refreshFrame = requestAnimationFrame(refresh);
  }

  function latestCompletion() {
    const completed = activity.completed;
    return completed?.thread === localThread() ? completed : null;
  }

  function hashTurn(value) {
    if (!turnHashes.has(value)) {
      if (turnHashes.size >= 128) turnHashes.delete(turnHashes.keys().next().value);
      const hash = crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))
        .then((bytes) => [...new Uint8Array(bytes, 0, 8)].map((byte) => byte.toString(16).padStart(2, "0")).join(""))
        .catch(() => null);
      turnHashes.set(value, hash);
    }
    return turnHashes.get(value);
  }

  function questionTurn(anchor, region) {
    const marker = anchor.closest("[data-content-search-turn-key], [data-turn-key]");
    if (!marker || !region.contains(marker)) return null;
    const key = marker.dataset.contentSearchTurnKey || marker.dataset.turnKey;
    return key && key.length <= 128 && !key.startsWith("turn-index-") ? key : null;
  }

  async function locateQuestion(turn) {
    if (!crypto.subtle) return null;
    const region = surface?.querySelector(selectors.conversation);
    if (!region) return null;
    const selector = '[data-local-conversation-user-anchor="true"]';
    const anchors = region.querySelectorAll(selector);
    if (anchors.length > 128) return null;
    const keys = new Set([...anchors].map((anchor) => questionTurn(anchor, region)).filter(Boolean));
    const digests = new Map(await Promise.all([...keys].map(async (key) => [key, await hashTurn(key)])));
    if (region !== surface?.querySelector(selectors.conversation)) return null;
    const current = region.querySelectorAll(selector);
    if (current.length > 128) return null;
    let question = null;
    for (const anchor of current) {
      const key = questionTurn(anchor, region);
      if (key && !digests.has(key)) return null;
      if (digests.get(key) !== turn || anchor.closest('[hidden], [inert], [aria-hidden="true"]') ||
          !anchor.getClientRects().length) continue;
      if (question) return null;
      question = anchor;
    }
    return question;
  }

  function showQuestion(question) {
    const fromUsage = !usagePanel.hidden;
    toggleUsage(false);
    togglePanel(false);
    (fromUsage ? readout : handle).focus({ preventScroll: true });
    question.scrollIntoView({ block: "center", behavior: allowMotion() ? "smooth" : "auto" });
    clearQuestionHighlight();
    if (enabled) {
      highlightedQuestion = question.querySelector("[data-user-message-bubble]") || question;
      highlightedQuestion.setAttribute("data-tg-question-target", "");
      questionHighlightTimer = setTimeout(clearQuestionHighlight, 2000);
    }
  }

  function clearQuestionHighlight() {
    clearTimeout(questionHighlightTimer);
    highlightedQuestion?.removeAttribute("data-tg-question-target");
    highlightedQuestion = null;
  }

  async function findUsageQuestion(thread, turn, jump = false) {
    const stillEligible = () => !usagePanel.hidden && !signal.aborted &&
      thread === usageRequest() && thread === usageThread &&
      usageSnapshot?.history.filter((record) => record.turn === turn).length === 1;
    if (!turn || !/^[a-f0-9]{16}$/.test(turn) || !stillEligible()) return false;
    const revision = usageRevision;
    const question = await locateQuestion(turn);
    if (!question || revision !== usageRevision || !stillEligible()) return false;
    if (jump) showQuestion(question);
    return true;
  }

  function updateRecap() {
    const scan = ++recapScan;
    const completed = latestCompletion();
    recap.hidden = !completed;
    if (!completed) {
      recapJump.disabled = true;
      recapMetrics.textContent = "";
      recapMetrics.hidden = true;
      return;
    }
    const stamp = new Date(completed.at).toISOString();
    if (recapTime.dateTime !== stamp || recapTime.lang !== i18n.locale) {
      recapTime.lang = i18n.locale;
      recapTime.dateTime = stamp;
      recapTime.textContent = new Intl.DateTimeFormat(i18n.locale, { dateStyle: "short", timeStyle: "short" }).format(completed.at);
    }
    const readings = usageEnabled && usageThread === completed.thread
      ? usageSnapshot?.history?.filter(({ turn }) => turn === completed.turn) : null;
    const metrics = readings?.length === 1 ? readings[0] : null;
    recapMetrics.hidden = !metrics;
    recapMetrics.textContent = metrics ? i18n.text("recap.metrics", {
      output: i18n.number(metrics.output), seconds: i18n.number(metrics.seconds, "decimal"),
    }) : "";
    if (!panelOpen || recap.parentElement.hidden) return;
    locateQuestion(completed.turn).then((question) => {
      if (scan !== recapScan || signal.aborted) return;
      recapJump.disabled = !question;
      recapState.hidden = Boolean(question);
    });
  }

  listen(recapJump, "click", async () => {
    const completed = latestCompletion();
    if (!completed) return;
    const question = await locateQuestion(completed.turn);
    if (question && latestCompletion()?.turn === completed.turn && localThread() === completed.thread) {
      showQuestion(question);
    } else {
      updateRecap();
    }
  });

  function updateOutline() {
    const region = surface?.querySelector(selectors.conversation);
    if (panelOpen && !recap.parentElement.hidden) updateRecap();
    if (!usagePanel.hidden) renderUsage.updateCompareLinks();
    const items = [...(region?.querySelectorAll("[data-user-message-bubble]") ?? [])].slice(-12)
      .map((message) => ({ message, label: message.textContent.trim().replace(/\s+/g, " ").slice(0, 84) }))
      .filter(({ label }) => label);
    if (lastOutline.length === items.length && lastOutline.every((item, index) => item.message === items[index].message && item.label === items[index].label)) return;
    lastOutline = items;
    outline.replaceChildren();
    studioList.replaceChildren();
    outlineSection.hidden = items.length === 0;
    updateOutlineCount();
    for (const [index, { message, label }] of items.entries()) {
      for (const list of [outline, studioList]) {
        const link = document.createElement("button");
        link.type = "button";
        link.textContent = (index + 1) + " · " + label;
        link.title = label;
        link.addEventListener("click", () => message.scrollIntoView({ block: "center", behavior: allowMotion() ? "smooth" : "auto" }));
        list.append(link);
      }
    }
  }

  function updateOutlineCount() {
    const count = lastOutline.length;
    studioCount.textContent = count ? i18n.text("outline.count", { count: i18n.number(count) }) : i18n.text("outline.empty");
  }

  function togglePanel(open) {
    if (open === panelOpen) return;
    stopAnimation(panel);
    panelOpen = open;
    if (!open && rulePreview) {
      rulePreview = "";
      updateLiveScene();
    }
    handle.setAttribute("aria-expanded", String(open));
    if (mac) panel.inert = !open;
    if (open) {
      toggleUsage(false);
      panel.hidden = false;
      if (!enabled) activateTab(effectsTab);
      updateOutline();
      updatePosition(position);
      if (!mac) playPulse();
    }
    const settle = () => {
      panel.hidden = !panelOpen;
      if (!panelOpen) panel.scrollTop = 0;
    };
    if (mac && canAnimate()) {
      const offset = (panel.hasAttribute("data-below") ? -6 : 6) * amplitude();
      const tucked = { opacity: 0, transform: "translateY(" + offset + "px) scale(.98)" };
      const shown = { opacity: 1, transform: "translateY(0) scale(1)" };
      animate(panel, open ? [tucked, shown] : [shown, tucked], open ? 170 : 125, settle);
    } else settle();
  }

  function toggleUsage(open, restoreFocus = false) {
    if (open === !usagePanel.hidden) return;
    if (open && readout.hidden) return;
    stopAnimation(usagePanel);
    usagePanel.hidden = !open;
    usageDock.toggleAttribute("data-tg-hidden", !open);
    readout.setAttribute("aria-expanded", String(open));
    if (open) {
      togglePanel(false);
      placeUsage();
      usageClose.focus({ preventScroll: true });
      if (canAnimate()) animate(usagePanel, [{ opacity: .86, transform: "translateY(3px)" }, { opacity: 1 }], 150);
    } else {
      usagePanel.scrollTop = 0;
      if (restoreFocus) readout.focus({ preventScroll: true });
    }
    renderUsage.updateCompareLinks();
  }

  function activateTab(tab) {
    if (tab.id !== "tg-tab-effects" && rulePreview) {
      rulePreview = "";
      updateLiveScene();
    }
    for (const item of tabs) {
      const selected = item === tab;
      item.tabIndex = selected ? 0 : -1;
      item.setAttribute("aria-selected", String(selected));
      const view = shadow.getElementById(item.getAttribute("aria-controls"));
      const wasHidden = view.hidden;
      view.hidden = !selected;
      if (!selected) stopAnimation(view);
      else if (wasHidden && panelOpen && canAnimate()) {
        animate(view, [{ opacity: .84, transform: "translateY(2px)" },
          { opacity: 1, transform: "translateY(0)" }], 135);
      }
    }
    panel.scrollTop = 0;
    updatePosition(position);
    updateRecap();
  }

  function bridge(kind, text) {
    if (typeof globalThis.tideglassNativeAction !== "function") {
      setDraftStatus("draft.unavailable");
      return false;
    }
    globalThis.tideglassNativeAction(JSON.stringify({ kind, text }));
    return true;
  }

  function setDraftStatus(key) {
    draftStatus = key;
    status.textContent = key ? i18n.text(key) : "";
  }

  listen(handle, "pointerdown", (event) => {
    if (event.button !== 0 || !position) return;
    stopAnimation(handle);
    clickWasDrag = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: { ...position } };
    handle.setPointerCapture(event.pointerId);
  });
  listen(window, "pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!clickWasDrag && Math.hypot(dx, dy) < 5) return;
    clickWasDrag = true;
    if (panelOpen) togglePanel(false);
    updatePosition({ x: drag.origin.x + dx, y: drag.origin.y + dy });
  }, { capture: true, passive: true });
  const stopDrag = (event) => {
    if (drag?.id !== event.pointerId) return;
    if (clickWasDrag) {
      savePreferences();
      if (mac && event.type === "pointerup" && canAnimate()) {
        const scale = 1 - .045 * amplitude();
        animate(handle, [{ transform: "scale(" + scale + ")" }, { transform: "scale(1.015)", offset: .62 },
          { transform: "scale(1)" }], 180);
      }
    }
    drag = null;
  };
  listen(window, "pointerup", stopDrag, { capture: true });
  listen(window, "pointercancel", stopDrag, { capture: true });
  listen(handle, "lostpointercapture", stopDrag);
  listen(handle, "click", (event) => {
    if (clickWasDrag && event.detail !== 0) { clickWasDrag = false; return; }
    togglePanel(!panelOpen);
  });
  listen(handle, "keydown", (event) => {
    if (event.key === "Escape" && panelOpen) {
      event.preventDefault();
      event.stopPropagation();
      togglePanel(false);
      return;
    }
    const delta = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!delta || !position) return;
    event.preventDefault();
    const step = event.shiftKey ? 24 : 8;
    updatePosition({ x: position.x + step * delta[0], y: position.y + step * delta[1] });
    savePreferences();
  });
  listen(panel, "keydown", (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    togglePanel(false);
    handle.focus();
  });
  listen(shadow.querySelector(".close"), "click", () => { togglePanel(false); handle.focus(); });
  listen(usageClose, "click", () => toggleUsage(false, true));
  listen(usagePanel, "keydown", (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    toggleUsage(false, true);
  });
  for (const [index, tab] of tabs.entries()) {
    listen(tab, "click", () => activateTab(tab));
    listen(tab, "keydown", (event) => {
      const next = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      activateTab(tabs[next]);
      tabs[next].focus();
    });
  }
  listen(readout, "click", () => toggleUsage(usagePanel.hidden, true));
  listen(input, "input", () => { ask.disabled = !input.value.trim(); setDraftStatus(""); });
  listen(ask, "click", (event) => {
    const text = input.value.trim();
    if (!event.isTrusted || !text) return;
    if (bridge("draft", text)) setDraftStatus("draft.confirm");
  });
  listen(shadow.querySelector(".connect"), "click", (event) => { if (event.isTrusted) bridge("connect"); });
  const selects = { tone: ".spectrum", layout: ".layout", motion: ".motion", geometry: ".geometry" };
  if (mac) {
    const live = shadow.querySelector('.motion option[value="live"]');
    live.dataset.i18n = "effects.gentle";
    const enhanced = document.createElement("option");
    enhanced.value = "enhanced";
    enhanced.dataset.i18n = "effects.enhanced";
    live.after(enhanced);
  }
  const ranges = { strength: ".strength", rim: ".rim-strength" };
  const rangeLabels = { strength: ".strength-value", rim: ".rim-value" };
  const entranceControl = shadow.querySelector(".entrance-enabled");
  const previewEntrance = shadow.querySelector(".preview-entry");
  const usageControl = usagePanel.querySelector(".usage-enabled");
  const toggle = shadow.querySelector(".toggle");
  const rulePanel = shadow.querySelector(".scene-rules");
  const ruleRows = shadow.querySelector(".rule-rows");
  const ruleSummary = shadow.querySelector(".rule-summary");
  const ruleStatus = shadow.querySelector(".rule-state");
  const ruleControls = rulePhases.map((phase) => {
    const row = document.createElement("div");
    row.className = "rule-row";
    row.dataset.rulePhase = phase;
    const label = document.createElement("label");
    label.htmlFor = "tg-rule-" + phase;
    const phaseKey = "rules." + phase;
    label.dataset.i18n = phaseKey;
    const select = document.createElement("select");
    select.id = label.htmlFor;
    for (const scene of ["", ...Object.keys(scenes)]) {
      const option = document.createElement("option");
      option.value = scene;
      option.dataset.i18n = scene ? "scene." + scene : "rules.keep";
      select.append(option);
    }
    select.value = rules[phase];
    const preview = document.createElement("button");
    preview.type = "button";
    preview.className = "secondary rule-preview";
    row.append(label, select, preview);
    ruleRows.append(row);
    listen(select, "change", () => {
      rules[phase] = select.value;
      if (!select.value && rulePreview === phase) rulePreview = "";
      if (taskStage()?.phase === phase) manualStage = "";
      savePreferences();
      updateLiveScene();
    });
    listen(preview, "click", () => {
      rulePreview = rulePreview === phase ? "" : phase;
      updateLiveScene();
    });
    return { phase, phaseKey, row, preview };
  });
  listen(rulePanel, "toggle", () => {
    if (!rulePanel.open && rulePreview) {
      rulePreview = "";
      updateLiveScene();
    }
  });

  function taskStage() {
    const current = activity.current;
    return current?.thread === localThread() && Object.hasOwn(rules, current?.phase) ? current : null;
  }

  function stageKey(stage) {
    return stage ? [stage.thread, stage.phase, stage.turn ?? ""].join("/") : "";
  }

  function updateLiveScene() {
    const thread = localThread();
    if (ruleThread !== thread) {
      ruleThread = thread;
      rulePreview = "";
    }
    const stage = taskStage();
    const currentStage = stageKey(stage);
    if (manualStage !== currentStage) manualStage = "";
    const phase = enabled ? rulePreview || (!manualStage && stage?.phase) : "";
    const scene = rules[phase];
    const next = scenes[scene] || preferences;
    if (lighting !== next) {
      lighting = next;
      if (!allowMotion()) stopMotion();
      renderPet();
      scheduleRefresh();
    }
    const sceneKey = scene && ("scene." + scene);
    const sceneName = sceneKey ? i18n.text(sceneKey) : "";
    ruleSummary.textContent = sceneName;
    const message = scene ? (rulePreview ? "rules.previewState" : "rules.liveState") :
      (manualStage ? "rules.manual" : activity.connected ? "rules.help" : "rules.connect");
    const text = i18n.text(message, { scene: sceneName });
    if (ruleStatus.textContent !== text) ruleStatus.textContent = text;
    for (const control of ruleControls) {
      const previewing = control.phase === rulePreview;
      control.row.toggleAttribute("data-active", Boolean(scene) && control.phase === phase);
      control.preview.disabled = !enabled || !rules[control.phase];
      control.preview.setAttribute("aria-pressed", String(previewing));
      control.preview.textContent = previewing ? "■" : "▷";
      control.preview.setAttribute("aria-label", i18n.text(previewing ? "rules.endPreview" : "rules.preview",
        { phase: i18n.text(control.phaseKey) }));
    }
  }
  const sceneButtons = [...shadow.querySelectorAll("button[data-scene]")];
  const customScene = shadow.querySelector(".scene-custom");
  const undoScene = shadow.querySelector(".scene-undo");
  const recipes = createSceneRecipes(mac);
  const recipeText = shadow.getElementById("tg-scene-recipe");
  const recipeFile = shadow.getElementById("tg-scene-file");
  const recipeImport = shadow.querySelector(".recipe-import");
  const recipeDrop = shadow.querySelector(".recipe-drop");
  const recipePaste = shadow.querySelector(".recipe-paste");
  const dataView = shadow.getElementById("tg-view-data");
  const recipeCheck = shadow.querySelector(".recipe-check");
  const recipePreview = shadow.querySelector(".recipe-preview");
  const recipeSwatch = shadow.querySelector(".recipe-swatch");
  const recipeValues = [...shadow.querySelectorAll("[data-recipe-value]")];
  const recipeApply = shadow.querySelector(".recipe-apply");
  const recipeStatus = shadow.querySelector(".recipe-status");
  const dataUndo = shadow.querySelector(".data-undo");
  const usageExport = usagePanel.querySelector(".usage-export");
  const usageExportStatus = usagePanel.querySelector(".data-usage-status");
  recipeText.maxLength = recipes.maxLength + 1;
  let sceneChange = null;
  let checkedRecipe = null;
  let recipeRevision = 0;
  let recipeStatusKey = "";
  let usageExportStatusKey = "";

  function setRecipeStatus(key) {
    recipeStatusKey = key;
    recipeStatus.textContent = key ? i18n.text(key) : "";
  }

  function renderRecipePreview() {
    recipePreview.hidden = !checkedRecipe;
    if (!checkedRecipe) return;
    const { settings, motionAdjusted } = checkedRecipe;
    const { geometry, tone, layout, strength, rim } = settings;
    Object.assign(recipeSwatch.dataset, { geometry, tone, layout });
    recipeSwatch.style.setProperty("--tg-recipe-strength", String(strength / 100));
    recipeSwatch.style.setProperty("--tg-recipe-rim", rim + "%");
    for (const output of recipeValues) {
      const key = output.dataset.recipeValue;
      const value = settings[key];
      if (Object.hasOwn(selects, key)) {
        const option = [...shadow.querySelector(selects[key]).options].find(item => item.value === value);
        output.textContent = i18n.text(option.dataset.i18n);
      } else {
        output.textContent = i18n.number(value / 100, "percent");
      }
    }
    shadow.querySelector(".recipe-motion-note").hidden = !motionAdjusted;
  }

  function resetRecipeCheck() {
    recipeRevision++;
    checkedRecipe = null;
    recipeText.removeAttribute("aria-invalid");
    recipeCheck.disabled = !recipeText.value.trim();
    renderRecipePreview();
    setRecipeStatus("");
  }

  function checkRecipe() {
    checkedRecipe = recipes.decode(recipeText.value);
    if (checkedRecipe) recipeText.removeAttribute("aria-invalid");
    else recipeText.setAttribute("aria-invalid", "true");
    setRecipeStatus(checkedRecipe ? "" : "recipe.invalid");
    renderRecipePreview();
    if (checkedRecipe && panelOpen && !dataView.hidden) recipeApply.focus();
  }

  async function previewFile(file) {
    recipeText.value = "";
    resetRecipeCheck();
    if (!file || !/\.json$/i.test(file.name) || file.size > recipes.maxLength) {
      setRecipeStatus("recipe.invalid");
      return;
    }
    const revision = recipeRevision;
    try {
      const text = await file.text();
      if (signal.aborted || revision !== recipeRevision) return;
      recipeText.value = text;
      resetRecipeCheck();
      checkRecipe();
    } catch {
      if (!signal.aborted && revision === recipeRevision) setRecipeStatus("data.fileRead");
    }
  }

  function requestDownload(content, type, name, owner = shadow) {
    const link = document.createElement("a");
    try {
      link.href = "data:" + type + "," + encodeURIComponent(content);
      link.download = name;
      link.hidden = true;
      owner.append(link);
      link.click();
      return "data.download";
    } catch {
      return "data.downloadFailed";
    } finally {
      link.remove();
    }
  }

  function usageCsv() {
    const snapshot = usageThread && usageThread === usageRequest() ? usageSnapshot : null;
    if (!snapshot) return null;
    const count = value => Number.isSafeInteger(value) && value >= 0 ? value : "";
    const totals = ["input", "output", "cached", "total", "context", "capacity"].map(key => count(snapshot[key]));
    const header = [
      "scope", "turn_in_sample", "input_tokens", "output_tokens", "cached_input_tokens", "total_tokens",
      "context_tokens", "context_window_tokens", "duration_seconds", "average_output_tokens_per_second",
    ];
    const rows = totals.some(value => value !== "") ? [["thread", "", ...totals, "", ""]] : [];
    for (const [index, entry] of (snapshot.history ?? []).entries()) {
      const output = count(entry?.output);
      const seconds = entry?.seconds;
      if (output === "" || !Number.isFinite(seconds) || seconds <= 0) continue;
      const rate = output / seconds;
      rows.push(["turn", index + 1, "", output, "", "", "", "", seconds, Number.isFinite(rate) ? rate.toFixed(2) : ""]);
    }
    if (!rows.length) return null;
    return [header, ...rows].map(row => row.join(",")).join("\r\n") + "\r\n";
  }

  function updateUsageExport() {
    const canExport = Boolean(usageCsv());
    usageExport.disabled = !canExport;
    usageExportStatus.textContent = canExport && usageExportStatusKey ? i18n.text(usageExportStatusKey) : "";
  }

  function updateControls() {
    const currentScene = Object.keys(scenes).find(name => recipes.same(preferences, scenes[name]));
    if (sceneChange && !recipes.same(preferences, sceneChange.applied)) sceneChange = null;
    for (const button of sceneButtons) button.setAttribute("aria-pressed", String(button.dataset.scene === currentScene));
    customScene.hidden = Boolean(currentScene);
    undoScene.hidden = !sceneChange;
    dataUndo.hidden = sceneChange?.source !== recipeImport;
    for (const [key, selector] of Object.entries({ ...selects, ...ranges })) shadow.querySelector(selector).value = preferences[key];
    for (const [key, selector] of Object.entries(rangeLabels)) {
      shadow.querySelector(selector).value = i18n.number(preferences[key] / 100, "percent");
    }
    entranceControl.checked = preferences.entrance;
    usageControl.checked = usageEnabled;
  }

  function visualsChanged({ manual = true } = {}) {
    if (manual) {
      rulePreview = "";
      const stage = taskStage();
      if (rules[stage?.phase]) manualStage = stageKey(stage);
    }
    updateLiveScene();
    updateControls();
    savePreferences();
    if (!allowMotion()) {
      stopMotion();
      if (mac) optics.suspend(true);
    }
    renderPet();
    scheduleRefresh();
  }

  function applyScene(settings, source) {
    if (!recipes.same(preferences, settings)) {
      sceneChange = { applied: settings, previous: recipes.settingsOf(preferences), source };
      Object.assign(preferences, settings);
    }
    visualsChanged();
  }

  for (const button of sceneButtons) {
    listen(button, "click", () => applyScene(scenes[button.dataset.scene], button));
  }
  function restoreScene(fromData) {
    if (!sceneChange) return;
    const { previous, source } = sceneChange;
    sceneChange = null;
    Object.assign(preferences, previous);
    visualsChanged();
    const selected = sceneButtons.find(button => button.getAttribute("aria-pressed") === "true");
    (fromData ? recipeImport : selected || (source === recipeImport ? shadow.getElementById("tg-tab-effects") : source)).focus();
  }
  listen(undoScene, "click", () => restoreScene(false));
  listen(dataUndo, "click", () => restoreScene(true));
  listen(recipeImport, "click", () => recipeFile.click());
  listen(recipeFile, "change", () => {
    const file = recipeFile.files?.[0];
    recipeFile.value = "";
    if (file) void previewFile(file);
  });
  listen(recipeDrop, "dragover", (event) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    recipeDrop.setAttribute("data-over", "");
  });
  listen(recipeDrop, "dragleave", (event) => {
    if (!recipeDrop.contains(event.relatedTarget)) recipeDrop.removeAttribute("data-over");
  });
  listen(recipeDrop, "drop", (event) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    recipeDrop.removeAttribute("data-over");
    void previewFile(event.dataTransfer.files.length === 1 ? event.dataTransfer.files[0] : null);
  });
  listen(shadow.querySelector(".recipe-export"), "click", (event) => {
    if (!event.isTrusted) return;
    setRecipeStatus(requestDownload(recipes.encode(preferences) + "\n", "application/json", "codex-prism-scene.json"));
  });
  listen(usageExport, "click", (event) => {
    if (!event.isTrusted) return;
    const csv = usageCsv();
    if (!csv) return;
    usageExportStatusKey = requestDownload(csv, "text/csv;charset=utf-8", "codex-prism-usage.csv", usageShadow);
    updateUsageExport();
  });
  listen(recipeText, "input", resetRecipeCheck);
  listen(shadow.querySelector(".recipe-copy"), "click", async (event) => {
    if (!event.isTrusted) return;
    const text = recipes.encode(preferences);
    recipeText.value = text;
    resetRecipeCheck();
    try {
      await navigator.clipboard.writeText(text);
      if (!signal.aborted && recipeText.value === text && !recipeStatusKey) setRecipeStatus("recipe.copied");
    } catch {
      if (signal.aborted || recipeText.value !== text || recipeStatusKey) return;
      if (panelOpen && !dataView.hidden) {
        recipePaste.open = true;
        recipeText.focus();
        recipeText.select();
        setRecipeStatus("recipe.select");
      }
    }
  });
  listen(recipeCheck, "click", checkRecipe);
  listen(recipeApply, "click", () => {
    if (!checkedRecipe) return;
    applyScene(checkedRecipe.settings, recipeImport);
    checkedRecipe = null;
    recipeImport.focus();
    renderRecipePreview();
    setRecipeStatus("recipe.applied");
  });
  for (const [key, selector] of Object.entries(selects)) {
    listen(shadow.querySelector(selector), "change", (event) => { preferences[key] = event.target.value; visualsChanged(); });
  }
  for (const [key, selector] of Object.entries(ranges)) {
    listen(shadow.querySelector(selector), "input", (event) => {
      preferences[key] = percent(event.target.valueAsNumber, defaults[key]);
      visualsChanged();
    });
  }
  listen(studioShadow.querySelector(".close"), "click", () => { preferences.layout = "classic"; visualsChanged(); });
  listen(entranceControl, "change", (event) => {
    preferences.entrance = event.target.checked;
    if (!preferences.entrance) stopEntrance();
    visualsChanged({ manual: false });
  });
  listen(previewEntrance, "click", playEntrance);
  listen(shadow.querySelector(".reset-effects"), "click", () => {
    sceneChange = null;
    Object.assign(preferences, defaults);
    visualsChanged();
  });
  listen(usageControl, "change", (event) => {
    if (!event.isTrusted) { usageControl.checked = usageEnabled; return; }
    const checked = usageControl.checked;
    try { localStorage.setItem(usageKey, String(checked)); } catch {}
    setUsageEnabled(checked);
  });
  listen(window, "storage", (event) => {
    if (!event.isTrusted || event.storageArea !== localStorage) return;
    if (event.key === usageKey || event.key === null) setUsageEnabled(localStorage.getItem(usageKey) !== "false");
    if (event.key === enabledKey || event.key === null) setPrismEnabled(localStorage.getItem(enabledKey) !== "false");
  });
  listen(toggle, "click", (event) => {
    if (!event.isTrusted) return;
    const next = !enabled;
    try { localStorage.setItem(enabledKey, String(next)); } catch {}
    setPrismEnabled(next);
  });

  function setPrismEnabled(value) {
    if (enabled === value) return;
    enabled = value;
    if (!enabled) {
      clearQuestionHighlight();
      toggleUsage(false);
      if (panelOpen) {
        activateTab(effectsTab);
        toggle.focus({ preventScroll: true });
      }
    }
    rulePreview = "";
    updateLiveScene();
    if (!enabled) {
      stopMotion();
      optics.suspend();
    }
    updateToggleLabel();
    syncUsageRoute();
    scheduleRefresh();
  }

  listen(window, "pointermove", (event) => {
    pointer = { x: event.clientX, y: event.clientY };
    if (active && enabled) {
      if (canAnimate()) optics.point(pointer.x, pointer.y);
      queueRim();
    }
  }, { passive: true });
  listen(window, "pointerdown", (event) => {
    if (event.button === 0 && active && enabled && surface?.contains(event.target)) optics.ripple(event.clientX, event.clientY);
  }, { passive: true });
  listen(window, "resize", () => { updatePosition(position); scheduleRefresh(); });
  listen(window, "blur", () => {
    focused = false;
    if (drag) stopDrag({ pointerId: drag.id });
    pointer = null;
    if (mac) {
      optics.suspend();
      stopMotion();
      scheduleRefresh();
    } else optics.suspend(true);
    queueRim();
  });
  if (mac) {
    listen(window, "focus", () => { focused = true; scheduleRefresh(); });
    if (window.visualViewport) {
      listen(window.visualViewport, "resize", scheduleRefresh);
    }
    function watchResolution() {
      const resolution = matchMedia("(resolution: " + window.devicePixelRatio + "dppx)");
      listen(resolution, "change", () => {
        renderPet();
        scheduleRefresh();
        watchResolution();
      }, { once: true });
    }
    watchResolution();
  }
  listen(systemPalette, "change", scheduleRefresh);
  listen(window, "languagechange", syncLanguage);
  listen(media, "change", () => {
    if (!allowMotion()) {
      stopMotion();
      if (mac) optics.suspend(true);
      renderPet();
    }
    scheduleRefresh();
  });
  listen(window, "hashchange", scheduleRefresh);
  listen(window, "popstate", scheduleRefresh);
  listen(document, "click", (event) => {
    if (event.isTrusted && !readout.contains(event.target) && !usageDock.contains(event.target)) toggleUsage(false);
  }, { capture: true, passive: true });
  listen(document, "scroll", queueRim, { capture: true, passive: true });
  listen(document, "focusin", queueRim);
  listen(document, "visibilitychange", () => {
    if (document.hidden) {
      pointer = null;
      stopMotion();
      optics.surface(null, {});
      renderPet();
    }
    scheduleRefresh();
  });

  const changes = new MutationObserver((batch) => {
    if (batch.some(({ target, attributeName }) => target === root && attributeName === "lang")) syncLanguage();
    const tab = batch.find(({ target, attributeName }) => attributeName === "aria-selected" &&
      target.matches('[role="tab"][aria-selected="true"]') && target.closest(selectors.scene));
    if (tab) animateNavigation(tab.target);
    if (batch.some(({ target }) => !dock.contains(target) && !chrome.contains(target) && !studio.contains(target) &&
        !readout.contains(target) && !usageDock.contains(target))) scheduleRefresh();
  });

  function updateActivityLabel() {
    const key = activity.phase === "idle" && !activity.connected ? "phase.disconnected" : "phase." + activity.phase;
    phaseLabel.textContent = i18n.text(key, { count: i18n.number(activity.count) });
  }

  function updateToggleLabel() {
    toggle.textContent = i18n.text(enabled ? "effects.pause" : "effects.resume");
    dock.toggleAttribute("data-tg-paused", !enabled);
  }

  function syncLanguage() {
    if (!root || !i18n.setLocale(root.lang || navigator.language)) return;
    for (const element of [dock, studio, usageDock, readout]) element.lang = i18n.locale;
    i18n.apply(shadow);
    i18n.apply(studioShadow);
    i18n.apply(usageShadow);
    readout.title = i18n.text("usage.footerOpen");
    usageLabel.textContent = i18n.text("tab.usage");
    updateActivityLabel();
    updateOutlineCount();
    updateToggleLabel();
    updateControls();
    setRecipeStatus(recipeStatusKey);
    renderRecipePreview();
    updateUsageExport();
    updateLiveScene();
    setDraftStatus(draftStatus);
    renderUsage(usageEnabled, usageThread, usageSnapshot, usageState);
    updateRecap();
    updatePosition(position);
  }

  function setActivity(next) {
    if (!next || !["idle", "working", "attention", "stopped", "interrupted"].includes(next.phase)) return;
    const old = activity.phase;
    activity = next;
    if (!ready) return;
    updateLiveScene();
    updateRecap();
    updateActivityLabel();
    dock.dataset.phase = next.phase;
    chrome.dataset.pulse = next.phase;
    shadow.querySelector(".connect").hidden = Boolean(next.connected);
    if (old !== next.phase) {
      renderPet();
      playPulse();
    }
  }

  function start() {
    if (ready || signal.aborted) return;
    root = document.documentElement;
    ready = true;
    changes.observe(root, { attributes: true, attributeFilter: ["class", "data-theme", "lang"] });
    changes.observe(document.body, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ["data-theme", "data-app-shell-workspace-layout", "data-app-shell-right-panel-full-width",
        "data-app-shell-trailing-sidebar-visible", "data-content-search-turn-key", "data-turn-key", "data-local-conversation-user-anchor",
        "data-settings-panel-slug", "aria-selected", "hidden"],
    });
    refresh();
    renderPet();
    setActivity(activity);
  }

  globalThis.__tideglassNative = {
    setActivity,
    localThread,
    usageRequest() {
      const thread = usageRequest();
      if (thread !== usageThread) {
        scheduleRefresh();
        return null;
      }
      return thread ? { thread, revision: usageRevision } : null;
    },
    setUsage,
    state() {
      if (ready && pageRoute() !== route) scheduleRefresh();
      return { ready, active, enabled, hasComposer: Boolean(composer), mounted: dock.isConnected,
        usageVisible: Boolean(usageSnapshot && usageThread === usageRequest() && readout.isConnected && !readout.hidden),
        phase: activity.phase, locale: i18n.locale, workbench: Boolean(reserved), optics: optics.state(),
        motion: preferences.motion, animations: animations.size };
    },
    destroy() {
      lifecycle.abort();
      clearQuestionHighlight();
      changes.disconnect();
      composerSize.disconnect();
      layoutSize.disconnect();
      for (const id of [refreshFrame, rimFrame]) cancelAnimationFrame(id);
      stopMotion();
      optics.destroy();
      setMetricsAnchor(null);
      unreserve();
      studio.remove();
      usageDock.remove();
      dock.remove();
      chrome.remove();
      if (root) clearSkinSettings();
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => sheet !== sheets[0]);
      delete globalThis.__tideglassNative;
    },
  };

  if (document.body) start();
  else listen(document, "DOMContentLoaded", start, { once: true });
}

module.exports = installRenderer;
