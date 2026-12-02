"use strict";

const fs = require("node:fs");
const { createHash } = require("node:crypto");
const os = require("node:os");
const path = require("node:path");

const threadPattern = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const relevant = /"type"\s*:\s*"(?:token_count|token_usage_record|task_started|task_complete)"/;
const recentBytes = 48 * 1024 * 1024;
const maximumLine = 512 * 1024;

function count(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function newSummary() {
  return { latest: null, recordedTotals: null, turn: null, history: [] };
}

function tokenTotals(usage) {
  return {
    total: count(usage.total_tokens),
    input: count(usage.input_tokens),
    output: count(usage.output_tokens),
    cached: count(usage.cached_input_tokens),
  };
}

function consumeLine(summary, line) {
  if (!relevant.test(line)) return;
  let row;
  try { row = JSON.parse(line); } catch { return; }
  if (!row?.payload) return;
  const item = row.payload;
  const { latest, turn, history } = summary;

  if (row.type === "token_usage_record") {
    if (item.thread_token_usage) {
      const totals = tokenTotals(item.thread_token_usage);
      if (Object.values(totals).some(value => value != null)) {
        summary.recordedTotals = { ...totals, context: null, capacity: null };
      }
    }
    if (turn && item.turn_id === turn.id) {
      turn.output = count(item.turn_token_usage?.output_tokens) ?? turn.output;
    }
    return;
  }
  if (row.type !== "event_msg") return;

  if (item.type === "task_started" && typeof item.turn_id === "string" && item.turn_id) {
    summary.turn = { id: item.turn_id, started: Date.parse(row.timestamp), before: latest?.output, output: null };
  } else if (item.type === "token_count" && item.info?.total_token_usage) {
    const { total_token_usage: total, last_token_usage: recent, model_context_window: capacity } = item.info;
    summary.latest = {
      ...tokenTotals(total),
      context: count(recent?.total_tokens),
      capacity: count(capacity) || null,
    };
    const { output } = summary.latest;
    if (turn && turn.before == null && output != null && output === count(recent?.output_tokens)) turn.before = 0;
  } else if (item.type === "task_complete" && turn && item.turn_id === turn.id) {
    const elapsed = count(item.duration_ms) ?? (Date.parse(row.timestamp) - turn.started);
    const output = turn.output ?? (latest?.output != null && turn.before != null ? latest.output - turn.before : null);
    if (output != null && output >= 0 && elapsed > 0 && Number.isFinite(elapsed)) {
      const tag = createHash("sha256").update(turn.id).digest("hex").slice(0, 16);
      history.push({ turn: tag, output, seconds: elapsed / 1000 });
      if (history.length > 12) history.shift();
    }
    summary.turn = null;
  }
}

function datedFolders(dir, digits) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && digits.test(entry.name))
      .map((entry) => entry.name)
      .sort().reverse();
  } catch { return []; }
}

function findSession(root, thread) {
  for (const year of datedFolders(root, /^\d{4}$/)) {
    const yearDir = path.join(root, year);
    for (const month of datedFolders(yearDir, /^\d{2}$/)) {
      const monthDir = path.join(yearDir, month);
      for (const day of datedFolders(monthDir, /^\d{2}$/)) {
        const dayDir = path.join(monthDir, day);
        try {
          const entry = fs.readdirSync(dayDir, { withFileTypes: true }).find((entry) =>
            entry.isFile() && entry.name.startsWith("rollout-") && entry.name.toLowerCase().endsWith("-" + thread + ".jsonl"));
          if (entry) return path.join(dayDir, entry.name);
        } catch {}
      }
    }
  }
  return null;
}

async function readAppended(record, size) {
  if (size < record.offset || size - record.offset > recentBytes) {
    record.offset = Math.max(0, size - recentBytes);
    record.partial = record.offset !== 0;
    record.summary = newSummary();
  }
  if (size === record.offset) return;

  let position = record.offset;
  let parts = [];
  let length = 0;
  const chunks = fs.createReadStream(record.file, { start: position, end: size - 1 });
  for await (const chunk of chunks) {
    let start = 0;
    for (let end; (end = chunk.indexOf(10, start)) >= 0; start = end + 1) {
      const rest = chunk.subarray(start, end);
      if (!record.partial && length + rest.length <= maximumLine) {
        const line = parts.length ? Buffer.concat([...parts, rest]) : rest;
        consumeLine(record.summary, line.toString("utf8"));
      }
      parts = [];
      length = 0;
      record.partial = false;
      record.offset = position + end + 1;
    }
    const remaining = chunk.subarray(start);
    length += remaining.length;
    if (remaining.length && length <= maximumLine) parts.push(remaining);
    else if (length > maximumLine) parts = [];
    position += chunk.length;
  }
}

function createUsageReader(home = process.env.CODEX_HOME || path.join(os.homedir(), ".codex")) {
  const root = path.join(home, "sessions");
  const cache = new Map();
  const missing = { state: "missing", snapshot: null };
  const waiting = { state: "waiting", snapshot: null };
  return async function readUsage(id) {
    if (typeof id !== "string" || !threadPattern.test(id)) return missing;
    const thread = id.toLowerCase();
    const now = Date.now();
    let record = cache.get(thread);
    if (!record) {
      if (cache.size >= 6) cache.delete(cache.keys().next().value);
      cache.set(thread, record = { offset: 0, summary: newSummary() });
    }
    if (!record.file && !(record.retry > now)) {
      record.file = findSession(root, thread);
      record.retry = now + 5000;
    }
    if (!record.file) return missing;
    if (record.sampleAfter > now) return record.result ?? waiting;
    record.sampleAfter = now + 1750;
    try {
      const stat = await fs.promises.stat(record.file);
      if (record.ino !== undefined && stat.ino !== record.ino) {
        record.offset = 0;
        record.partial = false;
        record.summary = newSummary();
      }
      record.ino = stat.ino;
      await readAppended(record, stat.size);
      const { latest, recordedTotals, history } = record.summary;
      const totals = latest ?? recordedTotals;
      record.result = totals ? { state: "ready", snapshot: { ...totals, history: [...history] } } : waiting;
    } catch {
      record.file = null;
      record.result = missing;
      record.offset = 0;
      record.partial = false;
      record.summary = newSummary();
    }
    return record.result;
  };
}

module.exports = { createUsageReader };
