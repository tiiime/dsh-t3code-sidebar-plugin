export const SHELL_STYLES = `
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