"use strict";

function createSceneRecipes(enhancedMotion) {
  const format = "codex-prism-scene";
  const version = 1;
  const maxLength = 2048;
  const options = {
    geometry: ["facets", "ribbon", "linear"],
    tone: ["ice", "amber", "mint"],
    layout: ["studio", "classic"],
    motion: ["live", "enhanced", "still"],
  };
  const percentages = ["strength", "rim"];
  const keys = [...Object.keys(options), ...percentages];

  function fields(value, expected) {
    return Boolean(value && typeof value === "object" && !Array.isArray(value) &&
      Object.keys(value).length === expected.length && expected.every(key => Object.hasOwn(value, key)));
  }

  function settingsOf(value) {
    return Object.fromEntries(keys.map(key => [key, value[key]]));
  }

  function same(left, right) {
    return keys.every(key => left[key] === right[key]);
  }

  function encode(value) {
    const settings = settingsOf(value);
    for (const key of percentages) settings[key] = Math.round(settings[key]);
    return JSON.stringify({ format, version, settings }, null, 2);
  }

  function decode(text) {
    if (typeof text !== "string" || text.length > maxLength) return null;
    let recipe;
    try { recipe = JSON.parse(text); } catch { return null; }
    if (!fields(recipe, ["format", "version", "settings"]) || recipe.format !== format ||
        recipe.version !== version || !fields(recipe.settings, keys)) return null;
    const settings = settingsOf(recipe.settings);
    if (!Object.entries(options).every(([key, values]) => values.includes(settings[key])) ||
        !percentages.every(key => Number.isInteger(settings[key]) && settings[key] >= 0 && settings[key] <= 100)) return null;
    const motionAdjusted = settings.motion === "enhanced" && !enhancedMotion;
    if (motionAdjusted) settings.motion = "live";
    return { settings, motionAdjusted };
  }

  return { maxLength, settingsOf, same, encode, decode };
}

module.exports = createSceneRecipes;
