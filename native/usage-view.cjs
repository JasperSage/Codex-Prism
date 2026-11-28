"use strict";

function createUsageView(shadow, footer, i18n, animateBar) {
  const { number, text } = i18n;
  const readings = Object.fromEntries([...shadow.querySelectorAll("[data-reading]")].map((el) => [el.dataset.reading, el]));
  const message = shadow.querySelector(".usage-state");
  const data = shadow.querySelector(".usage-data");
  const meter = shadow.querySelector(".context-meter");
  const breakdown = shadow.querySelector(".usage-breakdown");
  const graph = shadow.querySelector(".turn-figure");
  const bars = shadow.querySelector(".turn-bars");
  const detail = shadow.querySelector(".turn-detail");
  let historyKey = "";
  let chartLocale;
  let selectedIndex = -1;

  function chart(history, newSnapshot) {
    const key = JSON.stringify(history);
    if (key === historyKey && chartLocale === i18n.locale) return;
    const changed = key !== historyKey;
    const focused = animateBar ? Array.from(bars.children).indexOf(shadow.activeElement) : -1;
    if (changed) selectedIndex = focused < 0 ? history.length - 1 : Math.min(focused, history.length - 1);
    historyKey = key;
    chartLocale = i18n.locale;
    graph.hidden = history.length === 0;
    const scale = Math.max(1, ...history.map((turn) => turn.output));
    const points = history.map(({ output, seconds }, index) => {
      const point = document.createElement("button");
      const label = text("usage.turnValue", { output: number(output), speed: number(output / seconds, "decimal") });
      point.type = "button";
      point.style.setProperty("--tg-bar", Math.max(3, output / scale * 100) + "%");
      const fill = document.createElement("span");
      fill.className = "bar-fill";
      fill.setAttribute("aria-hidden", "true");
      point.append(fill);
      point.title = label;
      point.setAttribute("aria-label", text("usage.turnLabel", { index: number(index + 1), value: label }));
      const select = () => {
        selectedIndex = index;
        detail.textContent = label;
        bars.querySelector("[data-selected]")?.removeAttribute("data-selected");
        point.setAttribute("data-selected", "");
      };
      point.addEventListener("focus", select);
      point.addEventListener("click", select);
      if (index === selectedIndex) {
        detail.textContent = label;
        point.setAttribute("data-selected", "");
      }
      return point;
    });
    bars.replaceChildren(...points);
    if (focused >= 0) points[Math.min(focused, points.length - 1)]?.focus({ preventScroll: true });
    if (changed && newSnapshot && points.length) animateBar?.(points.at(-1).firstElementChild);
  }

  return function renderUsage(enabled, thread, snapshot, newSnapshot = false) {
    message.hidden = Boolean(snapshot);
    data.hidden = !snapshot;
    if (!snapshot) {
      message.textContent = text(!enabled ? "usage.disabled" : thread ? "usage.waiting" : "usage.openThread");
      footer.textContent = text("usage.footerWaiting");
      chart([]);
      return;
    }
    const { total, input, output, cached, context, capacity, history } = snapshot;
    const ratio = context != null && capacity ? Math.round(context / capacity * 100) : null;
    const percentage = ratio == null ? null : number(ratio / 100, "percent");
    const last = history.at(-1);
    const speed = last ? number(last.output / last.seconds, "decimal") : null;
    readings.total.textContent = number(total);
    readings.context.textContent = percentage ?? "—";
    readings.window.textContent = ratio == null ? text("usage.windowMissing")
      : text("usage.window", { used: number(context), capacity: number(capacity) });
    readings.speed.textContent = speed ?? "—";
    meter.hidden = ratio == null;
    if (ratio != null) {
      const stop = Math.min(100, ratio);
      meter.setAttribute("aria-valuenow", String(stop));
      meter.setAttribute("aria-valuetext", percentage);
      meter.style.setProperty("--tg-context", stop + "%");
    }
    breakdown.textContent = text("usage.breakdown", { input: number(input), output: number(output), cached: number(cached) });
    footer.replaceChildren(...[
      percentage == null ? null : text("usage.footerContext", { percent: percentage }),
      total == null ? null : text("usage.footerTotal", { total: number(total, "compact") }),
      speed == null ? null : text("usage.footerSpeed", { speed }),
    ].filter(Boolean).map((label) => {
      const item = document.createElement("span");
      item.textContent = label;
      return item;
    }));
    if (!footer.childNodes.length) footer.textContent = text("usage.footerOpen");
    chart(history, newSnapshot);
  };
}

module.exports = createUsageView;
