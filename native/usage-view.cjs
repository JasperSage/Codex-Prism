"use strict";

function createUsageView(shadow, footer) {
  const format = new Intl.NumberFormat("zh-CN");
  const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
  const number = (value) => value == null ? "—" : format.format(value);
  const readings = Object.fromEntries([...shadow.querySelectorAll("[data-reading]")].map((el) => [el.dataset.reading, el]));
  const message = shadow.querySelector(".usage-state");
  const data = shadow.querySelector(".usage-data");
  const meter = shadow.querySelector(".context-meter");
  const breakdown = shadow.querySelector(".usage-breakdown");
  const graph = shadow.querySelector(".turn-figure");
  const bars = shadow.querySelector(".turn-bars");
  const detail = shadow.querySelector(".turn-detail");
  let historyKey = "";

  function chart(history) {
    const key = JSON.stringify(history);
    if (key === historyKey) return;
    historyKey = key;
    graph.hidden = history.length === 0;
    const scale = Math.max(1, ...history.map((turn) => turn.output));
    const points = history.map(({ output, seconds }, index) => {
      const point = document.createElement("button");
      const label = number(output) + " Token · " + (output / seconds).toFixed(1) + " Token/s";
      point.type = "button";
      point.style.setProperty("--tg-bar", Math.max(3, output / scale * 100) + "%");
      point.title = label;
      point.setAttribute("aria-label", "第 " + (index + 1) + " 项 · " + label);
      const select = () => {
        detail.textContent = label;
        bars.querySelector("[data-selected]")?.removeAttribute("data-selected");
        point.setAttribute("data-selected", "");
      };
      point.addEventListener("focus", select);
      point.addEventListener("click", select);
      if (index === history.length - 1) {
        detail.textContent = label;
        point.setAttribute("data-selected", "");
      }
      return point;
    });
    bars.replaceChildren(...points);
  }

  return function renderUsage(enabled, thread, snapshot) {
    message.hidden = Boolean(snapshot);
    data.hidden = !snapshot;
    if (!snapshot) {
      message.textContent = !enabled ? "开启后，这里和输入框下方会显示用量。"
        : thread ? "正在等待这个会话的 Token 数据。" : "打开一个本机会话后查看用量。";
      footer.textContent = "用量 · 等待会话数据";
      chart([]);
      return;
    }
    const { total, input, output, cached, context, capacity, history } = snapshot;
    const ratio = context != null && capacity ? Math.round(context / capacity * 100) : null;
    const last = history.at(-1);
    const speed = last && (last.output / last.seconds).toFixed(1);
    readings.total.textContent = number(total);
    readings.context.textContent = ratio == null ? "—" : ratio + "%";
    readings.window.textContent = ratio == null ? "会话未提供上下文容量" : number(context) + " / " + number(capacity) + " Token · 最近一次模型调用";
    readings.speed.textContent = speed ?? "—";
    meter.hidden = ratio == null;
    if (ratio != null) {
      const stop = Math.min(100, ratio);
      meter.setAttribute("aria-valuenow", String(stop));
      meter.setAttribute("aria-valuetext", ratio + "%");
      meter.style.setProperty("--tg-context", stop + "%");
    }
    breakdown.textContent = ["输入 " + number(input), "输出 " + number(output), "缓存输入 " + number(cached)].join(" · ");
    footer.replaceChildren(...[
      ratio == null ? null : "上下文 " + ratio + "%",
      total == null ? null : compact.format(total) + " Token",
      speed == null ? null : "平均 " + speed + " T/s",
    ].filter(Boolean).map((label) => {
      const item = document.createElement("span");
      item.textContent = label;
      return item;
    }));
    if (!footer.childNodes.length) footer.textContent = "查看会话用量";
    chart(history);
  };
}

module.exports = createUsageView;
