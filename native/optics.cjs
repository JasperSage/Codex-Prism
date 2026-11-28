"use strict";

function createOpticalField(canvas, mac = false) {
  const context = canvas.getContext("2d");
  let area;
  let mode = "night";
  let tone = "ice";
  let geometry = "facets";
  let strength = .72;
  let motion = true;
  let exposed = false;
  let dpr = 1;
  let raf = 0;
  let lastFrame = 0;
  let frames = 0;
  let cursorAt = -Infinity;
  let destination = { x: 0, y: 0 };
  let lens = { x: 0, y: 0 };
  let waves = [];
  const frameInterval = mac ? 15 : 22;

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function colorStops() {
    if (tone === "amber") return ["231,161,126", "253,207,142", "191,142,254", "129,210,246"];
    if (tone === "mint") return ["72,165,226", "71,223,175", "141,227,153", "244,218,139"];
    return mode === "day"
      ? ["78,99,218", "127,92,221", "42,128,220", "35,149,172"]
      : ["92,145,247", "112,185,234", "101,234,218", "235,197,145"];
  }

  function draw(now) {
    const { width: w, height: h } = area;
    const cx = lens.x;
    const cy = lens.y;
    const bright = (mode === "day" ? .82 : 1) * strength;
    const fine = geometry === "linear";
    const curved = geometry === "ribbon";
    const colors = colorStops();
    const bendX = w * (fine ? .69 : .76) + cx * 28;
    const bendY = h * (fine ? .25 : .17) + cy * 21;
    const endY = h * (fine ? .42 : .61) + cy * 32;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, w, h);

    const wash = context.createRadialGradient(bendX, bendY, 3, bendX, bendY, Math.min(w * .61, h * .62));
    wash.addColorStop(0, "rgba(" + colors[2] + "," + bright * (fine ? .12 : .27) + ")");
    wash.addColorStop(.53, "rgba(" + colors[0] + "," + bright * .10 + ")");
    wash.addColorStop(1, "transparent");
    context.fillStyle = wash;
    context.fillRect(0, 0, w, h);

    const depth = fine ? 4 : curved ? 29 : 20;
    for (let band = 0; band < (fine ? 3 : colors.length); band++) {
      const offset = band * Math.min(14, w * .015);
      const gradient = context.createLinearGradient(w * .43, -18, w + 20, endY);
      gradient.addColorStop(0, "transparent");
      gradient.addColorStop(.43, "rgba(" + colors[band] + "," + bright * .40 + ")");
      gradient.addColorStop(.71, "rgba(" + colors[band] + "," + bright * .19 + ")");
      gradient.addColorStop(1, "transparent");
      const edge = w * .47 + offset * 1.42 + cx * 9;
      const pivotX = bendX - offset * .52;
      const pivotY = bendY + offset * .18;
      const end = endY + offset * .86;
      context.beginPath();
      context.moveTo(edge, -28);
      if (curved) context.bezierCurveTo(pivotX - w * .24, pivotY, pivotX + w * .17, pivotY - h * .1, w + 23, end);
      else { context.lineTo(pivotX, pivotY); context.lineTo(w + 23, end); }
      context.lineTo(w + 23, end + depth);
      if (curved) context.bezierCurveTo(pivotX + w * .16, pivotY - h * .06, pivotX - w * .25, pivotY + depth, edge - depth, -28);
      else { context.lineTo(pivotX - depth * .43, pivotY + depth * .55); context.lineTo(edge - depth, -28); }
      context.closePath();
      context.fillStyle = gradient;
      context.fill();
      context.strokeStyle = gradient;
      context.lineWidth = band === 2 ? 1.35 : .8;
      context.stroke();
    }

    const flare = context.createLinearGradient(w * .68, 0, w + 3, h * .39);
    flare.addColorStop(0, "transparent");
    flare.addColorStop(.41, "rgba(" + colors[3] + "," + bright * .63 + ")");
    flare.addColorStop(1, "transparent");
    context.strokeStyle = flare;
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(w * .68, -7);
    context.lineTo(bendX + 12, bendY - 17);
    context.lineTo(w + 6, h * .39);
    context.stroke();

    for (const wave of waves) {
      const t = clamp((now - wave.at) / 920, 0, 1);
      const spread = 17 + t * Math.min(w * .43, 345);
      context.beginPath();
      context.ellipse(wave.x, wave.y, spread, 12 + spread * .29, -.23, 0, Math.PI * 2);
      context.strokeStyle = "rgba(" + colors[wave.band] + "," + (1 - t) * bright * .44 + ")";
      context.lineWidth = 1.1 + (1 - t) * .8;
      context.stroke();
    }
    frames++;
  }

  function canAnimate() {
    return Boolean(area && exposed && motion && !document.hidden);
  }

  function tick(now) {
    raf = 0;
    if (!canAnimate()) return;
    if (now - cursorAt > 570) destination = { x: 0, y: 0 };
    waves = waves.filter((wave) => now - wave.at < 920);
    if (now - lastFrame >= frameInterval) {
      const easing = 1 - Math.pow(.82, Math.min(3, Math.max(1, (now - lastFrame) / frameInterval)));
      lens.x += (destination.x - lens.x) * easing;
      lens.y += (destination.y - lens.y) * easing;
      draw(now);
      lastFrame = now;
    }
    const moving = Math.hypot(destination.x - lens.x, destination.y - lens.y) > .008;
    if (moving || waves.length || now - cursorAt <= 570) raf = requestAnimationFrame(tick);
  }

  function wake() {
    if (!raf && canAnimate()) raf = requestAnimationFrame(tick);
  }

  function suspend(redraw = false) {
    cancelAnimationFrame(raf);
    raf = 0;
    lens = { x: 0, y: 0 };
    destination = { x: 0, y: 0 };
    cursorAt = -Infinity;
    waves = [];
    if (redraw && area && exposed && context) draw(performance.now());
  }

  function surface(rect, options) {
    if (!context || !rect || options.strength <= 0 || rect.width < 120 || rect.height < 140 || document.hidden) {
      suspend();
      canvas.hidden = true;
      canvas.width = 0;
      canvas.height = 0;
      area = undefined;
      exposed = false;
      return;
    }
    const next = {
      x: Math.max(0, rect.left),
      y: Math.max(0, rect.top),
      width: Math.min(innerWidth, rect.right) - Math.max(0, rect.left),
      height: Math.min(innerHeight, rect.bottom) - Math.max(0, rect.top),
    };
    if (next.width < 120 || next.height < 140) {
      surface(null, options);
      return;
    }
    const ratio = Math.min(devicePixelRatio || 1, mac ? 2 : 1.5, 2048 / next.width, 1250 / next.height);
    const resized = !area || next.width !== area.width || next.height !== area.height || ratio !== dpr;
    const repaint = resized || !exposed || mode !== options.mode || tone !== options.tone ||
      motion !== options.motion || strength !== options.strength || geometry !== options.geometry;
    area = next;
    dpr = ratio;
    mode = options.mode;
    tone = options.tone;
    geometry = options.geometry;
    strength = options.strength;
    motion = options.motion;
    exposed = true;
    canvas.hidden = false;
    canvas.style.left = area.x + "px";
    canvas.style.top = area.y + "px";
    canvas.style.width = area.width + "px";
    canvas.style.height = area.height + "px";
    if (resized) {
      canvas.width = Math.round(area.width * dpr);
      canvas.height = Math.round(area.height * dpr);
    }
    if (repaint) {
      if (!motion) suspend();
      draw(performance.now());
    }
  }

  return {
    surface,
    point(x, y) {
      if (!canAnimate() || x < area.x || y < area.y || x > area.x + area.width || y > area.y + area.height) return;
      destination = { x: clamp((x - area.x) / area.width * 2 - 1, -1, 1), y: clamp((y - area.y) / area.height * 2 - 1, -1, 1) };
      cursorAt = performance.now();
      wake();
    },
    ripple(x, y, band = 3) {
      if (!canAnimate() || x < area.x || y < area.y || x > area.x + area.width || y > area.y + area.height) return;
      waves = [...waves.slice(-2), { x: x - area.x, y: y - area.y, at: performance.now(), band }];
      wake();
    },
    suspend,
    state() { return { active: exposed, drawing: Boolean(raf), frames }; },
    destroy() { surface(null, {}); },
  };
}

module.exports = createOpticalField;
