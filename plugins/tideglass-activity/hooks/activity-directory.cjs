"use strict";

const os = require("node:os");
const path = require("node:path");

function activityDirectory(platform = process.platform, env = process.env) {
  if (env.TIDEGLASS_ACTIVITY_DIR) {
    return path.resolve(env.TIDEGLASS_ACTIVITY_DIR);
  }
  if (platform === "darwin") {
    return path.join(os.homedir(), "Library", "Application Support", "Codex Prism", "activity");
  }
  return env.LOCALAPPDATA ? path.join(env.LOCALAPPDATA, "Tideglass", "activity") : null;
}

module.exports = activityDirectory;
