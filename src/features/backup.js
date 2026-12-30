import { COLORS_MIGRATED_KEY } from "./scheduleUtils";

// Saves everything to one file, and reads such a file back in.
const isText = (v) => typeof v === "string";
const isNumber = (v) => Number.isFinite(v);
const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v);
const isColor = (v) => /^#[0-9a-f]{6}$/i.test(v);
const isList = (v, check) => Array.isArray(v) && v.every((x) => x && check(x));

// What a backup holds, and what each part must look like to be accepted.
const isGoals = (v) => isList(v, (g) => isText(g.text)) && v.length === 3;
const isTodos = (v) => isList(v, (t) => isNumber(t.id) && isText(t.content));
const PARTS = {
  goals: isGoals,
  todos: isTodos,
  weeklyGoals: isGoals,
  weeklyTodos: isTodos,
  scheduleEvents: (v) =>
    isList(
      v,
      (e) =>
        isNumber(e.id) &&
        isNumber(e.start) &&
        isNumber(e.end) &&
        isColor(e.color) &&
        (e.day === undefined || isDay(e.day)) &&
        (e.tasks === undefined || isList(e.tasks, (t) => isNumber(t.id) && isText(t.text)))
    ),
  brainDumpNotes: (v) =>
    isList(
      v,
      (n) => isNumber(n.id) && isText(n.text) && isNumber(n.x) && isNumber(n.y) && isColor(n.color)
    ),
};

export function exportBackup() {
  const data = {};
  for (const key of Object.keys(PARTS)) {
    const saved = localStorage.getItem(key);
    if (saved) data[key] = JSON.parse(saved);
  }
  const backup = {
    app: "alba",
    version: 1,
    savedAt: new Date().toISOString(),
    userName: localStorage.getItem("userName") || "",
    data,
  };

  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `alba-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// Returns the backup, or null if this isn't one. Nothing is changed yet.
export async function readBackup(file) {
  try {
    const backup = JSON.parse(await file.text());
    if (backup.app !== "alba" || backup.version !== 1 || !backup.data) return null;
    const ok = Object.entries(PARTS).every(
      ([key, check]) => backup.data[key] === undefined || check(backup.data[key])
    );
    return ok ? backup : null;
  } catch {
    return null;
  }
}

// Replaces what is saved now, then reloads so every section shows it.
export function restoreBackup(backup) {
  for (const key of Object.keys(PARTS)) {
    if (backup.data[key] === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(backup.data[key]));
  }
  // backups always hold current colours, so they never need converting
  localStorage.setItem(COLORS_MIGRATED_KEY, "1");
  if (isText(backup.userName) && backup.userName) {
    localStorage.setItem("userName", backup.userName);
  }
  window.location.reload();
}
