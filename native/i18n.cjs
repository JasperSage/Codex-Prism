"use strict";

const catalogs = {
  en: require("./locales/en.json"),
  ja: require("./locales/ja.json"),
  ko: require("./locales/ko.json"),
  "zh-CN": require("./locales/zh-CN.json"),
  "zh-TW": require("./locales/zh-TW.json"),
};

function createLocalizer(messages) {
  let lastInput;
  let locale;
  let formats;

  function resolve(input) {
    let tag;
    try { tag = new Intl.Locale(input.trim().replaceAll("_", "-")); }
    catch { return "en"; }
    if (tag.language !== "zh") {
      if (Object.hasOwn(messages, tag.baseName)) return tag.baseName;
      return Object.hasOwn(messages, tag.language) ? tag.language : "en";
    }
    const traditional = tag.script ? tag.script === "Hant" : ["TW", "HK", "MO"].includes(tag.region);
    return traditional ? "zh-TW" : "zh-CN";
  }

  function setLocale(input) {
    if (locale && input === lastInput) return false;
    lastInput = input;
    const next = resolve(input);
    if (next === locale) return false;
    locale = next;
    formats = {
      integer: new Intl.NumberFormat(locale),
      compact: new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }),
      decimal: new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
      percent: new Intl.NumberFormat(locale, { style: "percent" }),
    };
    return true;
  }

  function text(key, values = {}) {
    const template = messages[locale]?.[key] ?? messages.en[key] ?? key;
    return template.replace(/\{([a-z]+)\}/g, (match, name) => values[name] ?? match);
  }

  function apply(root) {
    for (const element of root.querySelectorAll("[data-i18n]")) element.textContent = text(element.dataset.i18n);
    for (const attribute of ["aria-label", "placeholder"]) {
      const marker = "data-i18n-" + attribute;
      for (const element of root.querySelectorAll("[" + marker + "]")) {
        element.setAttribute(attribute, text(element.getAttribute(marker)));
      }
    }
  }

  return {
    setLocale,
    text,
    apply,
    get locale() { return locale; },
    number(value, style = "integer") { return value == null ? "—" : formats[style].format(value); },
  };
}

module.exports = { catalogs, createLocalizer };
