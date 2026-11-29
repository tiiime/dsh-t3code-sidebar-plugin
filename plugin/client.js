window.__ModuleLoader__.load({id:"dsh-t3code-sidebar-plugin",factory:require=>{var module={exports:{}};var exports=module.exports;var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.jsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// src/client/t3overlay.jsx
var import_react2 = require("react");
var import_react_dom = require("react-dom");

// src/client/t3shell.jsx
var import_react = require("react");

// src/client/model.js
var CATEGORY_NORMAL = "normal";
var CATEGORY_WORKING = "working";
var CATEGORY_SNOOZED = "snoozed";
var CATEGORY_SETTLED = "settled";
var SHELF_DEFAULTS = Object.freeze({
  working: true,
  snoozed: false,
  settled: false
});
function createDefaultState() {
  return {
    statuses: {},
    shelves: { ...SHELF_DEFAULTS },
    collapsedWorkspaces: {}
  };
}
function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function normalizeState(raw) {
  const base = createDefaultState();
  if (!isRecord(raw)) return base;
  if (isRecord(raw.statuses)) {
    for (const [id, entry] of Object.entries(raw.statuses)) {
      if (!isRecord(entry)) continue;
      if (entry.state !== CATEGORY_SNOOZED && entry.state !== CATEGORY_SETTLED) continue;
      base.statuses[id] = {
        state: entry.state,
        at: Number.isFinite(entry.at) ? entry.at : 0,
        ...Number.isFinite(entry.until) ? { until: entry.until } : {}
      };
    }
  }
  if (isRecord(raw.shelves)) {
    for (const key of Object.keys(SHELF_DEFAULTS)) {
      if (typeof raw.shelves[key] === "boolean") base.shelves[key] = raw.shelves[key];
    }
  }
  if (isRecord(raw.collapsedWorkspaces)) {
    for (const [id, collapsed] of Object.entries(raw.collapsedWorkspaces)) {
      if (collapsed === true) base.collapsedWorkspaces[id] = true;
    }
  }
  return base;
}
function workspaceBasename(path) {
  if (typeof path !== "string" || path === "") return "";
  const cleaned = path.replace(/[\\/]+$/, "");
  const index = Math.max(cleaned.lastIndexOf("/"), cleaned.lastIndexOf("\\"));
  return index === -1 ? cleaned : cleaned.slice(index + 1);
}
function workspaceTitle(workspace, fallback = "") {
  const title = typeof workspace?.title === "string" ? workspace.title.trim() : "";
  return title || workspaceBasename(workspace?.path) || fallback;
}
function sessionTitle(session, fallback = "") {
  if (session?.blank === true) return "";
  const display = typeof session?.displayTitle === "string" ? session.displayTitle.trim() : "";
  if (display !== "") return display;
  const title = typeof session?.title === "string" ? session.title.trim() : "";
  if (title !== "") return title;
  return workspaceBasename(session?.cwd) || fallback;
}
function childRunningCount(list, statuses, sessionId) {
  const catalog = list?.projectionsBySession?.[sessionId]?.values?.subagentCatalog;
  if (!Array.isArray(catalog)) return 0;
  let count = 0;
  for (const child of catalog) {
    const childId = typeof child === "string" ? child : child?.id;
    if (childId === void 0) continue;
    const status = statuses?.get?.(childId);
    const running = status?.running ?? list?.byId?.[childId]?.running;
    if (running === true) count += 1;
  }
  return count;
}
function pendingLabelKey(pending) {
  switch (pending?.kind) {
    case "approval":
      return "pendingApproval";
    case "plan-review":
      return "pendingPlan";
    case "question":
      return "pendingQuestion";
    default:
      return "";
  }
}
function classifySession({ archived, manual, status, childRunning }) {
  if (archived) return CATEGORY_SETTLED;
  if (manual === CATEGORY_SNOOZED) return CATEGORY_SNOOZED;
  if (status?.running === true || status?.pendingInteraction !== void 0 || childRunning > 0) {
    return CATEGORY_WORKING;
  }
  if (manual === CATEGORY_SETTLED) return CATEGORY_SETTLED;
  return CATEGORY_NORMAL;
}
function sortNormalRows(left, right) {
  if (left.pinned !== right.pinned) return left.pinned ? -1 : 1;
  return right.updatedAt - left.updatedAt;
}
function sortWorkingRows(left, right) {
  return right.updatedAt - left.updatedAt;
}
function sortManualRows(left, right) {
  return (right.manualAt || right.updatedAt) - (left.manualAt || left.updatedAt);
}
function sortSettledRows(left, right) {
  if (left.archived !== right.archived) return left.archived ? 1 : -1;
  return (right.manualAt || right.updatedAt) - (left.manualAt || left.updatedAt);
}
function buildModel({ list, workspaces, statuses, state, currentId, panelActive, now = Date.now() }) {
  const items = Array.isArray(workspaces?.items) ? workspaces.items : [];
  const archived = new Set(workspaces?.archivedSessionIds ?? []);
  const pinned = new Set(workspaces?.pinnedSessionIds ?? []);
  const ids = Array.isArray(list?.ids) ? list.ids : [];
  const byId = list?.byId ?? {};
  const rows = [];
  for (const id of ids) {
    const session = byId[id];
    if (session === void 0 || session === null) continue;
    if (session.origin === "subagent") continue;
    if (session.blank === true && id !== currentId) continue;
    const isArchived = archived.has(id);
    const status = statuses?.get?.(id);
    const manualEntry = state?.statuses?.[id];
    const expiredSnooze = manualEntry?.state === CATEGORY_SNOOZED && Number.isFinite(manualEntry.until) && manualEntry.until <= now;
    const manual = expiredSnooze ? null : manualEntry?.state ?? null;
    const childRunning = childRunningCount(list, statuses, id);
    const category = classifySession({ archived: isArchived, manual, status, childRunning });
    const pending = status?.pendingInteraction;
    rows.push({
      id,
      session,
      title: sessionTitle(session),
      updatedAt: Number.isFinite(session.updatedAt) ? session.updatedAt : 0,
      archived: isArchived,
      pinned: !isArchived && pinned.has(id),
      manual,
      manualAt: Number.isFinite(manualEntry?.at) ? manualEntry.at : 0,
      snoozedUntil: Number.isFinite(manualEntry?.until) ? manualEntry.until : 0,
      category,
      status,
      pending,
      pendingKey: pendingLabelKey(pending),
      childRunning,
      unread: !isArchived && status?.completionUnread === true,
      workspaceId: void 0,
      workspaceTitle: ""
    });
  }
  const rowById = new Map(rows.map((row) => [row.id, row]));
  const claimed = /* @__PURE__ */ new Set();
  const groups = [];
  for (const workspace of items) {
    const workspaceId = workspace.workspaceId;
    const title = workspaceTitle(workspace, "");
    const members = [];
    for (const id of workspace.sessionIds ?? []) {
      const row = rowById.get(id);
      if (row === void 0 || claimed.has(id)) continue;
      claimed.add(id);
      row.workspaceId = workspaceId;
      row.workspaceTitle = title;
      members.push(row);
    }
    const normalRows = members.filter((row) => row.category === CATEGORY_NORMAL).sort(sortNormalRows);
    groups.push({
      id: "ws:" + workspaceId,
      workspaceId,
      title,
      path: workspace.path,
      sessionCount: members.length,
      rows: normalRows
    });
  }
  const ungroupedRows = rows.filter((row) => !claimed.has(row.id));
  for (const row of ungroupedRows) row.workspaceTitle = "";
  groups.push({
    id: "ungrouped",
    workspaceId: void 0,
    title: "",
    path: "",
    sessionCount: ungroupedRows.length,
    rows: ungroupedRows.filter((row) => row.category === CATEGORY_NORMAL).sort(sortNormalRows)
  });
  const working = rows.filter((row) => row.category === CATEGORY_WORKING).sort(sortWorkingRows);
  const snoozed = rows.filter((row) => row.category === CATEGORY_SNOOZED).sort(sortManualRows);
  const settled = rows.filter((row) => row.category === CATEGORY_SETTLED).sort(sortSettledRows);
  return {
    rows,
    rowById,
    groups,
    working,
    snoozed,
    settled,
    counts: {
      total: rows.length,
      normal: rows.filter((row) => row.category === CATEGORY_NORMAL).length,
      working: working.length,
      snoozed: snoozed.length,
      settled: settled.length
    },
    currentId: panelActive ? void 0 : currentId
  };
}
function searchRows(rows, query, remoteItems = []) {
  const q = typeof query === "string" ? query.trim().toLowerCase() : "";
  if (q === "") return { items: [], hasMore: false };
  const rowById = new Map(rows.map((row) => [row.id, row]));
  const local = rows.filter((row) => {
    if (row.session?.blank === true) return false;
    const fields = [row.title, row.session?.displayTitle, row.session?.cwd, row.id, row.workspaceTitle];
    return fields.some((field) => typeof field === "string" && field.toLowerCase().includes(q));
  });
  local.sort((left, right) => right.updatedAt - left.updatedAt);
  const included = new Set(local.map((row) => row.id));
  const items = local.map((row) => ({ ...row, snippet: "" }));
  for (const item of remoteItems) {
    const row = rowById.get(item.sessionId ?? item.id);
    if (row === void 0 || included.has(row.id)) continue;
    included.add(row.id);
    items.push({ ...row, snippet: typeof item.snippet === "string" ? item.snippet : "" });
  }
  return { items, hasMore: items.length >= 30 };
}
function relativeTime(ms, now, t, language = "zh-CN") {
  if (!Number.isFinite(ms) || ms <= 0) return "";
  const delta = Math.max(0, now - ms);
  const minutes = Math.floor(delta / 6e4);
  if (minutes < 1) return t("timeNow");
  if (minutes < 60) return t("timeMinutes", { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t("timeHours", { n: hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return t("timeDays", { n: days });
  try {
    return new Intl.DateTimeFormat(language, { month: "numeric", day: "numeric" }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleDateString();
  }
}
function highlightParts(text, query) {
  const source = typeof text === "string" ? text : "";
  const q = typeof query === "string" ? query.trim() : "";
  if (q === "") return [{ text: source, match: false }];
  const lower = source.toLowerCase();
  const needle = q.toLowerCase();
  const parts = [];
  let cursor = 0;
  for (; ; ) {
    const index = lower.indexOf(needle, cursor);
    if (index === -1) {
      if (cursor < source.length) parts.push({ text: source.slice(cursor), match: false });
      break;
    }
    if (index > cursor) parts.push({ text: source.slice(cursor, index), match: false });
    parts.push({ text: source.slice(index, index + q.length), match: true });
    cursor = index + q.length;
  }
  return parts.length === 0 ? [{ text: source, match: false }] : parts;
}

// src/client/shellStyles.js
var SHELL_STYLES = `
.t3s-shell {
  position: relative;
  box-sizing: border-box;
  height: 100vh;
  max-height: 100vh;
  height: 100dvh;
  max-height: 100dvh;
  --t3s-bg: #fafafa;
  --t3s-panel: #ffffff;
  --t3s-text: #18181b;
  --t3s-muted: #71717a;
  --t3s-dim: #a1a1aa;
  --t3s-border: #e4e4e7;
  --t3s-hover: #f4f4f5;
  --t3s-active: #ffffff;
  --t3s-selected: #f4f4f5;
  --t3s-blue: #2563eb;
  --t3s-amber: #b45309;
  --t3s-green: #047857;
  --t3s-violet: #6d28d9;
  --t3s-indigo: #4f46e5;
  --t3s-red: #b91c1c;
  --t3s-shadow: 0 12px 32px rgb(0 0 0 / 0.14);
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  background: var(--t3s-bg);
  color: var(--t3s-text);
  font-family: var(--dsh-font-sans, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif);
  font-size: 14px;
  line-height: 1.4;
  overflow: hidden;
}

body[data-ds-dark-theme] .t3s-shell {
  --t3s-bg: #000000;
  --t3s-panel: #0a0a0a;
  --t3s-text: #f1f3f7;
  --t3s-muted: #a3a3a3;
  --t3s-dim: #8f8f8f;
  --t3s-border: rgb(255 255 255 / 0.08);
  --t3s-hover: #191a1d;
  --t3s-active: #191a1d;
  --t3s-selected: #151515;
  --t3s-blue: #60a5fa;
  --t3s-amber: #fbbf24;
  --t3s-green: #34d399;
  --t3s-violet: #a78bfa;
  --t3s-indigo: #a5b4fc;
  --t3s-red: #f87171;
  --t3s-shadow: 0 16px 40px rgb(0 0 0 / 0.65);
}

.t3s-shell *,
.t3s-shell *::before,
.t3s-shell *::after {
  box-sizing: border-box;
}

.t3s-shell button {
  font: inherit;
  color: inherit;
}

.t3s-shell button:focus-visible,
.t3s-shell input:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--t3s-blue) 70%, transparent);
  outline-offset: 1px;
}

html[data-platform='darwin'] .t3s-shell {
  padding-top: 38px;
}

html[data-windows-titlebar] .t3s-shell {
  padding-top: 34px;
}

.t3s-top {
  flex: none;
  display: flex;
  align-items: center;
  height: 44px;
  padding: 0 8px 0 12px;
  -webkit-app-region: drag;
}

.t3s-brand {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  padding: 4px 2px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--t3s-text);
  font-size: 14px;
  font-weight: 500;
  letter-spacing: -0.01em;
  cursor: pointer;
  -webkit-app-region: no-drag;
}

.t3s-fish {
  display: block;
  flex: none;
  color: var(--t3s-text);
}

.t3s-brand-name {
  color: var(--t3s-text);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: -0.04em;
  line-height: 20px;
}

.t3s-brand-badge {
  display: inline-flex;
  align-items: center;
  height: 15px;
  padding: 0 4px;
  border-radius: 3px;
  background: var(--t3s-text);
  color: var(--t3s-bg);
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.08em;
  line-height: 1;
}

.t3s-brand:hover {
  color: var(--t3s-text);
  opacity: 0.86;
}





.t3s-top-spacer {
  flex: 1;
}

.t3s-topbtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--t3s-muted);
  cursor: pointer;
  -webkit-app-region: no-drag;
}

.t3s-topbtn:hover {
  background: var(--t3s-hover);
  color: var(--t3s-text);
}

.t3s-searchrow {
  flex: none;
  display: flex;
  align-items: center;
  gap: 2px;
  height: 38px;
  padding: 2px 8px 4px;
}

.t3s-searchbtn {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
  height: 30px;
  padding: 0 6px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--t3s-muted);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.t3s-searchbtn:hover {
  background: var(--t3s-hover);
  color: var(--t3s-text);
}

.t3s-searchbtn kbd {
  margin-left: auto;
  padding: 0 4px;
  border: 1px solid var(--t3s-border);
  border-radius: 3px;
  color: var(--t3s-dim);
  font-family: inherit;
  font-size: 9px;
  line-height: 14px;
}

.t3s-searchbox {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: 1;
  min-width: 0;
  height: 30px;
  padding: 0 7px;
  border: 1px solid var(--t3s-border);
  border-radius: 6px;
  background: var(--t3s-panel);
  color: var(--t3s-muted);
}

.t3s-searchbox:focus-within {
  border-color: color-mix(in srgb, var(--t3s-blue) 55%, var(--t3s-border));
}

.t3s-searchinput {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--t3s-text);
  font-size: 13px;
}

.t3s-searchinput::placeholder {
  color: var(--t3s-dim);
}

.t3s-searchclear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 18px;
  height: 18px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--t3s-muted);
  cursor: pointer;
}

.t3s-searchclear:hover {
  background: var(--t3s-hover);
  color: var(--t3s-text);
}

.t3s-search-actions {
  display: flex;
  align-items: center;
  gap: 1px;
  flex: none;
}

.t3s-list {
  flex: 1;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 2px 6px 8px;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--t3s-muted) 35%, transparent) transparent;
}

.t3s-list::-webkit-scrollbar {
  width: 6px;
}

.t3s-list::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: color-mix(in srgb, var(--t3s-muted) 30%, transparent);
}

.t3s-thread,
.t3s-slim {
  cursor: grab;
}

.t3s-thread[data-dragging='true'],
.t3s-slim[data-dragging='true'] {
  opacity: 0.22;
  border-color: var(--t3s-border);
  background: color-mix(in srgb, var(--t3s-muted) 6%, transparent);
  cursor: grabbing;
}

body.t3s-is-dragging,
body.t3s-is-dragging * {
  cursor: grabbing !important;
}

.t3s-drag-ghost {
  position: fixed;
  z-index: 80;
  pointer-events: none;
  opacity: 0.98;
  transform: scale(1.015);
  transform-origin: center;
  will-change: left, top;
}

.t3s-drag-ghost .t3s-drag-card {
  background: var(--t3s-panel);
  border: 1px solid color-mix(in srgb, var(--t3s-border) 80%, transparent);
  box-shadow: 0 14px 36px rgb(0 0 0 / 0.22), 0 2px 8px rgb(0 0 0 / 0.12);
}

body[data-ds-dark-theme] .t3s-drag-ghost .t3s-drag-card {
  box-shadow: 0 18px 42px rgb(0 0 0 / 0.7), 0 2px 10px rgb(0 0 0 / 0.5);
}

.t3s-drag-ghost .t3s-thread {
  cursor: grabbing;
}

.t3s-thread[data-drop='before']::before,
.t3s-thread[data-drop='after']::after,
.t3s-slim[data-drop='before']::before,
.t3s-slim[data-drop='after']::after {
  content: '';
  position: absolute;
  left: 6px;
  right: 6px;
  height: 2px;
  border-radius: 2px;
  background: var(--t3s-blue);
  pointer-events: none;
  z-index: 5;
}

.t3s-thread[data-drop='before']::before,
.t3s-slim[data-drop='before']::before {
  top: -2px;
}

.t3s-thread[data-drop='after']::after,
.t3s-slim[data-drop='after']::after {
  bottom: -2px;
}

.t3s-thread {
  position: relative;
  flex: none;
  height: 78px;
  padding: 8px 10px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  cursor: pointer;
  overflow: visible;
}

.t3s-thread[data-menu='true'] {
  z-index: 20;
}

body[data-ds-dark-theme] .t3s-thread[data-active='true'] {
  background: var(--t3s-active);
  border-color: rgb(255 255 255 / 0.04);
}

.t3s-thread[data-active='true'] {
  background: var(--t3s-active);
  border-color: color-mix(in srgb, var(--t3s-border) 75%, transparent);
}

.t3s-thread:hover {
  background: var(--t3s-hover);
  border-color: transparent;
}

.t3s-thread-top {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 20px;
  min-width: 0;
}

.t3s-project {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--t3s-muted);
  font-size: 12px;
  font-weight: 400;
}

.t3s-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 16px;
  height: 16px;
  border-radius: 4px;
  color: #fff;
  font-size: 7px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1;
  text-transform: uppercase;
}

.t3s-pin {
  flex: none;
  color: var(--t3s-dim);
}

.t3s-status {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex: none;
  max-width: 96px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--t3s-muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.t3s-status[data-tone='working'] { color: var(--t3s-blue); }
.t3s-status[data-tone='approval'] { color: var(--t3s-amber); }
.t3s-status[data-tone='input'] { color: var(--t3s-indigo); }
.t3s-status[data-tone='done'] { color: var(--t3s-green); }
.t3s-status[data-tone='snoozed'] { color: var(--t3s-amber); }
.t3s-status[data-tone='error'] { color: var(--t3s-red); }

.t3s-status-icon {
  display: inline-flex;
  flex: none;
}

.t3s-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  flex: none;
  border-radius: 50%;
  background: currentColor;
}

/* T3 duty-cycles its running dot: long holds with stepped ramps keep the
   compositor from repainting every frame. */
@keyframes t3s-running-pulse {
  0%,
  40% {
    opacity: 1;
    animation-timing-function: steps(6);
  }
  50%,
  90% {
    opacity: 0.5;
    animation-timing-function: steps(6);
  }
  100% {
    opacity: 1;
  }
}

.t3s-status[data-tone='working'] .t3s-dot {
  animation: t3s-running-pulse 2s infinite;
}

@media (prefers-reduced-motion: reduce) {
  .t3s-status[data-tone='working'] .t3s-dot {
    animation: none;
  }
}

.t3s-rename {
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
  margin-top: 3px;
}

.t3s-rename-input {
  flex: 1;
  min-width: 0;
  height: 22px;
  padding: 0 5px;
  border: 1px solid var(--t3s-border);
  border-radius: 4px;
  background: var(--t3s-panel);
  color: var(--t3s-text);
  font-size: 13px;
  outline: none;
}

.t3s-rename-input:focus {
  border-color: color-mix(in srgb, var(--t3s-blue) 55%, var(--t3s-border));
}

.t3s-title {
  display: block;
  min-width: 0;
  margin-top: 3px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--t3s-text);
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  letter-spacing: -0.005em;
}

.t3s-thread[data-recede='true'] .t3s-title {
  color: color-mix(in srgb, var(--t3s-text) 75%, transparent);
  font-weight: 400;
}

.t3s-meta {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  margin-top: 3px;
  overflow: hidden;
  color: var(--t3s-dim);
  font-size: 12px;
  line-height: 16px;
}

.t3s-meta span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.t3s-meta strong {
  font-weight: 500;
  color: var(--t3s-green);
}

.t3s-meta-tag {
  flex: none;
  padding: 0 4px;
  border: 1px solid color-mix(in srgb, var(--t3s-dim) 35%, transparent);
  border-radius: 3px;
  color: var(--t3s-dim);
  font-size: 9px;
  line-height: 13px;
  text-transform: uppercase;
  letter-spacing: .02em;
}

.t3s-actions {
  position: absolute;
  top: 6px;
  right: 6px;
  display: none;
  align-items: center;
  gap: 1px;
  padding-left: 6px;
  background: var(--t3s-hover);
}

.t3s-thread:hover .t3s-actions,
.t3s-thread[data-menu='true'] .t3s-actions {
  display: flex;
}

.t3s-thread:hover .t3s-status,
.t3s-thread[data-menu='true'] .t3s-status {
  visibility: hidden;
}

.t3s-actionbtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--t3s-muted);
  cursor: pointer;
}

.t3s-actionbtn:hover {
  background: color-mix(in srgb, var(--t3s-muted) 16%, transparent);
  color: var(--t3s-text);
}

.t3s-actionbtn[data-danger='true']:hover {
  color: var(--t3s-red);
}

.t3s-slim {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
  height: 34px;
  padding: 0 9px;
  border-radius: 6px;
  color: var(--t3s-muted);
  font-size: 13px;
  cursor: pointer;
}

.t3s-slim:hover,
.t3s-slim[data-active='true'] {
  background: var(--t3s-hover);
  color: var(--t3s-text);
}

.t3s-slim-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.t3s-slim-time {
  flex: none;
  font-size: 11px;
  color: var(--t3s-dim);
  font-variant-numeric: tabular-nums;
}

.t3s-slim-undo {
  display: none;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--t3s-muted);
  cursor: pointer;
}

.t3s-slim:hover .t3s-slim-undo,
.t3s-slim-undo:focus-visible {
  display: inline-flex;
}

.t3s-slim:hover .t3s-slim-time {
  display: none;
}

.t3s-section {
  flex: none;
  margin-top: 4px;
}

.t3s-section[data-first='true'] {
  margin-top: auto;
}

.t3s-section-head {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  height: 30px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--t3s-muted);
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}

.t3s-section-head:hover {
  background: var(--t3s-hover);
  color: var(--t3s-text);
}

.t3s-section-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.t3s-section-count {
  flex: none;
  color: var(--t3s-dim);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.t3s-chev {
  flex: none;
  color: var(--t3s-dim);
  transition: transform 140ms ease;
}

.t3s-chev[data-open='true'] {
  transform: rotate(90deg);
}

.t3s-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 28px 12px;
  text-align: center;
  color: var(--t3s-dim);
  font-size: 12px;
}

.t3s-empty strong {
  color: var(--t3s-muted);
  font-size: 13px;
  font-weight: 500;
}

.t3s-empty-actions {
  display: flex;
  gap: 4px;
  margin-top: 3px;
}

.t3s-btn {
  height: 26px;
  padding: 0 9px;
  border: 1px solid var(--t3s-border);
  border-radius: 5px;
  background: var(--t3s-panel);
  color: var(--t3s-muted);
  font-size: 12px;
  cursor: pointer;
}

.t3s-btn:hover {
  background: var(--t3s-hover);
  color: var(--t3s-text);
}

.t3s-footer {
  flex: none;
  display: flex;
  align-items: center;
  gap: 1px;
  height: 44px;
  padding: 0 8px;
  border-top: 1px solid var(--t3s-border);
}

.t3s-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  flex: none;
  margin-right: 2px;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, var(--t3s-muted) 13%, transparent);
  color: var(--t3s-muted);
  cursor: pointer;
}

.t3s-avatar:hover {
  background: color-mix(in srgb, var(--t3s-muted) 20%, transparent);
  color: var(--t3s-text);
}

.t3s-avatar img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.t3s-avatar-initial {
  color: var(--t3s-text);
  font-size: 10px;
  font-weight: 700;
}

.t3s-footerbtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--t3s-muted);
  cursor: pointer;
}

.t3s-footerbtn:hover {
  background: var(--t3s-hover);
  color: var(--t3s-text);
}

.t3s-mode {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  margin-left: auto;
  padding: 0 6px;
  border: 1px solid var(--t3s-border);
  border-radius: 5px;
  background: transparent;
  color: var(--t3s-muted);
  font-size: 11px;
  cursor: pointer;
}

.t3s-mode:hover {
  background: var(--t3s-hover);
  color: var(--t3s-text);
}

.t3s-mode b {
  color: var(--t3s-text);
  font-weight: 600;
}

.t3s-mode-sep {
  color: var(--t3s-dim);
}

.t3s-menu {
  position: absolute;
  z-index: 30;
  top: 34px;
  right: 6px;
  width: 210px;
  padding: 4px;
  border: 1px solid var(--t3s-border);
  border-radius: 7px;
  background: var(--t3s-panel);
  box-shadow: var(--t3s-shadow);
}

.t3s-menu-title {
  padding: 5px 7px 4px;
  color: var(--t3s-dim);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.t3s-menu-item {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  height: 28px;
  padding: 0 7px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--t3s-muted);
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}

.t3s-menu-item:hover {
  background: var(--t3s-hover);
  color: var(--t3s-text);
}

.t3s-menu-item[data-danger='true']:hover {
  color: var(--t3s-red);
}

.t3s-menu-item:disabled {
  cursor: default;
  opacity: 0.45;
}

.t3s-menu-sep {
  height: 1px;
  margin: 4px 5px;
  background: var(--t3s-border);
}

.t3s-search-result {
  display: flex;
  flex-direction: column;
  gap: 1px;
  flex: none;
  width: 100%;
  padding: 5px 9px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.t3s-search-result:hover,
.t3s-search-result[data-active='true'] {
  background: var(--t3s-hover);
}

.t3s-search-result-top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.t3s-search-result-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--t3s-text);
  font-size: 13px;
}

.t3s-search-result-meta {
  padding-left: 22px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--t3s-muted);
  font-size: 11px;
}

.t3s-mark {
  border-radius: 2px;
  background: color-mix(in srgb, var(--t3s-amber) 30%, transparent);
  color: inherit;
}

.t3s-notice {
  flex: none;
  margin: 0 8px 4px;
  padding: 5px 7px;
  border-radius: 5px;
  background: color-mix(in srgb, var(--t3s-muted) 12%, transparent);
  color: var(--t3s-muted);
  font-size: 11px;
  line-height: 15px;
}

.t3s-notice[data-tone='error'] {
  background: color-mix(in srgb, var(--t3s-red) 12%, transparent);
  color: var(--t3s-red);
}

.t3s-rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  height: 100%;
  padding: 8px 0;
  background: var(--t3s-bg);
}

.t3s-railbtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--t3s-muted);
  cursor: pointer;
}

.t3s-railbtn:hover {
  background: var(--t3s-hover);
  color: var(--t3s-text);
}

.t3s-rail-brand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  margin-bottom: 4px;
  color: var(--t3s-text);
}

.t3s-spinner {
  width: 12px;
  height: 12px;
  border: 1.5px solid color-mix(in srgb, var(--t3s-muted) 30%, transparent);
  border-top-color: var(--t3s-muted);
  border-radius: 50%;
  animation: t3s-shell-spin 700ms linear infinite;
}

@keyframes t3s-shell-spin {
  to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
  .t3s-chev {
    transition: none;
  }
  .t3s-spinner {
    animation: none;
  }
}
`;

// locale/en.json
var en_default = {
  meta: {
    title: "DSH T3 Code Sidebar",
    description: "Adds a T3 mode toggle to the DSH sidebar. T3 mode replaces the left column with a close reproduction of T3 Code's compact thread list: DeepSeek Harness brand, search and project filter, flat thread cards with drag reordering with project badges, status pills, Working/Snoozed/Settled shelves, hover actions, context menus, rename, pin, snooze presets, settle, fork, copy, archive, and add-workspace. A user-avatar and settings entry sit at the bottom left and open in place, with a duty-cycled running pulse. Switch back to the original DSH sidebar from the footer or with Cmd/Ctrl+Shift+T. Settings, account, and drag reordering are only in the original mode or not included."
  },
  title: "Sessions",
  search: "Search sessions",
  searchPlaceholder: "Search sessions",
  clearSearch: "Clear search",
  addWorkspace: "Add workspace",
  newSession: "New session",
  newSessionIn: "New session in {name}",
  emptyTitle: "No sessions yet",
  emptyHint: "Start a session or add a workspace.",
  noMatches: "No matching sessions",
  searching: "Searching\u2026",
  searchHasMore: "Showing the first {n} matches",
  searchError: "Content search is unavailable right now",
  working: "Working",
  workingAuto: "Working (auto)",
  snoozed: "Snoozed",
  settled: "Settled",
  normal: "Normal",
  shelfEmpty: "Nothing here yet",
  groupEmpty: "No normal sessions",
  showMore: "Show more",
  showLess: "Show less",
  ungrouped: "Ungrouped",
  untitledWorkspace: "Untitled workspace",
  untitledSession: "Untitled session",
  pinned: "Pinned",
  pin: "Pin",
  unpin: "Unpin",
  archive: "Archive",
  unarchive: "Unarchive",
  archived: "Archived",
  rename: "Rename",
  fork: "Fork",
  copyId: "Copy session ID",
  status: "Status",
  moveTo: "Move to",
  rowMenu: "Session actions",
  sessionActions: "Actions for {name}",
  openArchived: "Archived sessions cannot be opened. Unarchive to open.",
  timeNow: "just now",
  timeMinutes: "{n} min",
  timeHours: "{n} hr",
  timeDays: "{n} d",
  pendingApproval: "Approval",
  pendingPlan: "Plan review",
  pendingQuestion: "Answer",
  unread: "New result",
  runningChild: "{n} running subagent",
  noticePinned: "Pinned",
  noticeUnpinned: "Unpinned",
  noticeArchived: "Archived",
  noticeUnarchived: "Unarchived",
  noticeRenamed: "Renamed",
  noticeForked: "Fork created",
  noticeCopied: "Session ID copied",
  noticeWorkspaceAdded: "Workspace added",
  noticeWorkspaceAddFailed: "Could not add workspace",
  errorGeneric: "Action failed",
  errorRenameEmpty: "Title cannot be empty",
  archiveRunning: "This session is still working. Stop it before archiving.",
  forkUnavailable: "This session has no completed turn to fork yet.",
  expandShelf: "Expand {name}",
  collapseShelf: "Collapse {name}",
  expandWorkspace: "Expand {name}",
  collapseWorkspace: "Collapse {name}",
  railSearch: "Search sessions",
  railAdd: "Add workspace",
  renamePlaceholder: "Session title",
  save: "Save",
  cancel: "Cancel",
  loading: "Loading\u2026",
  statusAutoHint: "Working is set automatically while a session runs.",
  archivedHint: "Archived sessions stay in Settled until you unarchive them.",
  switchToT3: "Switch to T3 mode",
  switchToDsh: "Switch back to the original sidebar",
  conversation: "Conversation",
  collapseSidebar: "Collapse sidebar",
  expandSidebar: "Expand sidebar",
  settings: "Settings",
  plugins: "Plugins",
  automations: "Automation tasks",
  filterProjects: "Filter projects",
  allProjects: "All projects",
  local: "Local",
  done: "Done",
  snooze: "Snooze",
  snoozeHour: "In 1 hour",
  snoozeFourHours: "In 4 hours",
  snoozeTomorrow: "Tomorrow morning",
  snoozeWeek: "In 1 week",
  wakeNow: "Wake now",
  settle: "Settle",
  unsettle: "Un-settle",
  account: "Account",
  t3Mode: "T3 mode",
  gitRepository: "git repo",
  worktree: "worktree"
};

// src/client/t3shell.jsx
var import_jsx_runtime = require("react/jsx-runtime");
var STORAGE_KEY = "dsh-t3-sidebar.v1";
var SHELL_KEY = "dsh-t3-shell:v1";
var ORDER_KEY = "dsh-t3-sidebar-order:v1";
var ORDER_KEYS = ["normal", "working", "snoozed", "settled"];
function cloneState(state) {
  return {
    statuses: { ...state.statuses },
    shelves: { ...state.shelves },
    collapsedWorkspaces: { ...state.collapsedWorkspaces }
  };
}
function readState() {
  try {
    return normalizeState(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null"));
  } catch {
    return createDefaultState();
  }
}
function writeState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
  }
}
function readShelves() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SHELL_KEY) ?? "null");
    if (parsed !== null && typeof parsed === "object") {
      return {
        working: parsed.working !== false,
        snoozed: parsed.snoozed === true,
        settled: parsed.settled === true
      };
    }
  } catch {
  }
  return { working: true, snoozed: false, settled: false };
}
function writeShelves(shelves) {
  try {
    window.localStorage.setItem(SHELL_KEY, JSON.stringify(shelves));
  } catch {
  }
}
function emptyOrder() {
  return { normal: [], working: [], snoozed: [], settled: [] };
}
function normalizeOrder(raw) {
  const base = emptyOrder();
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) return base;
  for (const key of ORDER_KEYS) {
    if (Array.isArray(raw[key])) base[key] = raw[key].filter((id) => typeof id === "string");
  }
  return base;
}
function readOrder() {
  try {
    return normalizeOrder(JSON.parse(window.localStorage.getItem(ORDER_KEY) ?? "null"));
  } catch {
    return emptyOrder();
  }
}
function writeOrder(order) {
  try {
    window.localStorage.setItem(ORDER_KEY, JSON.stringify(order));
  } catch {
  }
}
function useStoredOrder() {
  const [order, setOrder] = (0, import_react.useState)(readOrder);
  const update = (0, import_react.useCallback)((mutator) => {
    setOrder((previous) => {
      const next = mutator(normalizeOrder(previous));
      writeOrder(next);
      return next;
    });
  }, []);
  (0, import_react.useEffect)(() => {
    const onStorage = (event) => {
      if (event.key !== ORDER_KEY) return;
      setOrder(readOrder());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return [order, update];
}
function applyOrder(rows, ids) {
  if (!Array.isArray(ids) || ids.length === 0) return rows;
  const rank = new Map(ids.map((id, index) => [id, index]));
  return rows.map((row, index) => ({ row, index })).sort((left, right) => {
    const leftRank = rank.has(left.row.id) ? rank.get(left.row.id) : Number.POSITIVE_INFINITY;
    const rightRank = rank.has(right.row.id) ? rank.get(right.row.id) : Number.POSITIVE_INFINITY;
    if (leftRank !== rightRank) return leftRank - rightRank;
    return left.index - right.index;
  }).map((entry) => entry.row);
}
function useStoredState() {
  const [state, setState] = (0, import_react.useState)(readState);
  const update = (0, import_react.useCallback)((mutator) => {
    setState((previous) => {
      const next = mutator(cloneState(previous));
      writeState(next);
      return next;
    });
  }, []);
  (0, import_react.useEffect)(() => {
    const onStorage = (event) => {
      if (event.key !== STORAGE_KEY) return;
      setState(readState());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return [state, update];
}
function interpolate(text, params) {
  if (params === void 0) return text;
  return String(text).replace(/\{(\w+)\}/g, (match, key) => {
    const value = params[key];
    return value === void 0 ? match : String(value);
  });
}
function useTranslate(t) {
  return (0, import_react.useCallback)((key, params) => {
    if (typeof t === "function") {
      try {
        const value = t(key, params);
        if (typeof value === "string" && value !== key) return value;
      } catch {
      }
    }
    const raw = en_default[key] ?? key;
    return typeof raw === "string" ? interpolate(raw, params) : key;
  }, [t]);
}
function errorText(error, tr) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  const trimmed = message.trim();
  if (trimmed === "") return tr("errorGeneric");
  if (trimmed.includes("session/fork-unavailable")) return tr("forkUnavailable");
  if (trimmed.includes("workspace/session-active")) return tr("archiveRunning");
  return trimmed.length > 180 ? trimmed.slice(0, 180) + "\u2026" : trimmed;
}
function shortPath(value) {
  if (typeof value !== "string" || value === "") return "";
  return value.replace(/^\/Users\/[^/]+/, "~").replace(/^[A-Za-z]:\\Users\\[^\\]+/, "~");
}
function formatWake(until, tr, language) {
  if (!Number.isFinite(until) || until <= 0) return tr("snoozed");
  try {
    return new Intl.DateTimeFormat(language, {
      weekday: "short",
      hour: "numeric",
      minute: "2-digit"
    }).format(new Date(until));
  } catch {
    return new Date(until).toLocaleString();
  }
}
function projectName(row, tr) {
  return row.workspaceTitle || workspaceBasename(row.session?.cwd) || tr("ungrouped");
}
function projectLetters(title) {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return title.replace(/[^a-z0-9\u4e00-\u9fff]/gi, "").slice(0, 2).toUpperCase() || "??";
}
function projectHue(title) {
  let hash = 0;
  for (let i = 0; i < title.length; i += 1) hash = (hash * 31 + title.charCodeAt(i)) % 360;
  return hash;
}
function titleOf(row, tr) {
  if (row.session?.blank === true) return tr("newSession");
  return row.title || tr("untitledSession");
}
function Icon({ name, size = 14, className }) {
  const base = {
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    "aria-hidden": true,
    focusable: "false"
  };
  switch (name) {
    case "search":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "7", cy: "7", r: "4.2" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M10.2 10.2 13.5 13.5" })
      ] });
    case "plus":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { ...base, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 3v10M3 8h10" }) });
    case "sliders":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M3 4h10M3 8h10M3 12h10" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "6", cy: "4", r: "1.2", fill: "currentColor", stroke: "none" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "10", cy: "8", r: "1.2", fill: "currentColor", stroke: "none" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "5", cy: "12", r: "1.2", fill: "currentColor", stroke: "none" })
      ] });
    case "pen":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m3 13 .5-3 7-7 2.5 2.5-7 7z" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m9.5 4 2.5 2.5" })
      ] });
    case "panel":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "2", y: "2.5", width: "12", height: "11", rx: "1.5" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M6.2 2.5v11" })
      ] });
    case "chevron":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { ...base, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m6 3.5 4.5 4.5L6 12.5" }) });
    case "pin":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M5 2.5h6l-1 3.6 2 2v.9H4v-.9l2-2z" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 9v4.5" })
      ] });
    case "pinOff":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M5 2.5h6l-1 3.6 2 2v.9H4v-.9l2-2z" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 9v4.5M2.5 2.5l11 11" })
      ] });
    case "clock":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "8", cy: "8", r: "5.3" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 4.8V8l2.2 1.3" })
      ] });
    case "alarmOff":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4.5 4.5A5 5 0 0 0 8 13a5 5 0 0 0 3.5-1.5M2.5 2.5l11 11" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 5v3" })
      ] });
    case "check":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { ...base, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m4 8.2 2.6 2.6L12 5.2" }) });
    case "undo":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M5 4 2.5 6.5 5 9" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M2.8 6.5H9a3.7 3.7 0 0 1 0 7.4H7" })
      ] });
    case "more":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "3.5", cy: "8", r: "1.15", fill: "currentColor", stroke: "none" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "8", cy: "8", r: "1.15", fill: "currentColor", stroke: "none" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "12.5", cy: "8", r: "1.15", fill: "currentColor", stroke: "none" })
      ] });
    case "branch":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "4", cy: "3", r: "1.4" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "4", cy: "13", r: "1.4" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "12", cy: "6", r: "1.4" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 4.4v7.2M5.4 6h4.2a1 1 0 0 1 1 1v.6" })
      ] });
    case "dot":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { ...base, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "8", cy: "8", r: "3", fill: "currentColor", stroke: "none" }) });
    case "folder":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { ...base, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M2 4.5h4l1.2 1.6H14v6.4H2z" }) });
    case "settings":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "8", cy: "8", r: "2.1" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 2.2v1.4M8 12.4v1.4M2.2 8h1.4M12.4 8h1.4M3.9 3.9l1 1M11.1 11.1l1 1M12.1 3.9l-1 1M4.9 11.1l-1 1" })
      ] });
    case "puzzle":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { ...base, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M6 2.8h1.5a1.2 1.2 0 0 1 0 2.4H9v2.3h2.2a1.2 1.2 0 0 1 0 2.4H9V13H5.8V10a1.2 1.2 0 0 0 0-2.4V2.8z" }) });
    case "calendar":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "2.5", y: "3.5", width: "11", height: "10", rx: "1.2" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M2.5 6.3h11M5.2 2.3v2.4M10.8 2.3v2.4" })
      ] });
    case "x":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { ...base, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m4.5 4.5 7 7M11.5 4.5l-7 7" }) });
    case "copy":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "5", y: "5", width: "7", height: "7", rx: "1.2" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 11H3.5A1.5 1.5 0 0 1 2 9.5v-6A1.5 1.5 0 0 1 3.5 2h6A1.5 1.5 0 0 1 11 3.5V4" })
      ] });
    case "fork":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "4", cy: "3", r: "1.4" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "12", cy: "3", r: "1.4" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "8", cy: "13", r: "1.4" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4 4.4v1.2a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V4.4M8 7.6v4" })
      ] });
    case "pencil":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { ...base, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "m3 13 .5-3 7-7 2.5 2.5-7 7z" }) });
    case "archive":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "2", y: "3", width: "12", height: "3", rx: "0.6" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M3.5 6v6.4h9V6M6.5 8.5h3" })
      ] });
    case "unarchive":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", { x: "2", y: "3", width: "12", height: "3", rx: "0.6" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M3.5 6v6.4h9V6M8 12V8.2M6.4 9.8 8 8.2l1.6 1.6" })
      ] });
    case "shield":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 2.2 13 4v3.5c0 3-2 5.1-5 6.3-3-1.2-5-3.3-5-6.3V4z" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 6v2.2M8 10.2v.1" })
      ] });
    case "alert":
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 2.5 14 13H2z" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 6v3.2M8 11.4v.1" })
      ] });
    default:
      return null;
  }
}
function FishMark({ size = 22 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { className: "t3s-fish", width: size, height: size * (17.04 / 23.16), viewBox: "0 0 23.16 17.04", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M22.9168 1.43018C22.6713 1.31018 22.5658 1.53918 22.4223 1.65519C22.3733 1.69269 22.3318 1.74169 22.2903 1.78669C21.9317 2.1697 21.5127 2.42121 20.9657 2.39121C20.1657 2.34621 19.4827 2.59771 18.8787 3.20973C18.7502 2.45521 18.3236 2.0047 17.6746 1.71569C17.3351 1.56568 16.9916 1.41518 16.7536 1.08867C16.5876 0.856163 16.5421 0.597155 16.4591 0.341647C16.4061 0.187643 16.3536 0.0301382 16.1761 0.00363739C15.9836 -0.0263635 15.9081 0.135141 15.8326 0.270145C15.5306 0.822162 15.4136 1.43018 15.4251 2.0462C15.4516 3.43174 16.0366 4.53527 17.1991 5.3203C17.3311 5.4103 17.3651 5.5003 17.3236 5.63181C17.2441 5.90231 17.1501 6.16482 17.0671 6.43533C17.0141 6.60784 16.9351 6.64584 16.7501 6.57033C16.1121 6.30383 15.5611 5.90931 15.074 5.4328C14.2475 4.63328 13.5 3.75075 12.568 3.05973C12.349 2.89822 12.13 2.74822 11.9034 2.60522C10.9524 1.68169 12.028 0.923165 12.277 0.833162C12.5375 0.739159 12.3675 0.41615 11.5259 0.42015C10.6844 0.42365 9.91439 0.705658 8.93286 1.08117C8.78935 1.13767 8.63835 1.17867 8.48384 1.21267C7.59332 1.04367 6.66829 1.00617 5.70226 1.11517C3.88321 1.31768 2.43016 2.1777 1.36213 3.64575C0.0790928 5.4103 -0.222916 7.41536 0.146595 9.50642C0.535106 11.7105 1.66014 13.535 3.38869 14.9616C5.18125 16.4406 7.24581 17.1657 9.60138 17.0266C11.0319 16.9441 12.6245 16.7526 14.421 15.2321C14.874 15.4576 15.3496 15.5476 16.1381 15.6151C16.7456 15.6716 17.3306 15.5851 17.7836 15.4911C18.4931 15.3411 18.4441 14.6841 18.1876 14.5636C16.1081 13.595 16.5646 13.9891 16.1496 13.67C17.2061 12.42 18.8202 10.1979 19.3182 7.17235C19.3672 6.83834 19.4297 6.36783 19.4222 6.09732C19.4182 5.93231 19.4562 5.86831 19.6447 5.84931C20.1657 5.78931 20.6712 5.64681 21.1357 5.3913C22.4833 4.65528 23.0268 3.44624 23.1548 1.9972C23.1738 1.77569 23.1508 1.54668 22.9168 1.43018ZM11.1749 14.4736C9.15936 12.889 8.18184 12.3675 7.77832 12.39C7.40081 12.4125 7.46881 12.8445 7.55182 13.126C7.63882 13.404 7.75182 13.5955 7.91033 13.8396C8.01983 14.0011 8.09533 14.2411 7.80083 14.4216C7.15181 14.8231 6.02327 14.2866 5.97027 14.2601C4.65673 13.4865 3.5587 12.4655 2.78467 11.069C2.03715 9.72493 1.60314 8.28289 1.53164 6.74384C1.51264 6.37233 1.62214 6.24082 1.99215 6.17332C2.47916 6.08332 2.98118 6.06432 3.46769 6.13582C5.52476 6.43633 7.27581 7.35586 8.74385 8.8129C9.58188 9.64243 10.2159 10.634 10.8689 11.6025C11.5634 12.631 12.3105 13.611 13.262 14.4146C13.598 14.6961 13.866 14.9101 14.1225 15.0681C13.349 15.1546 12.058 15.1731 11.1749 14.4746L11.1749 14.4736ZM12.141 8.25988C12.141 8.09488 12.273 7.96338 12.439 7.96338C12.4765 7.96338 12.5105 7.97088 12.541 7.98188C12.5825 7.99688 12.6205 8.01938 12.6505 8.05338C12.7035 8.10588 12.7335 8.18088 12.7335 8.25988C12.7335 8.42489 12.6015 8.55639 12.4355 8.55639C12.2695 8.55639 12.141 8.42489 12.141 8.25988ZM15.1415 9.79893C14.949 9.87793 14.7565 9.94544 14.5715 9.95294C14.2845 9.96794 13.9715 9.85143 13.8015 9.70893C13.5375 9.48742 13.3485 9.36342 13.2695 8.97691C13.2355 8.8119 13.2545 8.55639 13.2845 8.40989C13.3525 8.09438 13.277 7.89187 13.0545 7.70787C12.8735 7.55786 12.643 7.51636 12.39 7.51636C12.2955 7.51636 12.209 7.47486 12.1445 7.44136C12.039 7.38886 11.9519 7.25735 12.035 7.09585C12.0615 7.04335 12.19 6.91584 12.22 6.89334C12.5635 6.69784 12.9595 6.76184 13.326 6.90834C13.6655 7.04735 13.9225 7.30236 14.292 7.66287C14.6695 8.09838 14.7375 8.21838 14.9525 8.54539C15.1225 8.8009 15.277 9.06341 15.3831 9.36392C15.4471 9.55142 15.3641 9.70493 15.1415 9.79893Z", fill: "currentColor" }) });
}
function DshBrand() {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FishMark, {}),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-brand-name", children: "deepseek" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-brand-badge", children: "HARNESS" })
  ] });
}
function DshNativeIcon({ name, size = 16 }) {
  const base = {
    width: size,
    height: size,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.3,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: "false"
  };
  if (name === "plugin") {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, viewBox: "0 0 16 16", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M7.84457 5.06199C11.6605 4.93876 14.7962 6.14848 14.8484 7.76397C14.8875 8.97461 13.1838 10.0696 10.7215 10.5942" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M5.12742 8.07731C5.00419 4.26138 6.21391 1.12568 7.8294 1.07351C9.04004 1.03441 10.135 2.73808 10.6596 5.20037" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8.02457 10.6802C4.20865 10.8034 1.07294 9.5937 1.02077 7.97821C0.981678 6.76758 2.68535 5.67262 5.14763 5.14798" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M10.7476 7.89535C10.8708 11.7113 9.66109 14.847 8.0456 14.8991C6.83496 14.9382 5.74 13.2346 5.21536 10.7723" })
    ] });
  }
  if (name === "alarm") {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, viewBox: "0 0 17 17", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M4.09372 11.9895L3.11865 14.0387" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M12.1392 11.9895L13.1143 14.0387" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8.11646 4.78442V8.03442L10.6165 9.53442" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8.11646 13.4094C11.154 13.4094 13.6165 10.947 13.6165 7.90942C13.6165 4.87186 11.154 2.40942 8.11646 2.40942C5.07889 2.40942 2.61646 4.87186 2.61646 7.90942C2.61646 10.947 5.07889 13.4094 8.11646 13.4094Z" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M1.75952 4.74323C2.30657 3.65639 3.12646 2.73047 4.12926 2.05542" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M14.3345 4.74323C13.7874 3.65639 12.9675 2.73047 11.9647 2.05542" })
    ] });
  }
  if (name === "user") {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, viewBox: "0 0 16 16", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "8", cy: "5.2", r: "2.6" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M3.2 13.2c.5-2.5 2.3-3.8 4.8-3.8s4.3 1.3 4.8 3.8" })
    ] });
  }
  if (name === "settings") {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, viewBox: "0 0 16 16", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 9.75012C8.9665 9.75012 9.75 8.96662 9.75 8.00012C9.75 7.03362 8.9665 6.25012 8 6.25012C7.0335 6.25012 6.25 7.03362 6.25 8.00012C6.25 8.96662 7.0335 9.75012 8 9.75012Z" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M13.0107 7.79377C12.9505 7.89401 12.9205 7.94413 12.9205 7.99951C12.9205 8.0549 12.9505 8.10502 13.0106 8.20528L13.9849 9.83006C14.045 9.93029 14.0751 9.9804 14.0751 10.0358C14.0751 10.0911 14.045 10.1413 13.9849 10.2415L13.0037 11.8777C12.9468 11.9726 12.9184 12.0201 12.8725 12.0461C12.8267 12.072 12.7713 12.072 12.6607 12.072H10.6704C10.5598 12.072 10.5045 12.072 10.4586 12.098C10.4128 12.1239 10.3843 12.1714 10.3274 12.2662L9.33825 13.9142C9.28133 14.009 9.25287 14.0564 9.20703 14.0823C9.16118 14.1083 9.10588 14.1083 8.99529 14.1083H7.00486C6.89426 14.1083 6.83896 14.1083 6.79312 14.0823C6.74727 14.0564 6.71881 14.009 6.6619 13.9142L5.67273 12.2662C5.61581 12.1714 5.58735 12.1239 5.54151 12.098C5.49566 12.072 5.44036 12.072 5.32977 12.072H3.33945C3.2288 12.072 3.17347 12.072 3.12761 12.0461C3.08176 12.0201 3.0533 11.9726 2.9964 11.8777L2.0152 10.2415C1.9551 10.1413 1.92505 10.0911 1.92505 10.0358C1.92505 9.9804 1.9551 9.93029 2.0152 9.83006L2.98951 8.20528C3.04963 8.10502 3.07969 8.0549 3.07969 7.99951C3.07968 7.94413 3.04961 7.89401 2.98946 7.79377L2.01529 6.17011C1.95514 6.06987 1.92507 6.01975 1.92507 5.96437C1.92506 5.90899 1.95512 5.85886 2.01524 5.7586L2.9964 4.1224C3.0533 4.0275 3.08176 3.98005 3.12761 3.95408C3.17347 3.92811 3.2288 3.92811 3.33945 3.92811H5.32977C5.44036 3.92811 5.49566 3.92811 5.54151 3.90216C5.58735 3.87621 5.61581 3.82879 5.67273 3.73397L6.6619 2.08599C6.71881 1.99116 6.74727 1.94375 6.79312 1.9178C6.83896 1.89185 6.89426 1.89185 7.00486 1.89185H8.99529C9.10588 1.89185 9.16118 1.89185 9.20703 1.9178C9.25287 1.94375 9.28133 1.99116 9.33825 2.08599L10.3274 3.73397C10.3843 3.82879 10.4128 3.87621 10.4586 3.90216C10.5045 3.92811 10.5598 3.92811 10.6704 3.92811H12.6607C12.7713 3.92811 12.8267 3.92811 12.8725 3.95408C12.9184 3.98005 12.9468 4.0275 13.0037 4.1224L13.9849 5.7586C14.045 5.85886 14.0751 5.90899 14.0751 5.96437C14.0751 6.01975 14.045 6.06987 13.9849 6.17011L13.0107 7.79377Z" })
    ] });
  }
  if (name === "projectAdd") {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { ...base, viewBox: "0 0 16 16", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { fill: "currentColor", d: "M5.54492 2.06738C5.91034 2.06754 6.26318 2.20149 6.53711 2.44336L7.94043 3.68164V4.7998C7.71462 4.74105 7.50367 4.63139 7.32617 4.47461L5.87598 3.19238C5.78477 3.11185 5.66658 3.06754 5.54492 3.06738H2.94922C2.67322 3.06738 2.44946 3.29145 2.44922 3.56738V12.4326C2.44927 12.7087 2.67311 12.9326 2.94922 12.9326H12.9326C13.2086 12.9325 13.4326 12.7086 13.4326 12.4326V8.53613H14.4326V12.4326C14.4326 13.2609 13.7609 13.9325 12.9326 13.9326H2.94922C2.12083 13.9326 1.44927 13.261 1.44922 12.4326V3.56738C1.44946 2.73916 2.12094 2.06738 2.94922 2.06738H5.54492Z" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M9.75977 4.50208H14.5509" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M12.1492 6.89758L12.1492 2.10642" })
    ] });
  }
  return null;
}
function ProjectBadge({ title }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "span",
    {
      className: "t3s-badge",
      style: { background: "hsl(" + projectHue(title) + " 42% 32%)" },
      "aria-hidden": "true",
      children: projectLetters(title)
    }
  );
}
function Highlighted({ text, query }) {
  const parts = highlightParts(text, query);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: parts.map((part, index) => part.match ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("mark", { className: "t3s-mark", children: part.text }, index) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: part.text }, index)) });
}
function StatusPill({ row, tr, now, language }) {
  if (row.category === "working") {
    if (row.pending?.kind === "approval") {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "t3s-status", "data-tone": "approval", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "shield", className: "t3s-status-icon", size: 12 }),
        tr("pendingApproval")
      ] });
    }
    if (row.pending?.kind === "plan-review") {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "t3s-status", "data-tone": "input", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "alert", className: "t3s-status-icon", size: 12 }),
        tr("pendingPlan")
      ] });
    }
    if (row.pending?.kind === "question") {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "t3s-status", "data-tone": "input", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "alert", className: "t3s-status-icon", size: 12 }),
        tr("pendingQuestion")
      ] });
    }
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "t3s-status", "data-tone": "working", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-dot" }),
      tr("working")
    ] });
  }
  if (row.unread) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "t3s-status", "data-tone": "done", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "check", className: "t3s-status-icon", size: 12 }),
      tr("done")
    ] });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-status", children: relativeTime(row.updatedAt, now, tr, language) });
}
function useGitInfo(row, inspectGit2) {
  const [git, setGit] = (0, import_react.useState)(null);
  const sessionId = row?.id;
  const cwd = row?.session?.cwd;
  (0, import_react.useEffect)(() => {
    let active = true;
    if (typeof inspectGit2 !== "function" || typeof cwd !== "string" || cwd === "") {
      setGit(null);
      return () => {
        active = false;
      };
    }
    Promise.resolve(inspectGit2(sessionId, cwd)).then((value) => {
      if (active) setGit(value);
    }).catch(() => {
      if (active) setGit(null);
    });
    return () => {
      active = false;
    };
  }, [inspectGit2, sessionId, cwd]);
  return git;
}
function DragGhost({ row, kind, width, inspectGit: inspectGit2, tr, now, language }) {
  const title = titleOf(row, tr);
  const project = projectName(row, tr);
  const git = useGitInfo(row, inspectGit2);
  const meta = row.archived ? tr("archived") : git?.isGit ? git.branch || tr("gitRepository") : shortPath(row.session?.cwd) || tr("local");
  if (kind === "snoozed" || kind === "settled") {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-drag-ghost", style: { width }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-slim t3s-drag-card", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectBadge, { title: project }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-slim-title", children: title }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-slim-time", children: row.category === "snoozed" ? formatWake(row.snoozedUntil, tr, language) : relativeTime(row.updatedAt, now, tr, language) })
    ] }) });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-drag-ghost", style: { width }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-thread t3s-drag-card", "data-active": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-thread-top", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectBadge, { title: project }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-project", children: project }),
      row.pinned ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-pin", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "pin", size: 12 }) }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { row, tr, now, language })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-title", children: title }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-meta", title: git?.isGit ? [git.branch, git.worktree ? tr("worktree") : null, git.root].filter(Boolean).join(" \xB7 ") : meta, children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: git?.isGit ? "branch" : "folder", size: 12 }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: meta }),
      git?.worktree ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-meta-tag", children: tr("worktree") }) : null
    ] })
  ] }) });
}
function SnoozeMenuItems({ row, onSnooze, tr, now }) {
  const presets = [
    { key: "snoozeHour", until: now + 60 * 60 * 1e3 },
    { key: "snoozeFourHours", until: now + 4 * 60 * 60 * 1e3 },
    { key: "snoozeTomorrow", until: (() => {
      const d = new Date(now + 864e5);
      d.setHours(9, 0, 0, 0);
      return d.getTime();
    })() },
    { key: "snoozeWeek", until: now + 7 * 864e5 }
  ];
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-menu-title", children: tr("snooze") }),
    presets.map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        className: "t3s-menu-item",
        onClick: () => onSnooze(row.id, preset.until),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "clock", size: 13 }),
          tr(preset.key)
        ]
      },
      preset.key
    )),
    row.manual === "snoozed" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-menu-item", onClick: () => onSnooze(row.id, null), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "alarmOff", size: 13 }),
      tr("wakeNow")
    ] }) : null
  ] });
}
function ThreadMenu({ row, onStatus, onSnooze, onPin, onSettle, onArchive, onRename, onFork, onCopy, canPin, canArchive, canRename, tr, now, language }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-menu", "data-t3s-menu": "true", onClick: (event) => event.stopPropagation(), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-menu-title", children: tr("status") }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-menu-item", onClick: () => onStatus(row.id, "normal"), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "dot", size: 13 }),
      tr("normal")
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-menu-item", disabled: row.category !== "working", onClick: () => onStatus(row.id, "normal"), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "dot", size: 13 }),
      tr("workingAuto")
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-menu-item", onClick: () => onStatus(row.id, "settled"), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "check", size: 13 }),
      tr("settled")
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-menu-sep" }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SnoozeMenuItems, { row, onSnooze, tr, now }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-menu-sep" }),
    canPin ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-menu-item", onClick: () => onPin(row), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: row.pinned ? "pinOff" : "pin", size: 13 }),
      tr(row.pinned ? "unpin" : "pin")
    ] }) : null,
    canRename ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-menu-item", onClick: () => onRename(row), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "pencil", size: 13 }),
      tr("rename")
    ] }) : null,
    !row.session.blank ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-menu-item", onClick: () => onFork(row), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "fork", size: 13 }),
      tr("fork")
    ] }) : null,
    !row.session.blank ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-menu-item", onClick: () => onCopy(row), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "copy", size: 13 }),
      tr("copyId")
    ] }) : null,
    canArchive ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-menu-sep" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-menu-item", "data-danger": row.archived ? void 0 : "true", onClick: () => onArchive(row), children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: row.archived ? "unarchive" : "archive", size: 13 }),
        tr(row.archived ? "unarchive" : "archive")
      ] })
    ] }) : null
  ] });
}
function ThreadRow({ row, kind, current, menuOpen, snoozeOpen, renaming, renameDraft, dragging, dropBefore, onOpen, onMenu, onSnoozeMenu, onContextMenu, onStatus, onSnooze, onPin, onSettle, onArchive, onRename, onRenameDraft, onRenameSubmit, onRenameCancel, onFork, onCopy, onPointerDown, useSessionAccess, inspectGit: inspectGit2, tr, now, language }) {
  const canPin = useSessionAccess(row.id, row.pinned ? "workspace/unpinSession" : "workspace/pinSession");
  const canArchive = useSessionAccess(row.id, row.archived ? "workspace/unarchiveSession" : "workspace/archiveSession");
  const canRename = useSessionAccess(row.id, "session/rename");
  const title = titleOf(row, tr);
  const project = projectName(row, tr);
  const wake = row.category === "snoozed" ? formatWake(row.snoozedUntil, tr, language) : null;
  const git = useGitInfo(row, inspectGit2);
  const meta = row.archived ? tr("archived") : git?.isGit ? git.branch || tr("gitRepository") : shortPath(row.session?.cwd) || tr("local");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "div",
    {
      className: "t3s-thread",
      "data-active": current,
      "data-menu": menuOpen || snoozeOpen,
      "data-recede": row.category === "settled" || row.unread,
      "data-session-id": row.id,
      "data-drag-kind": kind,
      "data-dragging": dragging,
      "data-drop": dropBefore === true ? "before" : dropBefore === false ? "after" : void 0,
      onClick: () => onOpen(row),
      onContextMenu: (event) => {
        event.preventDefault();
        if (!row.session.blank) onContextMenu(row);
      },
      onMouseDown: (event) => onPointerDown(row, kind, event),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-thread-top", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectBadge, { title: project }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-project", children: project }),
          row.pinned ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-pin", title: tr("pinned"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "pin", size: 12 }) }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { row, tr, now, language }),
          !row.session.blank ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-actions", onClick: (event) => event.stopPropagation(), children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-actionbtn", "aria-label": tr("snooze"), title: tr("snooze"), onClick: () => onSnoozeMenu(row), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "clock", size: 14 }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-actionbtn", "aria-label": tr("settle"), title: tr("settle"), onClick: () => onSettle(row), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "check", size: 14 }) }),
            canPin ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-actionbtn", "aria-label": tr(row.pinned ? "unpin" : "pin"), title: tr(row.pinned ? "unpin" : "pin"), onClick: () => onPin(row), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: row.pinned ? "pinOff" : "pin", size: 14 }) }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-actionbtn", "aria-label": tr("rowMenu"), title: tr("rowMenu"), onClick: () => onMenu(row), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "more", size: 14 }) })
          ] }) : null
        ] }),
        renaming ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-rename", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "input",
            {
              className: "t3s-rename-input",
              value: renameDraft,
              autoFocus: true,
              "aria-label": tr("renamePlaceholder"),
              onFocus: (event) => event.currentTarget.select(),
              onChange: (event) => onRenameDraft(event.target.value),
              onClick: (event) => event.stopPropagation(),
              onKeyDown: (event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  onRenameSubmit();
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  onRenameCancel();
                }
              }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-actionbtn", "aria-label": tr("save"), onClick: (event) => {
            event.stopPropagation();
            onRenameSubmit();
          }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "check", size: 13 }) }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-actionbtn", "aria-label": tr("cancel"), onClick: (event) => {
            event.stopPropagation();
            onRenameCancel();
          }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "x", size: 13 }) })
        ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-title", children: title }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-meta", title: git?.isGit ? [git.branch, git.worktree ? tr("worktree") : null, git.root].filter(Boolean).join(" \xB7 ") : meta, children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: git?.isGit ? "branch" : "folder", size: 12 }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: meta }),
          git?.worktree ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-meta-tag", children: tr("worktree") }) : null,
          wake ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\xB7" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: wake })
          ] }) : null,
          row.childRunning > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\xB7" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("runningChild", { n: row.childRunning }) })
          ] }) : null
        ] }),
        menuOpen && !row.session.blank ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThreadMenu, { row, onStatus, onSnooze, onPin, onSettle, onArchive, onRename, onFork, onCopy, canPin, canArchive, canRename, tr, now, language }) : null,
        snoozeOpen && !row.session.blank ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-menu", "data-t3s-menu": "true", onClick: (event) => event.stopPropagation(), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SnoozeMenuItems, { row, onSnooze, tr, now }) }) : null
      ]
    }
  );
}
function SlimRow({ row, kind, current, menuOpen, dragging, dropBefore, onOpen, onMenu, onContextMenu, onStatus, onSnooze, onUnsettle, onUnarchive, onPin, onArchive, onRename, onFork, onCopy, onPointerDown, useSessionAccess, tr, now, language }) {
  const canPin = useSessionAccess(row.id, row.pinned ? "workspace/unpinSession" : "workspace/pinSession");
  const canArchive = useSessionAccess(row.id, row.archived ? "workspace/unarchiveSession" : "workspace/archiveSession");
  const canRename = useSessionAccess(row.id, "session/rename");
  const title = titleOf(row, tr);
  const time = row.category === "snoozed" ? formatWake(row.snoozedUntil, tr, language) : relativeTime(row.updatedAt, now, tr, language);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
    "div",
    {
      className: "t3s-slim",
      "data-active": current,
      "data-session-id": row.id,
      "data-drag-kind": kind,
      "data-dragging": dragging,
      "data-drop": dropBefore === true ? "before" : dropBefore === false ? "after" : void 0,
      onClick: () => onOpen(row),
      onContextMenu: (event) => {
        event.preventDefault();
        onContextMenu(row);
      },
      onMouseDown: (event) => onPointerDown(row, kind, event),
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectBadge, { title: projectName(row, tr) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-slim-title", children: title }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-slim-time", children: time }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "button",
          {
            type: "button",
            className: "t3s-slim-undo",
            "aria-label": tr(row.category === "snoozed" ? "wakeNow" : "unsettle"),
            title: tr(row.category === "snoozed" ? "wakeNow" : "unsettle"),
            onClick: (event) => {
              event.stopPropagation();
              if (row.category === "snoozed") onSnooze(row.id, null);
              else onUnsettle(row);
            },
            children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: row.category === "snoozed" ? "alarmOff" : "undo", size: 13 })
          }
        ),
        menuOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThreadMenu, { row, onStatus, onSnooze, onPin, onSettle: onUnsettle, onArchive, onRename, onFork, onCopy, canPin, canArchive, canRename, tr, now, language }) : null
      ]
    }
  );
}
function SearchResultRow({ row, current, query, onOpen, tr, now, language }) {
  const title = titleOf(row, tr);
  const meta = projectName(row, tr) + " \xB7 " + (row.archived ? tr("archived") : tr("local"));
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-search-result", "data-active": current, onClick: () => onOpen(row), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "t3s-search-result-top", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectBadge, { title: projectName(row, tr) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-search-result-title", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Highlighted, { text: title, query }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-slim-time", children: row.pendingKey ? tr(row.pendingKey) : relativeTime(row.updatedAt, now, tr, language) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "t3s-search-result-meta", children: [
      meta,
      row.snippet ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
        " \xB7 ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Highlighted, { text: row.snippet, query })
      ] }) : null
    ] })
  ] });
}
function Section({ kind, label, rows, expanded, onToggle, first, render, tr }) {
  if (rows.length === 0 && kind !== "settled") return null;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "t3s-section", "data-section": kind, "data-first": first, children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        className: "t3s-section-head",
        "aria-expanded": expanded,
        "aria-label": tr(expanded ? "collapseShelf" : "expandShelf", { name: label }),
        onClick: onToggle,
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "chevron", className: "t3s-chev", "data-open": expanded, size: 12 }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-section-title", children: label }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-section-count", children: rows.length })
        ]
      }
    ),
    expanded ? rows.map((row) => render(row)) : null
  ] });
}
function T3Shell({
  collapsed,
  width,
  drawer,
  useSessions,
  useSessionStatus,
  useWorkspaces,
  usePanelInfo,
  useSessionAccess,
  actions,
  t
}) {
  const list = useSessions((state) => state);
  const statuses = useSessionStatus((state) => state);
  const workspaceSnapshot = useWorkspaces((state) => state);
  const panelActive = usePanelInfo((info) => info.activePanelId !== null);
  const [stored, updateStored] = useStoredState();
  const [order, updateOrder] = useStoredOrder();
  const [dragState, setDragState] = (0, import_react.useState)(null);
  const [dropTarget, setDropTarget] = (0, import_react.useState)(null);
  const suppressClickRef = (0, import_react.useRef)(false);
  const pointerDragRef = (0, import_react.useRef)(null);
  const reorderRef = (0, import_react.useRef)(null);
  const listRef = (0, import_react.useRef)(null);
  const ghostRef = (0, import_react.useRef)(null);
  const pendingFlipRef = (0, import_react.useRef)(null);
  const flipDragIdRef = (0, import_react.useRef)(null);
  const [shelves, setShelves] = (0, import_react.useState)(readShelves);
  const [searchOpen, setSearchOpen] = (0, import_react.useState)(false);
  const [query, setQuery] = (0, import_react.useState)("");
  const [scope, setScope] = (0, import_react.useState)(null);
  const [scopeOpen, setScopeOpen] = (0, import_react.useState)(false);
  const [remote, setRemote] = (0, import_react.useState)({ query: "", items: [], status: "idle" });
  const [openMenuId, setOpenMenuId] = (0, import_react.useState)(null);
  const [snoozeOpenId, setSnoozeOpenId] = (0, import_react.useState)(null);
  const [renamingId, setRenamingId] = (0, import_react.useState)(null);
  const [renameDraft, setRenameDraft] = (0, import_react.useState)("");
  const [notice, setNotice] = (0, import_react.useState)(null);
  const [adding, setAdding] = (0, import_react.useState)(false);
  const [profile, setProfile] = (0, import_react.useState)(null);
  const [now, setNow] = (0, import_react.useState)(() => Date.now());
  const searchInputRef = (0, import_react.useRef)(null);
  const tr = useTranslate(t);
  (0, import_react.useEffect)(() => {
    let active = true;
    const applyProfile = (value) => {
      if (active) setProfile(value);
    };
    Promise.resolve(actions.getAccountProfile?.()).then(applyProfile).catch(() => {
    });
    const onChange = () => {
      Promise.resolve(actions.refreshAccountProfile?.()).then(applyProfile).catch(() => {
      });
    };
    window.addEventListener("dsh-t3-account-change", onChange);
    return () => {
      active = false;
      window.removeEventListener("dsh-t3-account-change", onChange);
    };
  }, [actions.getAccountProfile, actions.refreshAccountProfile]);
  const language = typeof document !== "undefined" && document.documentElement.lang || typeof navigator !== "undefined" && navigator.language || "en";
  const currentId = (0, import_react.useMemo)(() => {
    if (panelActive) return void 0;
    for (const session of Object.values(list.byId ?? {})) {
      if ((session?.retainedBy?.mainView ?? 0) > 0) return session.id;
    }
    return void 0;
  }, [list, panelActive]);
  const model = (0, import_react.useMemo)(() => buildModel({
    list,
    workspaces: workspaceSnapshot,
    statuses,
    state: stored,
    currentId,
    panelActive,
    now
  }), [list, workspaceSnapshot, statuses, stored, currentId, panelActive, now]);
  const scopedRows = (0, import_react.useMemo)(() => {
    if (scope === null) return model.rows;
    return model.rows.filter((row) => row.workspaceId === scope);
  }, [model.rows, scope]);
  const activeRows = (0, import_react.useMemo)(() => {
    const sorted = scopedRows.filter((row) => row.category === "normal").sort((left, right) => {
      const leftBlank = left.session?.blank === true && left.id === model.currentId;
      const rightBlank = right.session?.blank === true && right.id === model.currentId;
      if (leftBlank !== rightBlank) return leftBlank ? -1 : 1;
      if (left.pinned !== right.pinned) return left.pinned ? -1 : 1;
      return right.updatedAt - left.updatedAt;
    });
    const ordered = applyOrder(sorted, order.normal);
    const blankIndex = ordered.findIndex((row) => row.session?.blank === true && row.id === model.currentId);
    if (blankIndex > 0) {
      const blank = ordered[blankIndex];
      return [blank, ...ordered.slice(0, blankIndex), ...ordered.slice(blankIndex + 1)];
    }
    return ordered;
  }, [scopedRows, model.currentId, order.normal]);
  const workingRows = (0, import_react.useMemo)(() => applyOrder(scopedRows.filter((row) => row.category === "working"), order.working), [scopedRows, order.working]);
  const snoozedRows = (0, import_react.useMemo)(() => applyOrder(scopedRows.filter((row) => row.category === "snoozed"), order.snoozed), [scopedRows, order.snoozed]);
  const settledRows = (0, import_react.useMemo)(() => applyOrder(scopedRows.filter((row) => row.category === "settled"), order.settled), [scopedRows, order.settled]);
  (0, import_react.useLayoutEffect)(() => {
    const ghost = ghostRef.current;
    if (dragState !== null && ghost !== null) {
      ghost.style.left = dragState.left + "px";
      ghost.style.top = dragState.top + "px";
    }
  }, [dragState]);
  (0, import_react.useLayoutEffect)(() => {
    const previous = pendingFlipRef.current;
    if (previous === null) return;
    pendingFlipRef.current = null;
    const draggedId = flipDragIdRef.current;
    flipDragIdRef.current = null;
    for (const element of document.querySelectorAll(".t3s-list [data-session-id]")) {
      const id = element.getAttribute("data-session-id");
      if (id === null || id === draggedId) continue;
      const before = previous.get(id);
      if (before === void 0) continue;
      const after = element.getBoundingClientRect();
      const delta = before.top - after.top;
      if (Math.abs(delta) < 1) continue;
      if (typeof element.animate !== "function") continue;
      element.animate(
        [{ transform: "translateY(" + delta + "px)" }, { transform: "translateY(0)" }],
        { duration: 180, easing: "cubic-bezier(.2,.8,.2,1)" }
      );
    }
  }, [activeRows, workingRows, snoozedRows, settledRows]);
  const normalizedQuery = query.trim();
  const remoteItems = remote.query === normalizedQuery ? remote.items : [];
  const searchResults = (0, import_react.useMemo)(() => searchRows(scopedRows, normalizedQuery, remoteItems), [scopedRows, normalizedQuery, remoteItems]);
  const isSearching = normalizedQuery !== "";
  const showNotice = (0, import_react.useCallback)((tone, text) => setNotice({ tone, text }), []);
  (0, import_react.useEffect)(() => {
    if (notice === null) return void 0;
    const timer = window.setTimeout(() => setNotice(null), 5e3);
    return () => window.clearTimeout(timer);
  }, [notice]);
  (0, import_react.useEffect)(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 3e4);
    return () => window.clearInterval(timer);
  }, []);
  (0, import_react.useEffect)(() => {
    if (!searchOpen) return void 0;
    const frame = window.requestAnimationFrame(() => searchInputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [searchOpen]);
  (0, import_react.useEffect)(() => {
    const onKey = (event) => {
      if (event.key === "Escape") {
        if (openMenuId !== null) setOpenMenuId(null);
        else if (snoozeOpenId !== null) setSnoozeOpenId(null);
        else if (renamingId !== null) setRenamingId(null);
        else if (scopeOpen) setScopeOpen(false);
        else if (searchOpen) {
          if (query !== "") setQuery("");
          else setSearchOpen(false);
        }
        return;
      }
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openMenuId, snoozeOpenId, renamingId, scopeOpen, searchOpen, query]);
  (0, import_react.useEffect)(() => {
    if (openMenuId === null && snoozeOpenId === null && !scopeOpen) return void 0;
    const onPointerDown = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-t3s-menu]") !== null) return;
      if (target.closest("[data-t3s-action]") !== null) return;
      setOpenMenuId(null);
      setSnoozeOpenId(null);
      setScopeOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [openMenuId, snoozeOpenId, scopeOpen]);
  (0, import_react.useEffect)(() => {
    const ids = [];
    for (const [id, entry] of Object.entries(stored.statuses)) {
      if (entry.state === "snoozed" && Number.isFinite(entry.until) && entry.until <= now) ids.push(id);
      if (entry.state !== "settled") continue;
      const status = statuses.get(id);
      if (status?.running === true || status?.pendingInteraction !== void 0) ids.push(id);
    }
    if (ids.length === 0) return;
    updateStored((previous) => {
      for (const id of ids) delete previous.statuses[id];
      return previous;
    });
  }, [stored.statuses, statuses, now, updateStored]);
  (0, import_react.useEffect)(() => {
    const q = query.trim();
    if (q === "") {
      setRemote({ query: "", items: [], status: "idle" });
      return void 0;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setRemote({ query: q, items: [], status: "loading" });
      try {
        const value = await actions.searchSessions(q, controller.signal);
        if (controller.signal.aborted) return;
        setRemote({ query: q, items: Array.isArray(value?.items) ? value.items : [], status: "ready" });
      } catch {
        if (controller.signal.aborted) return;
        setRemote({ query: q, items: [], status: "error" });
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, actions]);
  const changeStatus = (0, import_react.useCallback)((id, next, until) => {
    updateStored((previous) => {
      if (next === "normal") delete previous.statuses[id];
      else previous.statuses[id] = {
        state: next,
        at: Date.now(),
        ...Number.isFinite(until) ? { until } : {}
      };
      return previous;
    });
    setOpenMenuId(null);
    setSnoozeOpenId(null);
  }, [updateStored]);
  const snooze = (0, import_react.useCallback)((id, until) => {
    if (until === null) changeStatus(id, "normal");
    else changeStatus(id, "snoozed", until);
  }, [changeStatus]);
  const settle = (0, import_react.useCallback)((row) => {
    if (row.category === "settled") changeStatus(row.id, "normal");
    else changeStatus(row.id, "settled");
  }, [changeStatus]);
  const runAction = (0, import_react.useCallback)(async (operation, successText) => {
    try {
      await operation();
      if (successText !== void 0) showNotice("success", successText);
    } catch (error) {
      showNotice("error", errorText(error, tr));
    }
  }, [showNotice, tr]);
  const openRow = (0, import_react.useCallback)((row) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (row.archived) {
      showNotice("info", tr("archivedHint"));
      setOpenMenuId(row.id);
      return;
    }
    setOpenMenuId(null);
    setSnoozeOpenId(null);
    actions.open(row.id);
  }, [actions, showNotice, tr]);
  const reorderRows = (0, import_react.useCallback)((kind, draggedId, targetId, before) => {
    if (!ORDER_KEYS.includes(kind) || draggedId === targetId) return;
    const categoryRows = kind === "normal" ? model.rows.filter((row) => row.category === "normal") : model[kind];
    const currentIds = categoryRows.map((row) => row.id);
    const currentSet = new Set(currentIds);
    updateOrder((previous) => {
      const base = previous[kind].filter((id) => currentSet.has(id));
      for (const id of currentIds) {
        if (!base.includes(id)) base.push(id);
      }
      const from = base.indexOf(draggedId);
      if (from < 0) return previous;
      base.splice(from, 1);
      const target = base.indexOf(targetId);
      if (target < 0) return previous;
      base.splice(target + (before ? 0 : 1), 0, draggedId);
      return { ...previous, [kind]: base };
    });
  }, [model, updateOrder]);
  reorderRef.current = reorderRows;
  const beginPointerDrag = (0, import_react.useCallback)((row, kind, event) => {
    if (event.button !== 0) return;
    const target = event.target;
    if (target instanceof Element && target.closest("button,input,a,textarea") !== null) return;
    if (row.session?.blank === true) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerDragRef.current = {
      id: row.id,
      kind,
      row,
      startX: event.clientX,
      startY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      active: false
    };
  }, []);
  (0, import_react.useEffect)(() => {
    const clearDrag = () => {
      pointerDragRef.current = null;
      setDragState(null);
      setDropTarget(null);
      document.body.style.userSelect = "";
      document.body.classList.remove("t3s-is-dragging");
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    };
    const onPointerMove = (event) => {
      const pending = pointerDragRef.current;
      if (pending === null) return;
      if (!pending.active) {
        if (Math.hypot(event.clientX - pending.startX, event.clientY - pending.startY) < 5) return;
        pending.active = true;
        suppressClickRef.current = true;
        setDragState({
          id: pending.id,
          kind: pending.kind,
          row: pending.row,
          width: pending.width,
          left: event.clientX - pending.offsetX,
          top: event.clientY - pending.offsetY
        });
        document.body.style.userSelect = "none";
        document.body.classList.add("t3s-is-dragging");
      }
      event.preventDefault();
      if (ghostRef.current !== null) {
        ghostRef.current.style.left = event.clientX - pending.offsetX + "px";
        ghostRef.current.style.top = event.clientY - pending.offsetY + "px";
      }
      const list2 = listRef.current;
      if (list2 !== null) {
        const bounds = list2.getBoundingClientRect();
        if (event.clientY < bounds.top + 48) list2.scrollTop -= 10;
        else if (event.clientY > bounds.bottom - 48) list2.scrollTop += 10;
      }
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-session-id]");
      if (!(target instanceof Element)) {
        setDropTarget(null);
        return;
      }
      const targetId = target.getAttribute("data-session-id");
      const targetKind = target.getAttribute("data-drag-kind");
      if (targetId === null || targetId === pending.id || targetKind !== pending.kind) {
        setDropTarget(null);
        return;
      }
      const rect = target.getBoundingClientRect();
      const before = event.clientY < rect.top + rect.height / 2;
      setDropTarget((previous) => previous !== null && previous.id === targetId && previous.kind === targetKind && previous.before === before ? previous : { id: targetId, kind: targetKind, before });
    };
    const onPointerUp = (event) => {
      const pending = pointerDragRef.current;
      if (pending === null) return;
      if (pending.active) {
        event.preventDefault();
        const target = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-session-id]");
        if (target instanceof Element) {
          const targetId = target.getAttribute("data-session-id");
          const targetKind = target.getAttribute("data-drag-kind");
          if (targetId !== null && targetId !== pending.id && targetKind === pending.kind) {
            const rect = target.getBoundingClientRect();
            const snapshot = /* @__PURE__ */ new Map();
            for (const rowElement of document.querySelectorAll(".t3s-list [data-session-id]")) {
              const id = rowElement.getAttribute("data-session-id");
              if (id !== null) snapshot.set(id, rowElement.getBoundingClientRect());
            }
            pendingFlipRef.current = snapshot;
            flipDragIdRef.current = pending.id;
            reorderRef.current?.(pending.kind, pending.id, targetId, event.clientY < rect.top + rect.height / 2);
          }
        }
      }
      clearDrag();
    };
    const onPointerCancel = () => {
      if (pointerDragRef.current !== null) clearDrag();
    };
    window.addEventListener("mousemove", onPointerMove, { passive: false });
    window.addEventListener("mouseup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    return () => {
      window.removeEventListener("mousemove", onPointerMove);
      window.removeEventListener("mouseup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
    };
  }, []);
  const pinRow = (0, import_react.useCallback)((row) => {
    setOpenMenuId(null);
    void runAction(
      () => row.pinned ? actions.unpin(row.id) : actions.pin(row.id),
      tr(row.pinned ? "noticeUnpinned" : "noticePinned")
    );
  }, [actions, runAction, tr]);
  const archiveRow = (0, import_react.useCallback)(async (row) => {
    setOpenMenuId(null);
    try {
      if (row.archived) await actions.unarchive(row.id);
      else await actions.archive(row.id);
      showNotice("success", tr(row.archived ? "noticeUnarchived" : "noticeArchived"));
    } catch (error) {
      showNotice("error", errorText(error, tr));
    }
  }, [actions, showNotice, tr]);
  const forkRow = (0, import_react.useCallback)((row) => {
    setOpenMenuId(null);
    void runAction(() => actions.fork(row.id), tr("noticeForked"));
  }, [actions, runAction, tr]);
  const copyRow = (0, import_react.useCallback)((row) => {
    setOpenMenuId(null);
    void runAction(() => actions.copy(row.id), tr("noticeCopied"));
  }, [actions, runAction, tr]);
  const startRename = (0, import_react.useCallback)((row) => {
    setOpenMenuId(null);
    setRenamingId(row.id);
    setRenameDraft(row.session?.displayTitle || row.title || "");
  }, []);
  const submitRename = (0, import_react.useCallback)(async () => {
    if (renamingId === null) return;
    const title = renameDraft.trim();
    if (title === "") {
      showNotice("error", tr("errorRenameEmpty"));
      return;
    }
    try {
      await actions.renameSession(renamingId, title);
      setRenamingId(null);
      setRenameDraft("");
      showNotice("success", tr("noticeRenamed"));
    } catch (error) {
      showNotice("error", errorText(error, tr));
    }
  }, [actions, renamingId, renameDraft, showNotice, tr]);
  const addWorkspace = (0, import_react.useCallback)(async () => {
    if (adding) return;
    setAdding(true);
    setScopeOpen(false);
    try {
      const workspace = await actions.addWorkspace();
      if (workspace !== void 0) showNotice("success", tr("noticeWorkspaceAdded"));
    } catch (error) {
      showNotice("error", tr("noticeWorkspaceAddFailed") + ": " + errorText(error, tr));
    } finally {
      setAdding(false);
    }
  }, [actions, adding, showNotice, tr]);
  const toggleShelf = (0, import_react.useCallback)((key) => {
    setShelves((previous) => {
      const next = { ...previous, [key]: !previous[key] };
      writeShelves(next);
      return next;
    });
  }, []);
  const menuFor = (row) => {
    setSnoozeOpenId(null);
    setOpenMenuId((previous) => previous === row.id ? null : row.id);
  };
  const snoozeFor = (row) => {
    setOpenMenuId(null);
    setSnoozeOpenId((previous) => previous === row.id ? null : row.id);
  };
  const contextFor = (row) => {
    setSnoozeOpenId(null);
    setOpenMenuId(row.id);
  };
  const renderCard = (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    ThreadRow,
    {
      row,
      kind: row.category,
      current: row.id === model.currentId,
      menuOpen: openMenuId === row.id,
      snoozeOpen: snoozeOpenId === row.id,
      renaming: renamingId === row.id,
      renameDraft,
      onOpen: openRow,
      onMenu: menuFor,
      onSnoozeMenu: snoozeFor,
      onContextMenu: contextFor,
      onStatus: changeStatus,
      onSnooze: snooze,
      onPin: pinRow,
      onSettle: settle,
      onArchive: archiveRow,
      onRename: startRename,
      onRenameDraft: setRenameDraft,
      onRenameSubmit: submitRename,
      onRenameCancel: () => {
        setRenamingId(null);
        setRenameDraft("");
      },
      onFork: forkRow,
      onCopy: copyRow,
      onPointerDown: beginPointerDrag,
      dragging: dragState?.id === row.id,
      dropBefore: dropTarget !== null && dropTarget.id === row.id && dropTarget.kind === row.category ? dropTarget.before : null,
      useSessionAccess,
      inspectGit: actions.inspectGit,
      tr,
      now,
      language
    },
    row.id
  );
  const renderSlim = (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    SlimRow,
    {
      row,
      kind: row.category,
      current: row.id === model.currentId,
      menuOpen: openMenuId === row.id,
      onOpen: openRow,
      onMenu: menuFor,
      onContextMenu: contextFor,
      onStatus: changeStatus,
      onSnooze: snooze,
      onUnsettle: settle,
      onUnarchive: archiveRow,
      onPin: pinRow,
      onArchive: archiveRow,
      onRename: startRename,
      onFork: forkRow,
      onCopy: copyRow,
      onPointerDown: beginPointerDrag,
      dragging: dragState?.id === row.id,
      dropBefore: dropTarget !== null && dropTarget.id === row.id && dropTarget.kind === row.category ? dropTarget.before : null,
      useSessionAccess,
      tr,
      now,
      language
    },
    row.id
  );
  if (collapsed && !drawer) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-shell", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("style", { children: SHELL_STYLES }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-rail", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-rail-brand", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FishMark, { size: 19 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-railbtn", "aria-label": tr("expandSidebar"), title: tr("expandSidebar"), onClick: () => actions.toggleSidebar(), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "panel", size: 15 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-railbtn", "aria-label": tr("newSession"), title: tr("newSession"), onClick: () => actions.startSession(scope ?? void 0), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "pen", size: 15 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-railbtn", "aria-label": tr("search"), title: tr("search"), onClick: () => {
          actions.toggleSidebar();
          setSearchOpen(true);
        }, children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "search", size: 15 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { style: { flex: 1 } }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-railbtn", "aria-label": tr("switchToDsh"), title: tr("switchToDsh"), onClick: () => actions.setMode("dsh"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "panel", size: 15 }) })
      ] })
    ] });
  }
  const firstShelf = workingRows.length > 0 ? "working" : snoozedRows.length > 0 ? "snoozed" : "settled";
  const scopeTitle = scope === null ? tr("allProjects") : workspaceSnapshot.items?.find((item) => item.workspaceId === scope)?.title || tr("allProjects");
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-shell", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("style", { children: SHELL_STYLES }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-top", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-brand", onClick: () => actions.selectPanel(null), "aria-label": tr("conversation"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DshBrand, {}) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-top-spacer" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-topbtn", "aria-label": tr("collapseSidebar"), title: tr("collapseSidebar"), onClick: () => actions.toggleSidebar(), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: drawer ? "x" : "panel", size: 16 }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-searchrow", children: [
      searchOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-searchbox", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "search", size: 13 }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            ref: searchInputRef,
            className: "t3s-searchinput",
            value: query,
            placeholder: tr("searchPlaceholder"),
            "aria-label": tr("searchPlaceholder"),
            onChange: (event) => setQuery(event.target.value),
            onKeyDown: (event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                if (query !== "") setQuery("");
                else setSearchOpen(false);
              }
            }
          }
        ),
        query !== "" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-searchclear", "aria-label": tr("clearSearch"), onClick: () => setQuery(""), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "x", size: 12 }) }) : null
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-searchbtn", onClick: () => setSearchOpen(true), children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "search", size: 14 }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("search") })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-search-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-topbtn", "data-t3s-action": "scope", "aria-label": tr("filterProjects"), title: tr("filterProjects"), "aria-expanded": scopeOpen, onClick: () => setScopeOpen((previous) => !previous), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "sliders", size: 14 }) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-topbtn", "aria-label": tr("newSession"), title: tr("newSession"), onClick: () => actions.startSession(scope ?? void 0), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "pen", size: 14 }) })
      ] })
    ] }),
    scopeOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-menu", "data-t3s-menu": "true", style: { top: 80, left: 8, right: "auto", width: 220 }, onClick: (event) => event.stopPropagation(), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-menu-title", children: tr("filterProjects") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-menu-item", onClick: () => {
        setScope(null);
        setScopeOpen(false);
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "folder", size: 13 }),
        tr("allProjects")
      ] }),
      workspaceSnapshot.items?.map((workspace) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-menu-item", onClick: () => {
        setScope(workspace.workspaceId);
        setScopeOpen(false);
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProjectBadge, { title: workspace.title || workspaceBasename(workspace.path) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: workspace.title || workspaceBasename(workspace.path) })
      ] }, workspace.workspaceId)),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-menu-sep" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-menu-item", onClick: addWorkspace, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { name: "plus", size: 13 }),
        tr("addWorkspace")
      ] })
    ] }) : null,
    notice !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-notice", "data-tone": notice.tone, role: notice.tone === "error" ? "alert" : "status", children: notice.text }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-list", ref: listRef, children: isSearching ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      remote.status === "loading" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-empty", children: tr("searching") }) : null,
      searchResults.items.length === 0 && remote.status !== "loading" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-empty", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: tr("noMatches") }) }) : null,
      searchResults.items.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchResultRow, { row, current: row.id === model.currentId, query: normalizedQuery, onOpen: openRow, tr, now, language }, row.id)),
      remote.status === "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "t3s-empty", children: tr("searchError") }) : null
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      activeRows.length === 0 && workingRows.length === 0 && snoozedRows.length === 0 && settledRows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-empty", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: tr("emptyTitle") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("emptyHint") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-empty-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-btn", onClick: () => actions.startSession(scope ?? void 0), children: tr("newSession") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-btn", disabled: adding, onClick: addWorkspace, children: tr("addWorkspace") })
        ] })
      ] }) : null,
      activeRows.map(renderCard),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, { kind: "working", label: tr("working"), rows: workingRows, expanded: shelves.working, onToggle: () => toggleShelf("working"), first: firstShelf === "working", render: renderCard, tr }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, { kind: "snoozed", label: tr("snoozed"), rows: snoozedRows, expanded: shelves.snoozed, onToggle: () => toggleShelf("snoozed"), first: firstShelf === "snoozed", render: renderSlim, tr }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, { kind: "settled", label: tr("settled"), rows: settledRows, expanded: shelves.settled, onToggle: () => toggleShelf("settled"), first: firstShelf === "settled", render: renderSlim, tr })
    ] }) }),
    dragState !== null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "div",
      {
        ref: ghostRef,
        className: "t3s-drag-ghost",
        style: { width: dragState.width },
        children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DragGhost, { row: dragState.row, kind: dragState.kind, width: dragState.width, inspectGit: actions.inspectGit, tr, now, language })
      }
    ) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "t3s-footer", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-avatar", "aria-label": tr("account"), title: profile?.name ?? tr("account"), onClick: () => actions.openSettings("account"), children: profile?.avatarUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", { src: profile.avatarUrl, alt: "", draggable: "false", referrerPolicy: "no-referrer", decoding: "async" }) : profile?.name ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-avatar-initial", children: (profile.name.trim()[0] ?? "").toUpperCase() }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DshNativeIcon, { name: "user", size: 15 }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-footerbtn", "aria-label": tr("settings"), title: tr("settings"), onClick: () => actions.openSettings("general"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DshNativeIcon, { name: "settings" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-footerbtn", "aria-label": tr("plugins"), title: tr("plugins"), onClick: () => actions.selectPanel("plugins"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DshNativeIcon, { name: "plugin" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-footerbtn", "aria-label": tr("automations"), title: tr("automations"), onClick: () => actions.selectPanel("schedules"), children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DshNativeIcon, { name: "alarm" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "t3s-footerbtn", "aria-label": tr("addWorkspace"), title: tr("addWorkspace"), disabled: adding, onClick: addWorkspace, children: adding ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-spinner" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DshNativeIcon, { name: "projectAdd" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "t3s-mode", "aria-label": tr("switchToDsh"), title: tr("switchToDsh"), onClick: () => actions.setMode("dsh"), children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "T3" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "t3s-mode-sep", children: "/" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "DSH" })
      ] })
    ] })
  ] });
}
var t3shell_default = T3Shell;

// src/client/t3overlay.jsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function T3OverlayHost({ mode, actions, t, ...rest }) {
  const [current, setCurrent] = (0, import_react2.useState)(() => mode.get());
  const [frame, setFrame] = (0, import_react2.useState)(null);
  (0, import_react2.useEffect)(() => mode.subscribe(setCurrent), [mode]);
  (0, import_react2.useEffect)(() => {
    if (current !== "t3") return void 0;
    let root = null;
    let frameId = 0;
    let observer = null;
    const measure = () => {
      if (root === null) {
        const scrollport = document.querySelector("[data-sidebar-scrollport]");
        root = scrollport?.parentElement?.parentElement ?? null;
      }
      const rect = root?.getBoundingClientRect();
      setFrame({
        left: rect?.left ?? 0,
        width: rect?.width ?? 280,
        height: window.innerHeight
      });
    };
    measure();
    if (root === null) {
      const retry = () => {
        measure();
        if (root === null) frameId = window.requestAnimationFrame(retry);
      };
      frameId = window.requestAnimationFrame(retry);
    }
    if (root !== null) {
      observer = new ResizeObserver(measure);
      observer.observe(root);
    }
    window.addEventListener("resize", measure);
    return () => {
      window.cancelAnimationFrame(frameId);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [current]);
  if (current !== "t3" || frame === null) return null;
  return (0, import_react_dom.createPortal)(
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "div",
      {
        className: "t3s-overlay",
        style: {
          position: "fixed",
          left: frame.left,
          top: 0,
          width: frame.width,
          height: frame.height,
          overflow: "hidden",
          pointerEvents: "auto",
          zIndex: 60
        },
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          t3shell_default,
          {
            ...rest,
            actions,
            t,
            wide: frame.width > 76,
            collapsed: frame.width <= 76
          }
        )
      }
    ),
    document.body
  );
}

// src/client/accountBar.jsx
var import_react3 = require("react");

// src/client/accountStyles.js
var ACCOUNT_STYLES = `
.dsh-account-bar {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  min-width: 0;
  height: 44px;
  padding: 0 2px;
  box-sizing: border-box;
  color: var(--dsw-alias-label-primary);
}

.dsh-account-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  flex: none;
  padding: 0;
  overflow: hidden;
  border: 0;
  border-radius: 50%;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 10%, transparent);
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

.dsh-account-avatar:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 16%, transparent);
}

.dsh-account-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.dsh-account-initial {
  font-size: 10px;
  font-weight: 700;
  color: var(--dsw-alias-label-primary);
}

.dsh-account-name {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

.dsh-account-name:hover {
  color: var(--dsw-alias-label-primary);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.dsh-account-settings {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  flex: none;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

.dsh-account-settings:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
  color: var(--dsw-alias-label-primary);
}

.dsh-account-t3 {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 26px;
  flex: none;
  margin-left: auto;
  padding: 0 7px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.dsh-account-t3:hover {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);
  color: var(--dsw-alias-label-primary);
}

.dsh-account-t3:focus-visible,
.dsh-account-settings:focus-visible,
.dsh-account-avatar:focus-visible,
.dsh-account-name:focus-visible {
  outline: 2px solid var(--dsw-alias-border-accent, var(--dsw-alias-label-primary));
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .dsh-account-avatar,
  .dsh-account-name,
  .dsh-account-t3 {
    transition: none;
  }
}
`;

// src/client/accountBar.jsx
var import_jsx_runtime3 = require("react/jsx-runtime");
function UserGlyph({ size = 16 }) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("svg", { width: size, height: size, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("circle", { cx: "8", cy: "5.2", r: "2.6" }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("path", { d: "M3.2 13.2c.5-2.5 2.3-3.8 4.8-3.8s4.3 1.3 4.8 3.8" })
  ] });
}
function AccountBar({ wide, openSettings, accountProfile, refreshAccountProfile, registerSettingsOpener, toggleMode, t }) {
  const [profile, setProfile] = (0, import_react3.useState)(null);
  (0, import_react3.useEffect)(() => {
    let active = true;
    Promise.resolve(accountProfile()).then((value) => {
      if (active) setProfile(value);
    }).catch(() => {
    });
    return () => {
      active = false;
    };
  }, [accountProfile]);
  (0, import_react3.useEffect)(() => {
    const onChange = () => {
      Promise.resolve(refreshAccountProfile()).then((value) => setProfile(value)).catch(() => {
      });
    };
    window.addEventListener("dsh-t3-account-change", onChange);
    return () => window.removeEventListener("dsh-t3-account-change", onChange);
  }, [refreshAccountProfile]);
  (0, import_react3.useEffect)(() => {
    registerSettingsOpener((section) => {
      openSettings(section);
    });
    return () => {
      registerSettingsOpener(null);
    };
  }, [openSettings, registerSettingsOpener]);
  const name = profile?.name?.trim() ?? "";
  const initial = name === "" ? "" : name.slice(0, 1).toUpperCase();
  const label = name === "" ? t("account") : name;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "dsh-account-bar", "data-wide": wide ? "true" : "false", children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("style", { children: ACCOUNT_STYLES }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
      "button",
      {
        type: "button",
        className: "dsh-account-avatar",
        "aria-label": t("account"),
        title: label,
        onClick: () => openSettings("account"),
        children: profile?.avatarUrl ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("img", { src: profile.avatarUrl, alt: "", draggable: "false", referrerPolicy: "no-referrer", decoding: "async" }) : initial === "" ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(UserGlyph, { size: 16 }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "dsh-account-initial", children: initial })
      }
    ),
    wide ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "dsh-account-name", title: label, onClick: () => openSettings("account"), children: label }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "dsh-account-settings", "aria-label": t("settings"), title: t("settings"), onClick: () => openSettings(), children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(DshNativeIcon, { name: "settings", size: 15 }) }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: "dsh-account-t3", "aria-label": t("switchToT3"), title: t("switchToT3"), onClick: toggleMode, children: wide ? t("t3Mode") : "T3" })
  ] });
}

// locale/zh.json
var zh_default = {
  meta: {
    title: "DSH T3 Code Sidebar",
    description: "\u5728 DSH \u4FA7\u8FB9\u680F\u5E95\u90E8\u589E\u52A0 T3 \u6A21\u5F0F\u5F00\u5173\u3002T3 \u6A21\u5F0F\u4F1A\u628A\u5DE6\u680F\u66FF\u6362\u4E3A T3 Code \u5F53\u524D\u4FA7\u8FB9\u680F\u7684\u7D27\u51D1\u590D\u523B\uFF1ADeepSeek Harness \u54C1\u724C\u3001\u641C\u7D22\u4E0E\u5DE5\u4F5C\u533A\u7B5B\u9009\u3001\u652F\u6301\u62D6\u62FD\u6392\u5E8F\u7684\u6241\u5E73\u4F1A\u8BDD\u5361\u7247\uFF08\u9879\u76EE\u5FBD\u6807\u3001\u72B6\u6001\u3001\u6807\u9898\u3001\u8DEF\u5F84/\u5206\u652F\u884C\uFF09\u3001\u5DE5\u4F5C\u4E2D/\u5DF2\u6682\u7F13/\u5DF2\u6536\u5C3E\u72B6\u6001\u5206\u7EC4\uFF0C\u4EE5\u53CA\u60AC\u505C\u64CD\u4F5C\u3001\u53F3\u952E\u83DC\u5355\u3001\u91CD\u547D\u540D\u3001\u56FA\u5B9A\u3001\u6682\u7F13\u9884\u8BBE\u3001\u6536\u5C3E\u3001\u5206\u652F\u3001\u590D\u5236\u3001\u5F52\u6863\u548C\u6DFB\u52A0\u5DE5\u4F5C\u533A\u3002\u5DE6\u4E0B\u89D2\u63D0\u4F9B\u7528\u6237\u5934\u50CF\u548C\u8BBE\u7F6E\u5165\u53E3\uFF08\u539F\u5730\u6253\u5F00\uFF0C\u4E0D\u5207\u56DE\u539F\u7248\uFF09\uFF0C\u8FD0\u884C\u4E2D\u72B6\u6001\u70B9\u4F7F\u7528 T3 \u7684\u5360\u7A7A\u6BD4\u8109\u51B2\uFF1B\u53EF\u968F\u65F6\u4ECE\u5E95\u90E8\u5207\u56DE\u539F\u7248 DSH \u4FA7\u8FB9\u680F\uFF0C\u6216\u6309 Cmd/Ctrl+Shift+T\u3002\u8BBE\u7F6E\u3001\u8D26\u53F7\u548C\u62D6\u62FD\u6392\u5E8F\u4EC5\u5728\u539F\u7248\u6A21\u5F0F\u6216\u6682\u672A\u5305\u542B\u3002"
  },
  title: "\u4F1A\u8BDD",
  search: "\u641C\u7D22\u4F1A\u8BDD",
  searchPlaceholder: "\u641C\u7D22\u4F1A\u8BDD",
  clearSearch: "\u6E05\u9664\u641C\u7D22",
  addWorkspace: "\u6DFB\u52A0\u5DE5\u4F5C\u533A",
  newSession: "\u65B0\u5EFA\u4F1A\u8BDD",
  newSessionIn: "\u5728 {name} \u4E2D\u65B0\u5EFA\u4F1A\u8BDD",
  emptyTitle: "\u8FD8\u6CA1\u6709\u4F1A\u8BDD",
  emptyHint: "\u65B0\u5EFA\u4E00\u4E2A\u4F1A\u8BDD\uFF0C\u6216\u5148\u6DFB\u52A0\u5DE5\u4F5C\u533A\u3002",
  noMatches: "\u6CA1\u6709\u5339\u914D\u7684\u4F1A\u8BDD",
  searching: "\u641C\u7D22\u4E2D\u2026",
  searchHasMore: "\u663E\u793A\u524D {n} \u6761\u5339\u914D",
  searchError: "\u5185\u5BB9\u641C\u7D22\u6682\u65F6\u4E0D\u53EF\u7528",
  working: "\u5DE5\u4F5C\u4E2D",
  workingAuto: "\u5DE5\u4F5C\u4E2D\uFF08\u81EA\u52A8\uFF09",
  snoozed: "\u5DF2\u6682\u7F13",
  settled: "\u5DF2\u6536\u5C3E",
  normal: "\u666E\u901A",
  shelfEmpty: "\u8FD9\u91CC\u8FD8\u6CA1\u6709\u4F1A\u8BDD",
  groupEmpty: "\u6CA1\u6709\u666E\u901A\u4F1A\u8BDD",
  showMore: "\u663E\u793A\u66F4\u591A",
  showLess: "\u6536\u8D77",
  ungrouped: "\u672A\u5206\u7EC4",
  untitledWorkspace: "\u672A\u547D\u540D\u5DE5\u4F5C\u533A",
  untitledSession: "\u672A\u547D\u540D\u4F1A\u8BDD",
  pinned: "\u5DF2\u56FA\u5B9A",
  pin: "\u56FA\u5B9A",
  unpin: "\u53D6\u6D88\u56FA\u5B9A",
  archive: "\u5F52\u6863",
  unarchive: "\u53D6\u6D88\u5F52\u6863",
  archived: "\u5DF2\u5F52\u6863",
  rename: "\u91CD\u547D\u540D",
  fork: "\u521B\u5EFA\u5206\u652F",
  copyId: "\u590D\u5236\u4F1A\u8BDD ID",
  status: "\u72B6\u6001",
  moveTo: "\u79FB\u52A8\u5230",
  rowMenu: "\u4F1A\u8BDD\u64CD\u4F5C",
  sessionActions: "{name} \u7684\u64CD\u4F5C",
  openArchived: "\u5DF2\u5F52\u6863\u7684\u4F1A\u8BDD\u65E0\u6CD5\u6253\u5F00\uFF0C\u8BF7\u5148\u53D6\u6D88\u5F52\u6863\u3002",
  timeNow: "\u521A\u521A",
  timeMinutes: "{n} \u5206\u949F",
  timeHours: "{n} \u5C0F\u65F6",
  timeDays: "{n} \u5929",
  pendingApproval: "\u5F85\u6388\u6743",
  pendingPlan: "\u8BA1\u5212\u5F85\u786E\u8BA4",
  pendingQuestion: "\u5F85\u56DE\u7B54",
  unread: "\u6709\u65B0\u7ED3\u679C",
  runningChild: "{n} \u4E2A\u5B50\u4EFB\u52A1\u8FD0\u884C\u4E2D",
  noticePinned: "\u5DF2\u56FA\u5B9A",
  noticeUnpinned: "\u5DF2\u53D6\u6D88\u56FA\u5B9A",
  noticeArchived: "\u5DF2\u5F52\u6863",
  noticeUnarchived: "\u5DF2\u53D6\u6D88\u5F52\u6863",
  noticeRenamed: "\u5DF2\u91CD\u547D\u540D",
  noticeForked: "\u5DF2\u521B\u5EFA\u5206\u652F\u4F1A\u8BDD",
  noticeCopied: "\u5DF2\u590D\u5236\u4F1A\u8BDD ID",
  noticeWorkspaceAdded: "\u5DF2\u6DFB\u52A0\u5DE5\u4F5C\u533A",
  noticeWorkspaceAddFailed: "\u6DFB\u52A0\u5DE5\u4F5C\u533A\u5931\u8D25",
  errorGeneric: "\u64CD\u4F5C\u5931\u8D25",
  errorRenameEmpty: "\u6807\u9898\u4E0D\u80FD\u4E3A\u7A7A",
  archiveRunning: "\u4F1A\u8BDD\u4ECD\u5728\u5DE5\u4F5C\uFF0C\u8BF7\u5148\u505C\u6B62\u4EFB\u52A1\u518D\u5F52\u6863\u3002",
  forkUnavailable: "\u8FD9\u4E2A\u4F1A\u8BDD\u8FD8\u6CA1\u6709\u53EF\u5206\u652F\u7684\u5B8C\u6574\u56DE\u5408\u3002",
  expandShelf: "\u5C55\u5F00{name}",
  collapseShelf: "\u6536\u8D77{name}",
  expandWorkspace: "\u5C55\u5F00{name}",
  collapseWorkspace: "\u6536\u8D77{name}",
  railSearch: "\u641C\u7D22\u4F1A\u8BDD",
  railAdd: "\u6DFB\u52A0\u5DE5\u4F5C\u533A",
  renamePlaceholder: "\u4F1A\u8BDD\u6807\u9898",
  save: "\u4FDD\u5B58",
  cancel: "\u53D6\u6D88",
  loading: "\u52A0\u8F7D\u4E2D\u2026",
  statusAutoHint: "\u4F1A\u8BDD\u8FD0\u884C\u65F6\u81EA\u52A8\u8FDB\u5165\u300C\u5DE5\u4F5C\u4E2D\u300D\u3002",
  archivedHint: "\u5DF2\u5F52\u6863\u4F1A\u8BDD\u4F1A\u7559\u5728\u300C\u5DF2\u6536\u5C3E\u300D\uFF0C\u53D6\u6D88\u5F52\u6863\u540E\u624D\u4F1A\u56DE\u5230\u666E\u901A\u5217\u8868\u3002",
  switchToT3: "\u5207\u6362\u5230 T3 \u6A21\u5F0F",
  switchToDsh: "\u5207\u56DE\u539F\u7248\u4FA7\u8FB9\u680F",
  conversation: "\u5BF9\u8BDD",
  collapseSidebar: "\u6536\u8D77\u4FA7\u8FB9\u680F",
  expandSidebar: "\u5C55\u5F00\u4FA7\u8FB9\u680F",
  settings: "\u8BBE\u7F6E",
  plugins: "\u63D2\u4EF6",
  automations: "\u81EA\u52A8\u5316\u4EFB\u52A1",
  filterProjects: "\u7B5B\u9009\u5DE5\u4F5C\u533A",
  allProjects: "\u5168\u90E8\u5DE5\u4F5C\u533A",
  local: "\u672C\u5730",
  done: "\u5DF2\u5B8C\u6210",
  snooze: "\u6682\u7F13",
  snoozeHour: "1 \u5C0F\u65F6\u540E",
  snoozeFourHours: "4 \u5C0F\u65F6\u540E",
  snoozeTomorrow: "\u660E\u5929\u4E0A\u5348",
  snoozeWeek: "1 \u5468\u540E",
  wakeNow: "\u7ACB\u5373\u5524\u9192",
  settle: "\u6536\u5C3E",
  unsettle: "\u53D6\u6D88\u6536\u5C3E",
  account: "\u8D26\u6237",
  t3Mode: "T3 \u6A21\u5F0F",
  gitRepository: "Git \u4ED3\u5E93",
  worktree: "\u5DE5\u4F5C\u6811"
};

// src/client/index.jsx
var NS = "dshT3Sidebar";
var MODE_KEY = "dsh-t3-sidebar:mode";
var DEFAULT_MODE_KEY = "dsh-t3-sidebar:default-t3:0.3.4";
var GIT_CACHE = /* @__PURE__ */ new Map();
var inject = ["slots", "uiWorkspace", "workspaces", "sessions", "uiSession", "layout", "locale", "remote", "accountUi", "remote.account", "remote.workspaceFiles", "remoteAccess"];
function iconDict(dict) {
  const { meta, ...rest } = dict;
  return rest;
}
function parentPath(value) {
  const normalized = String(value).replace(/[\\/]+$/, "");
  const cut = Math.max(normalized.lastIndexOf("/"), normalized.lastIndexOf("\\"));
  if (cut <= 0) return normalized;
  return normalized.slice(0, cut);
}
function joinPath(base, child) {
  const normalized = String(base).replace(/[\\/]+$/, "");
  return normalized + "/" + child;
}
function resolvePath(base, target) {
  const normalizedTarget = String(target).replace(/\\/g, "/");
  if (/^(?:[A-Za-z]:)?\//.test(normalizedTarget)) return normalizedTarget;
  const parts = String(base).replace(/\\/g, "/").split("/");
  if (parts[0] === "") parts.shift();
  for (const part of normalizedTarget.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return "/" + parts.join("/");
}
function branchFromHead(text) {
  const line = String(text ?? "").trim().split(/\r?\n/, 1)[0];
  if (line.startsWith("ref: refs/heads/")) return line.slice("ref: refs/heads/".length);
  if (line.startsWith("ref: ")) return line.slice("ref: ".length);
  if (/^[0-9a-f]{7,40}$/i.test(line)) return line.slice(0, 7);
  return null;
}
async function readGitText(ctx, sessionId, path) {
  try {
    const result = await ctx.remote.workspaceFiles.read(sessionId, path, { limit: 1 });
    return result?.ok ? result.value?.text ?? null : null;
  } catch {
    return null;
  }
}
async function listGitDirectory(ctx, sessionId, path) {
  try {
    const result = await ctx.remote.workspaceFiles.list(sessionId, path);
    return result?.ok ? result.value : null;
  } catch {
    return null;
  }
}
async function inspectGitAt(ctx, sessionId, directory, entryType) {
  const dotGit = joinPath(directory, ".git");
  if (entryType === "directory") {
    const head2 = await readGitText(ctx, sessionId, joinPath(dotGit, "HEAD"));
    return {
      isGit: true,
      worktree: false,
      branch: branchFromHead(head2),
      root: directory,
      gitDir: dotGit
    };
  }
  const pointer = await readGitText(ctx, sessionId, dotGit);
  const match = /^\s*gitdir:\s*(.+?)\s*$/m.exec(pointer ?? "");
  if (match === null) {
    return { isGit: true, worktree: false, branch: null, root: directory, gitDir: null };
  }
  const gitDir = resolvePath(directory, match[1]);
  const worktree = /[\\/]worktrees[\\/]/.test(gitDir);
  const head = await readGitText(ctx, sessionId, joinPath(gitDir, "HEAD"));
  const common = await readGitText(ctx, sessionId, joinPath(gitDir, "commondir"));
  const commonDir = common === null ? null : resolvePath(gitDir, common.trim());
  return {
    isGit: true,
    worktree,
    branch: branchFromHead(head),
    root: worktree && commonDir !== null ? parentPath(commonDir) : null,
    gitDir
  };
}
async function loadGitInfo(ctx, sessionId, cwd) {
  if (ctx.remote?.workspaceFiles === void 0) return null;
  let directory = cwd;
  for (let depth = 0; depth < 8; depth += 1) {
    const listing = await listGitDirectory(ctx, sessionId, directory);
    const entry = listing?.entries?.find((candidate) => candidate.name === ".git");
    if (entry !== void 0) {
      return inspectGitAt(ctx, sessionId, directory, entry.type);
    }
    const parent = parentPath(directory);
    if (parent === directory) break;
    directory = parent;
  }
  return { isGit: false };
}
function inspectGit(ctx, sessionId, cwd) {
  if (typeof cwd !== "string" || cwd === "" || ctx.remote?.workspaceFiles === void 0) {
    return Promise.resolve(null);
  }
  const key = sessionId + "\0" + cwd;
  if (!GIT_CACHE.has(key)) {
    GIT_CACHE.set(key, loadGitInfo(ctx, sessionId, cwd).catch(() => null));
  }
  return GIT_CACHE.get(key);
}
function applyInstallDefault() {
  try {
    if (window.localStorage.getItem(DEFAULT_MODE_KEY) === "1") return;
    window.localStorage.setItem(MODE_KEY, "t3");
    window.localStorage.setItem(DEFAULT_MODE_KEY, "1");
  } catch {
  }
}
function readMode() {
  try {
    return window.localStorage.getItem(MODE_KEY) === "dsh" ? "dsh" : "t3";
  } catch {
    return "t3";
  }
}
function createModeStore() {
  let mode = readMode();
  const listeners = /* @__PURE__ */ new Set();
  return {
    get: () => mode,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set(next) {
      const value = next === "dsh" ? "dsh" : "t3";
      if (value === mode) return;
      mode = value;
      try {
        window.localStorage.setItem(MODE_KEY, value);
      } catch {
      }
      for (const listener of [...listeners]) listener(value);
    },
    dispose() {
      listeners.clear();
    }
  };
}
function apply(ctx) {
  applyInstallDefault();
  ctx.effect(() => ctx.locale.register(NS, { en: iconDict(en_default), zh: iconDict(zh_default) }), "dsh-t3-sidebar: dictionaries");
  const mode = createModeStore();
  let accountProfileCache = null;
  let resolveAccountProfile = null;
  let accountProfileReady = new Promise((resolve) => {
    resolveAccountProfile = resolve;
  });
  const readAccountProfile = async () => {
    try {
      const active = ctx.locale.getSnapshot().active ?? "en";
      const result = await ctx.remote.account.getProfile(ctx.accountUi.clientMetadata(active));
      if (result.ok && result.value?.status === "ready") return result.value.value;
    } catch {
    }
    return null;
  };
  ctx.effect(() => ctx.remoteAccess.whenAccess("account/watch", () => {
    let active = true;
    readAccountProfile().then((profile) => {
      if (!active) return;
      accountProfileCache = profile;
      if (resolveAccountProfile !== null) {
        resolveAccountProfile(profile);
        resolveAccountProfile = null;
      }
    });
    return () => {
      active = false;
    };
  }), "dsh-t3-sidebar: account profile");
  ctx.effect(() => ctx.on("account-ui/change", () => {
    accountProfileCache = null;
    accountProfileReady = null;
    window.dispatchEvent(new Event("dsh-t3-account-change"));
  }), "dsh-t3-sidebar: account changes");
  let settingsOpener = null;
  const actions = {
    open: (sessionId) => {
      ctx.uiWorkspace.openSession(sessionId);
    },
    startSession: (workspaceId) => {
      ctx.uiWorkspace.startSession(workspaceId);
    },
    pin: (sessionId) => ctx.uiWorkspace.pinSession(sessionId),
    unpin: (sessionId) => ctx.uiWorkspace.unpinSession(sessionId),
    archive: (sessionId) => ctx.uiWorkspace.archiveSession(sessionId),
    unarchive: (sessionId) => ctx.uiWorkspace.unarchiveSession(sessionId),
    fork: (sessionId) => ctx.uiWorkspace.forkSession(sessionId),
    copy: async (sessionId) => {
      await navigator.clipboard.writeText(sessionId);
    },
    renameSession: async (sessionId, title) => {
      const result = await ctx.sessions.using(
        sessionId,
        { source: "workspaceOperation" },
        (reference) => reference.binding.session.rename(title)
      );
      if (!result.ok) throw new Error(result.error.message);
    },
    searchSessions: async (query, signal) => {
      const result = await ctx.sessions.search(query, signal);
      if (!result.ok) throw new Error(result.error.message);
      return result.value;
    },
    addWorkspace: async () => {
      const path = await ctx.uiWorkspace.pickDirectory();
      if (path === null || path === void 0 || path === "") return void 0;
      const workspace = await ctx.workspaces.create({ path });
      ctx.uiWorkspace.startSession(workspace.workspaceId);
      return workspace;
    },
    inspectGit: (sessionId, cwd) => inspectGit(ctx, sessionId, cwd),
    setMode: (next) => {
      mode.set(next);
    },
    registerSettingsOpener: (opener) => {
      settingsOpener = typeof opener === "function" ? opener : null;
    },
    openSettings: (section) => {
      settingsOpener?.(section);
    },
    getAccountProfile: async () => {
      if (accountProfileCache !== null) return accountProfileCache;
      if (accountProfileReady !== null) return accountProfileReady;
      return null;
    },
    refreshAccountProfile: async () => {
      accountProfileCache = null;
      const profile = await readAccountProfile();
      accountProfileCache = profile;
      accountProfileReady = Promise.resolve(profile);
      return profile;
    },
    selectPanel: (id) => {
      try {
        ctx.layout.selectPanel(id);
      } catch {
      }
    },
    toggleSidebar: () => {
      ctx.layout.toggleSidebar();
    }
  };
  ctx.effect(() => {
    const disposeOverlay = ctx.slots.inject("shell.overlay", () => ctx.slots.register({
      name: "shell.overlay",
      id: "dsh-t3-overlay",
      locale: NS,
      inject: () => ({ mode, actions })
    }, T3OverlayHost));
    return () => {
      disposeOverlay();
      mode.dispose();
    };
  }, "dsh-t3-sidebar: overlay");
  ctx.effect(() => {
    const onKeyDown = (event) => {
      if (!(event.metaKey || event.ctrlKey) || !event.shiftKey || event.altKey) return;
      if (event.key.toLowerCase() !== "t") return;
      event.preventDefault();
      mode.set(mode.get() === "t3" ? "dsh" : "t3");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, "dsh-t3-sidebar: mode shortcut");
  ctx.slots.inject("settings.launcher", () => ctx.slots.register({
    name: "settings.launcher",
    priority: -1e3,
    locale: NS,
    inject: () => ({
      accountProfile: actions.getAccountProfile,
      refreshAccountProfile: actions.refreshAccountProfile,
      registerSettingsOpener: actions.registerSettingsOpener,
      toggleMode: () => mode.set("t3")
    })
  }, AccountBar));
}

;return module.exports}});
