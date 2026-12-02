"use strict";

function createUsageView(shadow, footer, i18n, animateBar, findQuestion) {
  const { number, text } = i18n;
  const readings = Object.fromEntries([...shadow.querySelectorAll("[data-reading]")].map((el) => [el.dataset.reading, el]));
  const message = shadow.querySelector(".usage-state");
  const data = shadow.querySelector(".usage-data");
  const meter = shadow.querySelector(".context-meter");
  const breakdown = shadow.querySelector(".usage-breakdown");
  const graph = shadow.querySelector(".turn-figure");
  const bars = shadow.querySelector(".turn-bars");
  const detail = shadow.querySelector(".turn-detail");
  const compare = shadow.querySelector(".turn-comparison");
  const picks = [...compare.querySelectorAll("select")];
  const picksRow = compare.querySelector(".compare-picks");
  const compareState = compare.querySelector(".compare-state");
  const compareTable = compare.querySelector(".compare-metrics");
  const rows = [...compareTable.tBodies[0].rows];
  const compareActions = compare.querySelector(".compare-actions");
  const jumps = [...compareActions.querySelectorAll("button")];
  const compareNote = compare.querySelector(".compare-note");
  let historyKey = "";
  let chartLocale;
  let selectedIndex = -1;
  let compareHistory = [];
  let compareThread;
  let compareKey;
  let compareLocale;
  let followingLatest = true;
  let compareScan = 0;

  const selectedTurns = () => picks.map((pick) => compareHistory[pick.selectedIndex]);

  function updateCompareLinks(reset = false) {
    const scan = ++compareScan;
    if (reset || compareActions.hidden) {
      for (const button of jumps) button.disabled = true;
    }
    if (compareActions.hidden || compare.closest(".panel").hidden) return;
    const matching = selectedTurns();
    Promise.all(matching.map((item) => item?.turn ? findQuestion(compareThread, item.turn) : false)).then((found) => {
      if (scan !== compareScan) return;
      for (const [index, button] of jumps.entries()) button.disabled = !found[index];
    });
  }

  function renderPair() {
    const [baseline, candidate] = selectedTurns();
    const different = baseline && candidate && baseline !== candidate;
    compareState.hidden = Boolean(different);
    compareState.textContent = different ? "" : text(compareHistory.length < 2 ? "compare.empty" : "compare.same");
    compareTable.hidden = compareActions.hidden = compareNote.hidden = !different;
    if (different) {
      const comparison = [
        [baseline.output, candidate.output, 0],
        [baseline.seconds, candidate.seconds, 1],
        [baseline.output / baseline.seconds, candidate.output / candidate.seconds, 1],
      ];
      for (const [i, [before, after, digits]] of comparison.entries()) {
        const style = digits ? "decimal" : "integer";
        const delta = new Intl.NumberFormat(i18n.locale, {
          minimumFractionDigits: digits, maximumFractionDigits: digits, signDisplay: "exceptZero",
        });
        rows[i].cells[1].textContent = number(before, style);
        rows[i].cells[2].textContent = number(after, style);
        rows[i].cells[3].textContent = delta.format(after - before);
      }
      for (const [index, item] of [baseline, candidate].entries()) {
        jumps[index].setAttribute("aria-label", text("compare.jumpLabel", { index: number(item.index + 1) }));
      }
    }
    updateCompareLinks(true);
  }

  function renderComparison(thread, history) {
    if (compareThread === thread && compareKey === historyKey && compareLocale === i18n.locale) return;
    if (compareThread !== thread) followingLatest = true;
    const previous = selectedTurns();
    const previousKey = compareKey;
    compareHistory = history.map((item, index) => ({ ...item, index })).filter(({ output, seconds }) =>
      Number.isSafeInteger(output) && output >= 0 && Number.isFinite(seconds) && seconds > 0);
    compareThread = thread;
    compareKey = historyKey;
    compareLocale = i18n.locale;
    picksRow.hidden = compareHistory.length < 2;
    const stay = previous.map((item) => {
      if (!item) return -1;
      if (previousKey === compareKey) return compareHistory.findIndex(({ index }) => index === item.index);
      if (!item.turn) return -1;
      const matches = compareHistory.filter(({ turn }) => turn === item.turn);
      return matches.length === 1 ? compareHistory.indexOf(matches[0]) : -1;
    });
    if (stay.includes(-1)) followingLatest = true;
    const indices = followingLatest ? [compareHistory.length - 2, compareHistory.length - 1] : stay;
    for (const [i, pick] of picks.entries()) {
      pick.replaceChildren(...compareHistory.map(({ index }, offset) =>
        new Option(text("compare.turn", { index: number(index + 1) }), String(offset))));
      pick.selectedIndex = indices[i] ?? -1;
    }
    renderPair();
  }

  for (const pick of picks) {
    pick.addEventListener("change", () => { followingLatest = false; renderPair(); });
  }
  for (const [index, button] of jumps.entries()) {
    button.addEventListener("click", async (event) => {
      const turn = selectedTurns()[index]?.turn;
      if (event.isTrusted && turn && !await findQuestion(compareThread, turn, true)) updateCompareLinks(true);
    });
  }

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

  function renderUsage(enabled, thread, snapshot, state, newSnapshot = false) {
    message.hidden = Boolean(snapshot);
    data.hidden = !snapshot;
    if (!snapshot) {
      message.textContent = text(!enabled ? "usage.disabled" : !thread ? "usage.openThread" :
        state === "missing" ? "usage.missing" : "usage.waiting");
      footer.textContent = text(!enabled ? "usage.footerDisabled" : state === "missing" ? "usage.footerMissing" : "usage.footerWaiting");
      chart([]);
      renderComparison(thread, []);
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
      ["context", percentage == null ? null : text("usage.footerContext", { percent: percentage })],
      ["total", total == null ? null : text("usage.footerTotal", { total: number(total, "compact") })],
      ["io", input == null && output == null ? null : text("usage.footerIO", { input: number(input, "compact"), output: number(output, "compact") })],
      ["speed", speed == null ? null : text("usage.footerSpeed", { speed })],
    ].filter(([, label]) => label != null).map(([metric, label]) => {
      const item = document.createElement("span");
      item.dataset.metric = metric;
      item.textContent = label;
      return item;
    }));
    if (!footer.childNodes.length) footer.textContent = text("usage.footerOpen");
    chart(history, newSnapshot);
    renderComparison(thread, history);
  }

  renderUsage.updateCompareLinks = updateCompareLinks;
  return renderUsage;
}

module.exports = createUsageView;
