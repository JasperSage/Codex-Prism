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
    } catch {}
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
  if (!phase || message.agent_id || typeof message.session_id !== "string" || !message.session_id) return;

  const now = Date.now();
  const session = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(message.session_id)
    ? message.session_id.toLowerCase() : message.session_id;
  const file = path.join(directory, tag(session, 24) + ".json");
  const turn = typeof message.turn_id === "string" && message.turn_id ? tag(message.turn_id, 16) : null;
  const previous = readPrevious(file);
  const starting = message.hook_event_name === "UserPromptSubmit";
  const closingSession = message.hook_event_name === "SessionEnd";
  if (!starting && !closingSession && turn && previous?.turn && turn !== previous.turn) return;
  if (message.hook_event_name === "PostToolUse" && previous?.turn === turn &&
      (previous.phase === "stopped" || previous.phase === "interrupted")) return;
  let completed = previous?.completed ?? (previous?.phase === "stopped" ? { turn: previous.turn, at: previous.at } : null);
  if (phase === "stopped" && turn) completed = { turn, at: now };
  if (phase === "interrupted" && completed?.turn === turn) completed = null;
  if (!completed || typeof completed.turn !== "string" || !/^[a-f0-9]{16}$/.test(completed.turn) || !Number.isSafeInteger(completed.at) ||
      now - completed.at > 2 * 86400000 || completed.at > now) completed = null;

  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const temporary = file + "." + process.pid + "." + crypto.randomBytes(4).toString("hex") + ".tmp";
  try {
    fs.writeFileSync(temporary, JSON.stringify({ phase, turn, at: now, ...(completed && { completed }) }), { flag: "wx", mode: 0o600 });
    fs.renameSync(temporary, file);
  } finally {
    try { fs.unlinkSync(temporary); } catch {}
  }
  if (starting) pruneActivity(directory, now);
}

report().catch(() => {});
