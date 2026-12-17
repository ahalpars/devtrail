"use strict";

const storageKey = "devtrail.entries.v1";
const timerKey = "devtrail.timer.v1";
const taskKey = "devtrail.tasks.v1";
const statuses = { shipped: "Shipped", "in-progress": "In progress", blocked: "Blocked" };
const dateFormat = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });
const weekdayFormat = new Intl.DateTimeFormat("en", { weekday: "short" });
const todayFormat = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" });
const byId = (id) => document.getElementById(id);
const form = byId("entry-form");
const editor = byId("editor");
let editingId = null;
let editorTimerId = null;
let entries = loadEntries();
let timer = loadTimer();
let tasks = [];

function localDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours ? [`${hours}h`, remainder ? `${remainder}m` : ""].filter(Boolean).join(" ") : `${remainder}m`;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function readTasks() {
  const saved = JSON.parse(localStorage.getItem(taskKey) ?? "[]");
  if (!Array.isArray(saved)) throw new TypeError("Expected a task list");
  return saved;
}

function renderTasks(focusId) {
  let focusTarget;
  let completed = 0;
  const rows = tasks.map(({ id, title, done }) => {
    if (done) completed++;
    const row = element("li", "task-row");
    const label = element("label", "task-check");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = done;
    checkbox.addEventListener("change", () => {
      const checked = checkbox.checked;
      void updateTasks((current) => current.map((task) => task.id === id ? { ...task, done: checked } : task), id);
    });
    if (id === focusId) focusTarget = checkbox;
    label.append(checkbox, element("span", "task-label", title));
    row.append(label);
    return row;
  });
  byId("task-list").replaceChildren(...rows);
  byId("task-count").textContent = `${completed} of ${tasks.length} done`;
  byId("task-empty").hidden = tasks.length > 0;
  focusTarget?.focus({ preventScroll: true });
}

function taskError(message) {
  const error = byId("task-error");
  error.textContent = message;
  error.hidden = !message;
}

function refreshTasks() {
  try {
    tasks = readTasks();
    taskError("");
  } catch {
    taskError("Could not read your saved tasks.");
  }
  renderTasks();
}

async function updateTasks(change, focusId) {
  const save = () => {
    const next = change(readTasks());
    localStorage.setItem(taskKey, JSON.stringify(next));
    tasks = next;
  };
  try {
    const locks = globalThis.navigator?.locks;
    if (locks) await locks.request(taskKey, save);
    else save();
  } catch {
    taskError("Could not save your tasks in this browser.");
    renderTasks(focusId);
    return false;
  }
  taskError("");
  renderTasks(focusId);
  return true;
}

byId("task-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const input = byId("task-title");
  const button = byId("task-add");
  const title = input.value.trim();
  if (button.disabled) return;
  if (!title) {
    taskError("Enter a task first.");
    input.focus();
    return;
  }
  button.disabled = true;
  try {
    const task = { id: globalThis.crypto.randomUUID(), title, done: false };
    const saved = await updateTasks((current) => [...current, task]);
    if (saved && input.value.trim() === title) input.value = "";
    input.focus();
  } finally {
    button.disabled = false;
  }
});

function sampleEntries() {
  return [
    ["Refined the onboarding flow", "Beacon", 0, 85, "shipped"],
    ["Investigated slow search queries", "Atlas API", 1, 55, "in-progress"],
    ["Added keyboard shortcuts", "Beacon", 2, 115, "shipped"],
    ["Reviewed the deployment checklist", "Fieldnotes", 4, 30, "blocked"],
    ["Documented the request filters", "Atlas API", 5, 70, "shipped"],
    ["Sketched the settings screen", "Fieldnotes", 6, 45, "in-progress"],
  ].map(([title, project, age, minutes, status], index) => ({
    id: `sample-${index}`, title, project, date: localDate(daysAgo(age)), minutes, status, notes: "", sample: true,
  }));
}

function loadEntries() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === null) {
      const samples = sampleEntries();
      localStorage.setItem(storageKey, JSON.stringify(samples));
      return samples;
    }
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new TypeError("Expected an array of entries");
    return parsed;
  } catch {
    byId("status").textContent = "Your saved entries could not be read.";
    return [];
  }
}

function saveEntries(next) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    const message = "Could not save changes in this browser.";
    if (editor.open) showFormError(message);
    else byId("status").textContent = message;
    return false;
  }
  entries = next;
  render();
  return true;
}

function renderSummary() {
  const projects = [...new Map(entries.map(({ project }) => [project.toLowerCase(), project])).values()];
  byId("total-time").textContent = formatDuration(entries.reduce((total, entry) => total + entry.minutes, 0));
  byId("shipped-count").textContent = entries.filter(({ status }) => status === "shipped").length;
  byId("project-count").textContent = projects.length;
  const options = projects.sort((a, b) => a.localeCompare(b)).map((project) => {
    const option = document.createElement("option");
    option.value = project;
    return option;
  });
  byId("project-names").replaceChildren(...options);
}

function renderChart() {
  const totals = new Map();
  for (const { date, minutes } of entries) {
    totals.set(date, (totals.get(date) ?? 0) + minutes);
  }

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = daysAgo(6 - index);
    return { date, minutes: totals.get(localDate(date)) ?? 0 };
  });
  const maxMinutes = Math.max(1, ...days.map(({ minutes }) => minutes));
  const bars = days.map(({ date, minutes }) => {
    const day = element("div", "day");
    day.setAttribute("role", "listitem");
    day.setAttribute("aria-label", `${todayFormat.format(date)}, ${minutes} minutes`);
    const slot = element("div", "bar-slot");
    const label = element("span", "bar-label", formatDuration(minutes));
    slot.setAttribute("aria-hidden", "true");
    if (minutes) {
      const bar = element("div", "bar");
      bar.style.height = `${Math.max(3, minutes / maxMinutes * 72)}px`;
      slot.append(label, bar);
    } else {
      slot.append(label);
    }
    const caption = element("span", "day-label", weekdayFormat.format(date));
    caption.setAttribute("aria-hidden", "true");
    day.append(slot, caption);
    return day;
  });
  byId("chart").replaceChildren(...bars);
  byId("chart-range").title = `${dateFormat.format(days[0].date)} – ${dateFormat.format(days[6].date)}`;
}

function sortedEntries() {
  return [...entries].reverse().sort((a, b) => b.date.localeCompare(a.date));
}

function renderEntries() {
  const query = byId("search").value.trim().toLowerCase();
  const filter = byId("filter").value;
  const visible = sortedEntries().filter((entry) =>
    (!filter || entry.status === filter) &&
    [entry.title, entry.project, entry.notes].some((value) => value.toLowerCase().includes(query))
  );

  const rows = visible.map((entry) => {
    const row = element("li", "entry");
    const detail = element("div", "entry-main");
    const date = dateFormat.format(new Date(`${entry.date}T12:00:00`));
    detail.append(element("strong", "entry-title", entry.title), element("span", "entry-meta", `${entry.project} · ${date}`));
    if (entry.notes) detail.append(element("p", "entry-notes", entry.notes));

    const button = element("button", "edit", "Edit");
    button.type = "button";
    button.dataset.id = entry.id;
    button.setAttribute("aria-label", `Edit ${entry.title}`);
    row.append(detail, element("span", `badge ${entry.status}`, statuses[entry.status]),
      element("span", "entry-time", formatDuration(entry.minutes)), button);
    return row;
  });

  const noun = entries.length === 1 ? "entry" : "entries";
  byId("entries").replaceChildren(...rows);
  byId("entry-count").textContent = query || filter ? `${visible.length} of ${entries.length} ${noun}` : `${entries.length} ${noun}`;
  byId("empty").hidden = visible.length > 0;
  byId("empty").textContent = entries.length ? "No entries match your filters." : "Log your first work entry to get started.";
  byId("demo").hidden = !entries.some(({ sample }) => sample);
  byId("export").disabled = entries.length === 0;
}

function render() {
  renderSummary();
  renderChart();
  renderEntries();
  renderRestoration(restorationMinutes(entries));
}

function restorationMinutes(records) {
  return records.reduce((total, entry) => total + (entry.sample ? 0 : entry.minutes), 0);
}

function showFormError(message) {
  byId("form-error").textContent = message;
  byId("form-error").hidden = false;
}

function openEditor(entry, session) {
  editingId = entry?.id ?? null;
  editorTimerId = session?.id ?? null;
  form.reset();
  byId("form-error").hidden = true;
  byId("editor-title").textContent = entry ? "Edit entry" : "Log work";
  byId("delete-entry").hidden = !entry;
  byId("entry-title").value = entry?.title ?? "";
  byId("entry-project").value = entry?.project ?? "";
  byId("entry-date").value = entry?.date ?? localDate(new Date());
  byId("entry-minutes").value = entry?.minutes ?? session?.minutes ?? "";
  byId("entry-status").value = entry?.status ?? "in-progress";
  byId("entry-notes").value = entry?.notes ?? "";
  editor.showModal();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const title = data.get("title").trim();
  const project = data.get("project").trim();
  if (!title || !project) {
    showFormError("Enter a title and project name.");
    byId(title ? "entry-project" : "entry-title").focus();
    return;
  }

  const entry = {
    id: editingId ?? editorTimerId ?? globalThis.crypto.randomUUID(),
    title,
    project,
    date: data.get("date"),
    minutes: Number(data.get("minutes")),
    status: data.get("status"),
    notes: data.get("notes").trim(),
  };
  if (entries.some(({ id, sample }) => id === editingId && sample)) entry.sample = true;
  const next = entries.some(({ id }) => id === entry.id)
    ? entries.map((item) => item.id === entry.id ? entry : item)
    : [...entries, entry];
  const previousStage = byId("world-unlock").textContent;
  if (saveEntries(next)) {
    if (editorTimerId && timer.id === editorTimerId) {
      timer = emptyTimer();
      saveTimer(timer);
      renderTimer();
    }
    const stage = byId("world-unlock").textContent;
    const message = editingId ? "Entry updated." : "Entry saved.";
    byId("status").textContent = previousStage === stage ? message : `${message} Riverbend: ${stage}.`;
    editor.close();
    focusEntry(editingId);
  }
});

function focusEntry(id) {
  const button = [...byId("entries").querySelectorAll("button")].find((item) => item.dataset.id === id);
  (button ?? byId("add-entry")).focus({ preventScroll: true });
}

function csvCell(value) {
  let cell = String(value);
  // Keep user-entered text from being interpreted as a spreadsheet formula.
  if (/^\s*[=+@-]|^[\t\r\n]/.test(cell)) cell = "'" + cell;
  return '"' + cell.replaceAll('"', '""') + '"';
}

function exportEntries() {
  const rows = [["Date", "Project", "Title", "Minutes", "Status", "Notes"]];
  for (const entry of sortedEntries()) {
    rows.push([entry.date, entry.project, entry.title, entry.minutes, statuses[entry.status], entry.notes]);
  }
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `devtrail-${localDate(new Date())}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  byId("status").textContent = "CSV export started.";
}

function emptyTimer() {
  return { id: null, startedAt: null, elapsed: 0 };
}

function loadTimer() {
  try {
    const saved = JSON.parse(localStorage.getItem(timerKey));
    if (saved?.id && !entries.some(({ id }) => id === saved.id)) return saved;
  } catch {
    return emptyTimer();
  }
  return emptyTimer();
}

function saveTimer(next) {
  try {
    localStorage.setItem(timerKey, JSON.stringify(next));
    timer = next;
    return true;
  } catch {
    byId("status").textContent = "Could not save the timer in this browser.";
    return false;
  }
}

function elapsedTime() {
  return timer.elapsed + (timer.startedAt === null ? 0 : Math.max(0, Date.now() - timer.startedAt));
}

function renderTimer() {
  const seconds = Math.floor(elapsedTime() / 1000);
  const hours = Math.floor(seconds / 3600);
  const clock = [Math.floor(seconds / 60) % 60, seconds % 60];
  if (hours > 0) clock.unshift(hours);
  const value = clock.map((part) => String(part).padStart(2, "0")).join(":");
  if (byId("timer-clock").textContent !== value) byId("timer-clock").textContent = value;
  byId("timer-toggle").textContent = timer.startedAt !== null ? "Pause" : timer.id ? "Resume" : "Start timer";
  byId("timer-log").disabled = seconds < 1;
  byId("timer-reset").hidden = !timer.id;
}

byId("timer-toggle").addEventListener("click", () => {
  const next = timer.startedAt === null
    ? { ...timer, id: timer.id ?? globalThis.crypto.randomUUID(), startedAt: Date.now() }
    : { ...timer, startedAt: null, elapsed: elapsedTime() };
  if (saveTimer(next)) renderTimer();
});
byId("timer-log").addEventListener("click", () => {
  const elapsed = elapsedTime();
  if (!saveTimer({ ...timer, startedAt: null, elapsed })) return;
  renderTimer();
  const minutes = Math.min(1440, Math.max(1, Math.floor(elapsed / 60000)));
  openEditor(null, { id: timer.id, minutes });
});
byId("timer-reset").addEventListener("click", () => {
  if (saveTimer(emptyTimer())) {
    renderTimer();
    byId("timer-toggle").focus();
  }
});

byId("add-entry").addEventListener("click", () => openEditor());
byId("close-editor").addEventListener("click", () => editor.close());
byId("search").addEventListener("input", renderEntries);
byId("filter").addEventListener("change", renderEntries);
byId("export").addEventListener("click", exportEntries);
byId("clear-demo").addEventListener("click", () => {
  if (saveEntries(entries.filter(({ sample }) => !sample))) {
    byId("status").textContent = "Sample entries removed.";
    byId("add-entry").focus({ preventScroll: true });
  }
});
byId("entries").addEventListener("click", (event) => {
  const id = event.target.closest("button")?.dataset.id;
  const entry = entries.find((item) => item.id === id);
  if (entry) openEditor(entry);
});
byId("delete-entry").addEventListener("click", () => {
  if (window.confirm("Delete this entry?") && saveEntries(entries.filter(({ id }) => id !== editingId))) {
    byId("status").textContent = "Entry deleted.";
    editor.close();
    focusEntry(null);
  }
});

function updateNav() {
  const section = ["#journal", "#world", "#tasks"].includes(location.hash) ? location.hash : "#overview";
  for (const link of document.querySelectorAll(".sidebar nav a")) {
    if (link.hash === section) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

window.addEventListener("hashchange", updateNav);
window.addEventListener("storage", (event) => {
  if (event.key === storageKey) {
    entries = loadEntries();
    render();
  }
  if (event.key === timerKey) {
    timer = loadTimer();
    renderTimer();
  }
  if (event.key === restorationKey) renderRestoration(restorationMinutes(entries));
  if (event.key === taskKey) refreshTasks();
});
updateNav();
byId("today").textContent = todayFormat.format(new Date());
initializeRestoration(() => restorationMinutes(loadEntries()));
render();
renderTimer();
refreshTasks();
setInterval(renderTimer, 250);
