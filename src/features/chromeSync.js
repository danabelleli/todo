/* global chrome */
import { broadcastDataReplaced } from "./linkSync";
import { COLORS_MIGRATED_KEY } from "./scheduleUtils";

// Keeps this computer's data in step with the user's Chrome account.
//
// localStorage stays the working copy. Every to-do, block and note is one entry
// in chrome.storage.sync, so edits to different things on two computers don't
// clash. BASE_KEY remembers each entry as last synced; comparing with it shows
// which side changed, and tells "deleted here" apart from "new over there".
const BASE_KEY = "syncBase";
const META = "meta"; // always present, so a wiped account is recognisable
const CHECK_EVERY = 5000; // stays well inside Chrome's limit on writes per hour
const RETRY_AFTER = 60000;
const MAX_ENTRY_BYTES = 7500; // Chrome allows 8192 per entry

const LISTS = { todo: "todos", weekTodo: "weeklyTodos", event: "scheduleEvents", note: "brainDumpNotes" };
const GOALS = ["goals", "weeklyGoals"];

const store = globalThis.chrome?.storage?.sync;

// null, "tooBig" (something is too long to sync) or "failed"
let problem = null;
export const getSyncProblem = () => problem;

// Chrome returns object keys in another order, so compare with sorted keys.
function stable(value) {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v
  );
}

const readJson = (key, fallback) => JSON.parse(localStorage.getItem(key)) ?? fallback;

// Everything on this computer as { entryKey: text }
function readLocal() {
  const entries = { [META]: "1" };
  for (const key of GOALS) {
    const goals = readJson(key, null);
    if (goals) entries[key] = stable(goals);
  }
  const name = localStorage.getItem("userName");
  if (name) entries.name = stable(name);
  for (const [prefix, key] of Object.entries(LISTS)) {
    for (const item of readJson(key, [])) entries[`${prefix}:${item.id}`] = stable(item);
  }
  return entries;
}

function writeLocal(entries) {
  for (const key of GOALS) if (entries[key]) localStorage.setItem(key, entries[key]);
  localStorage.setItem("userName", entries.name ? JSON.parse(entries.name) : "");
  for (const [prefix, key] of Object.entries(LISTS)) {
    // keep the order used here; anything new goes at the end, oldest first
    const place = new Map(readJson(key, []).map((item, i) => [item.id, i]));
    const items = Object.keys(entries)
      .filter((k) => k.startsWith(`${prefix}:`))
      .map((k) => JSON.parse(entries[k]))
      .sort(
        (a, b) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity) || a.id - b.id
      );
    localStorage.setItem(key, JSON.stringify(items));
  }
  localStorage.setItem(COLORS_MIGRATED_KEY, "1"); // synced colours are current ones
}

// What one entry should become; undefined means deleted.
function merge(local, remote, base, firstTime) {
  if (local === remote || remote === base) return local;
  if (local === base) return remote;
  // changed on both sides: never let a delete win, else the latest save does
  if (local === undefined || remote === undefined) return local ?? remote;
  return firstTime ? remote : local;
}

const bytes = (key, text) => new TextEncoder().encode(key + text).length;

async function syncOnce() {
  const saved = await store.get(null);
  // from here to writeLocal nothing may wait, so no edit can slip in between
  const local = readLocal();
  const remote = Object.fromEntries(Object.entries(saved).map(([k, v]) => [k, stable(v)]));
  let base = readJson(BASE_KEY, {});
  const firstTime = !base[META];
  if (!remote[META]) base = {}; // nothing in the account (yet): deletes mean nothing

  const next = {};
  const toSave = {};
  const toRemove = [];
  let tooBig = false;
  let localChanged = false;
  for (const key of new Set([...Object.keys(local), ...Object.keys(remote), ...Object.keys(base)])) {
    const value = merge(local[key], remote[key], base[key], firstTime);
    if (value !== undefined) next[key] = value;
    if (value !== local[key]) localChanged = true;
    if (value === remote[key]) {
      if (value === undefined) delete base[key];
      else base[key] = value;
    } else if (value === undefined) {
      toRemove.push(key);
    } else if (bytes(key, value) > MAX_ENTRY_BYTES) {
      tooBig = true;
    } else {
      toSave[key] = value;
    }
  }

  if (localChanged) {
    writeLocal(next);
    broadcastDataReplaced();
  }
  localStorage.setItem(BASE_KEY, JSON.stringify(base));

  // removing first makes room for what is saved next
  if (toRemove.length) {
    await store.remove(toRemove);
    toRemove.forEach((key) => delete base[key]);
    localStorage.setItem(BASE_KEY, JSON.stringify(base));
  }
  if (Object.keys(toSave).length) {
    await store.set(Object.fromEntries(Object.entries(toSave).map(([k, v]) => [k, JSON.parse(v)])));
    Object.assign(base, toSave);
    localStorage.setItem(BASE_KEY, JSON.stringify(base));
  }
  problem = tooBig ? "tooBig" : null;
}

let running = null;
let again = false;
let waitUntil = 0;

// One sync at a time; a request made during one runs right after it.
function sync() {
  if (running) {
    again = true;
    return running;
  }
  if (Date.now() < waitUntil) return Promise.resolve();
  running = syncOnce()
    .catch((error) => {
      // nothing is lost: the data is still on this computer, so try again later
      console.warn("Alba could not sync:", error);
      problem = "failed";
      waitUntil = Date.now() + RETRY_AFTER;
    })
    .finally(() => {
      running = null;
      if (again) {
        again = false;
        sync();
      }
    });
  return running;
}

// Starts syncing. Resolves once the first check is done, or after a second.
// Outside the extension there is nothing to sync with, and it does nothing.
export function startSync() {
  if (!store) return null;
  chrome.storage.onChanged.addListener((_, area) => {
    if (area === "sync") sync();
  });
  setInterval(sync, CHECK_EVERY);
  document.addEventListener("visibilitychange", sync);
  return Promise.race([sync(), new Promise((done) => setTimeout(done, 1000))]);
}
