// ---- time grid settings ----
export const START_HOUR = 5; // 5 AM
export const END_HOUR = 23; // 11 PM
export const HOUR_HEIGHT = 144; // px per hour -> 24px per 10 minutes
export const WEEK_HOUR_HEIGHT = 60; // the weekly view shows more of the day at once
export const SNAP = 10; // minutes
export const DAY_START = START_HOUR * 60;
export const DAY_END = END_HOUR * 60;

// ---- days ----
// A day is saved as "2026-01-31", in local time.
export function dayKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dateFromKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// The seven days of the week around this day, Monday first.
export function weekOf(key) {
  const date = dateFromKey(key);
  const monday = date.getDate() - ((date.getDay() + 6) % 7);
  return [0, 1, 2, 3, 4, 5, 6].map((i) =>
    dayKey(new Date(date.getFullYear(), date.getMonth(), monday + i))
  );
}

// Fresh pastels: light, but with real colour. They share the same lightness and
// a similar amount of colour, so they still sit together as one family.
export const COLORS = [
  { name: "Mint", value: "#d2f0dc" },
  { name: "Sky", value: "#d4e7fb" },
  { name: "Lilac", value: "#e3dafb" },
  { name: "Blossom", value: "#fbd9e5" },
  { name: "Butter", value: "#faefc4" },
  { name: "Cloud", value: "#e8e8ee" },
];
export const DEFAULT_COLOR = COLORS[0].value;
export const NEUTRAL = COLORS[COLORS.length - 1].value;

// Dark custom colours need light text on top.
export function isDark(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 < 128;
}

// Earlier palettes -> current palette, so saved blocks keep a matching feel.
// Runs once: after that, a custom colour may match an old palette value.
export const COLORS_MIGRATED_KEY = "scheduleColorsMigrated";
const COLOR_MIGRATION = {
  // first palette
  "#dde7d9": "#d2f0dc",
  "#f6ddd0": "#faefc4",
  "#dbe6f0": "#d4e7fb",
  "#e3ddf0": "#e3dafb",
  "#f5dde2": "#fbd9e5",
  "#ecebe8": "#e8e8ee",
  // muted palette
  "#e1e9df": "#d2f0dc",
  "#dde6ee": "#d4e7fb",
  "#e6e2ef": "#e3dafb",
  "#f0e2e5": "#fbd9e5",
  "#efe9dd": "#faefc4",
  "#e9e8e5": "#e8e8ee",
};

// Drag payload for to-dos, goals and block tasks:
// { source: "todo" | "goal" | "block", sourceId, text, done }
// Block tasks also carry taskId and, if linked to a goal, link: { source, sourceId }.
export const TODO_DRAG_TYPE = "application/x-todo";
// Extra type set only for block tasks, so the to-do list can tell during dragover.
export const BLOCK_TASK_DRAG_TYPE = "application/x-block-task";

// The item being dragged right now (dataTransfer can't be read during dragover).
let activeDragItem = null;

export function setDragItem(e, item) {
  activeDragItem = item;
  e.dataTransfer.setData(TODO_DRAG_TYPE, JSON.stringify(item));
  if (item.source === "block") e.dataTransfer.setData(BLOCK_TASK_DRAG_TYPE, "1");
  e.dataTransfer.setData("text/plain", item.text);
  e.dataTransfer.effectAllowed = "copyMove";
}

export function clearDragItem() {
  activeDragItem = null;
}

// True while a task is being dragged out of this very block.
export function isDragFromBlock(blockId) {
  return activeDragItem?.source === "block" && activeDragItem.sourceId === blockId;
}

// Goals stay linked to their task copy; to-dos simply move into the block.
// A task moved between blocks keeps its goal link.
export function taskFromItem(item) {
  const task = { id: Date.now() + Math.random(), text: item.text, done: !!item.done };
  const link = item.source === "goal" ? item : item.link;
  if (link) {
    task.source = link.source;
    task.sourceId = link.sourceId;
  }
  return task;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const snapDown = (m) => Math.floor(m / SNAP) * SNAP;
export const snapRound = (m) => Math.round(m / SNAP) * SNAP;

export function formatTime(min, withAmPm = true) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  let disp = h % 12;
  if (disp === 0) disp = 12;
  const base = m ? `${disp}:${String(m).padStart(2, "0")}` : `${disp}`;
  return withAmPm ? `${base} ${h < 12 || h === 24 ? "AM" : "PM"}` : base;
}

export function formatRange(start, end) {
  const samePeriod = start < 720 === end < 720;
  return samePeriod
    ? `${formatTime(start, false)} – ${formatTime(end)}`
    : `${formatTime(start)} – ${formatTime(end)}`;
}

export function formatDuration(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function nowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

// Side-by-side columns for overlapping blocks.
export function layoutEvents(events) {
  const sorted = [...events].sort((a, b) => a.start - b.start || b.end - a.end);
  const result = {};
  let cluster = [];
  let columns = [];
  let clusterEnd = -1;

  function flush() {
    cluster.forEach((id) => (result[id].cols = columns.length));
    cluster = [];
    columns = [];
  }

  for (const ev of sorted) {
    if (ev.start >= clusterEnd) flush();
    let col = columns.findIndex((end) => end <= ev.start);
    if (col === -1) {
      col = columns.length;
      columns.push(ev.end);
    } else {
      columns[col] = ev.end;
    }
    result[ev.id] = { col };
    cluster.push(ev.id);
    clusterEnd = Math.max(clusterEnd, ev.end);
  }
  flush();
  return result;
}

function normalize(ev) {
  const migrated = localStorage.getItem(COLORS_MIGRATED_KEY);
  return {
    title: "",
    notes: "",
    tasks: [],
    ...ev,
    day: ev.day || dayKey(), // blocks from before the weekly view had no day
    color: (!migrated && COLOR_MIGRATION[ev.color]) || ev.color || NEUTRAL,
  };
}

// Load saved blocks, converting the old hour-by-hour format if needed.
export function loadEvents() {
  const saved = localStorage.getItem("scheduleEvents");
  if (saved) return JSON.parse(saved).map(normalize);

  const oldText = JSON.parse(localStorage.getItem("schedule") || "{}");
  const oldColors = JSON.parse(localStorage.getItem("scheduleColors") || "{}");
  const events = [];
  let id = Date.now();
  for (let h = START_HOUR; h < END_HOUR; h++) {
    const text = (oldText[h] || "").trim();
    const color = oldColors[h];
    if (!text && !color) continue;
    const prev = events[events.length - 1];
    if (prev && prev.end === h * 60 && color && prev.color === color && !text) {
      prev.end += 60;
      continue;
    }
    events.push({ id: id++, start: h * 60, end: (h + 1) * 60, title: text, color });
  }
  return events.map(normalize);
}

export function readDroppedTodo(e) {
  const raw = e.dataTransfer.getData(TODO_DRAG_TYPE);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function hasTodoDrag(e) {
  return Array.from(e.dataTransfer.types).includes(TODO_DRAG_TYPE);
}

export function hasBlockTaskDrag(e) {
  return Array.from(e.dataTransfer.types).includes(BLOCK_TASK_DRAG_TYPE);
}

// The unchecked tasks in these blocks, in day order. Tasks linked to a
// goal are skipped while that goal is still listed, since it never left.
function unfinishedIn(events) {
  const goals = ["goals", "weeklyGoals"].flatMap((key) =>
    JSON.parse(localStorage.getItem(key) || "[]")
  );
  const goalIds = new Set(goals.filter((g) => g.text.trim()).map((g) => g.id));
  return [...events]
    .sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start)
    .flatMap((ev) => ev.tasks || [])
    .filter((t) => !t.done && t.text.trim())
    .filter((t) => !(t.source === "goal" && goalIds.has(t.sourceId)));
}

export const unfinishedTasks = (events) => unfinishedIn(events).map((t) => t.text);

// When a new week starts, blocks from earlier weeks are deleted, and their
// unfinished tasks go to the weekly to-dos. Returns true if anything changed.
export function clearOldWeeks() {
  const events = JSON.parse(localStorage.getItem("scheduleEvents") || "[]");
  const monday = weekOf(dayKey())[0];
  const old = events.filter((ev) => ev.day && ev.day < monday);
  if (!old.length) return false;

  const todos = JSON.parse(localStorage.getItem("weeklyTodos") || "[]");
  const known = new Set(todos.map((t) => t.id));
  // keeping the task's id means two synced computers don't each add a copy
  const moved = unfinishedIn(old)
    .filter((t) => !known.has(t.id))
    .map((t) => ({ id: t.id, content: t.text, isChecked: false }));
  localStorage.setItem("weeklyTodos", JSON.stringify([...todos, ...moved]));
  localStorage.setItem("scheduleEvents", JSON.stringify(events.filter((ev) => !old.includes(ev))));
  return true;
}
