"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const activityDirectory = require("./activity-directory.cjs");

const phases = new Map([
  ["UserPromptSubmit", "working"],
  ["PostToolUse", "working"],
  ["PermissionRequest", "attention"],
  ["Stop", "stopped"],
  ["Interrupt", "interrupted"],
  ["SessionEnd", "idle"],
]);

function tag(value, length) {
  return crypto.createHash("sha256").update(value).digest("hex").slice(0, length);
}

function readPrevious(file) {
  try {
    if (fs.statSync(file).size > 1024) return null;
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function pruneActivity(directory, now) {
  const cutoff = now - 2 * 24 * 60 * 60 * 1000;
  for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
    if (!item.isFile() || !/^[a-f0-9]{24}\.json$/.test(item.name)) continue;
    const candidate = path.join(directory, item.name);
    try {
      if (fs.lstatSync(candidate).mtimeMs < cutoff) fs.unlinkSync(candidate);
    } catch {
      // A simultaneous session may have already replaced or removed the file.
    }
  }
}

async function report() {
  const directory = activityDirectory();
  if (!directory) return;
  let size = 0;
  const chunks = [];
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > 8 * 1024 * 1024) return;
    chunks.push(chunk);
  }
  const message = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  const phase = phases.get(message?.hook_event_name);
  if (!phase || typeof message.session_id !== "string" || !message.session_id) return;

  const now = Date.now();
  const file = path.join(directory, tag(message.session_id, 24) + ".json");
  const turn = typeof message.turn_id === "string" ? tag(message.turn_id, 16) : null;
  const previous = readPrevious(file);
  const starting = message.hook_event_name === "UserPromptSubmit";
  const closingSession = message.hook_event_name === "SessionEnd";
  if (!starting && !closingSession && turn && previous?.turn && turn !== previous.turn) return;
  if (message.hook_event_name === "PostToolUse" && previous?.turn === turn &&
      (previous.phase === "stopped" || previous.phase === "interrupted")) return;

  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const temporary = file + "." + process.pid + "." + crypto.randomBytes(4).toString("hex") + ".tmp";
  try {
    fs.writeFileSync(temporary, JSON.stringify({ phase, turn, at: now }), { flag: "wx", mode: 0o600 });
    fs.renameSync(temporary, file);
  } finally {
    try { fs.unlinkSync(temporary); } catch {}
  }
  if (starting) pruneActivity(directory, now);
}

// An optional visual signal must never affect the outcome of the Codex turn.
report().catch(() => {});
