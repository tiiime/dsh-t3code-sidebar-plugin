/**
 * Pure model for the T3-style sidebar: status classification, workspace
 * grouping, local/remote search merging, and relative time labels. Kept free
 * of React and DSH imports so it can be exercised from Node.
 */

export const CATEGORY_NORMAL = 'normal'
export const CATEGORY_WORKING = 'working'
export const CATEGORY_SNOOZED = 'snoozed'
export const CATEGORY_SETTLED = 'settled'

export const SHELF_DEFAULTS = Object.freeze({
  working: true,
  snoozed: false,
  settled: false,
})

export function createDefaultState() {
  return {
    statuses: {},
    shelves: { ...SHELF_DEFAULTS },
    collapsedWorkspaces: {},
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Coerce a stored blob from any earlier shape into the current one. */
export function normalizeState(raw) {
  const base = createDefaultState()
  if (!isRecord(raw)) return base
  if (isRecord(raw.statuses)) {
    for (const [id, entry] of Object.entries(raw.statuses)) {
      if (!isRecord(entry)) continue
      if (entry.state !== CATEGORY_SNOOZED && entry.state !== CATEGORY_SETTLED) continue
      base.statuses[id] = {
        state: entry.state,
        at: Number.isFinite(entry.at) ? entry.at : 0,
        ...Number.isFinite(entry.until) ? { until: entry.until } : {},
      }
    }
  }
  if (isRecord(raw.shelves)) {
    for (const key of Object.keys(SHELF_DEFAULTS)) {
      if (typeof raw.shelves[key] === 'boolean') base.shelves[key] = raw.shelves[key]
    }
  }
  if (isRecord(raw.collapsedWorkspaces)) {
    for (const [id, collapsed] of Object.entries(raw.collapsedWorkspaces)) {
      if (collapsed === true) base.collapsedWorkspaces[id] = true
    }
  }
  return base
}

export function workspaceBasename(path) {
  if (typeof path !== 'string' || path === '') return ''
  const cleaned = path.replace(/[\\/]+$/, '')
  const index = Math.max(cleaned.lastIndexOf('/'), cleaned.lastIndexOf('\\'))
  return index === -1 ? cleaned : cleaned.slice(index + 1)
}

export function workspaceTitle(workspace, fallback = '') {
  const title = typeof workspace?.title === 'string' ? workspace.title.trim() : ''
  return title || workspaceBasename(workspace?.path) || fallback
}

export function sessionTitle(session, fallback = '') {
  if (session?.blank === true) return ''
  const display = typeof session?.displayTitle === 'string' ? session.displayTitle.trim() : ''
  if (display !== '') return display
  const title = typeof session?.title === 'string' ? session.title.trim() : ''
  if (title !== '') return title
  return workspaceBasename(session?.cwd) || fallback
}

export function childRunningCount(list, statuses, sessionId) {
  const catalog = list?.projectionsBySession?.[sessionId]?.values?.subagentCatalog
  if (!Array.isArray(catalog)) return 0
  let count = 0
  for (const child of catalog) {
    const childId = typeof child === 'string' ? child : child?.id
    if (childId === undefined) continue
    const status = statuses?.get?.(childId)
    const running = status?.running ?? list?.byId?.[childId]?.running
    if (running === true) count += 1
  }
  return count
}

export function pendingLabelKey(pending) {
  switch (pending?.kind) {
    case 'approval': return 'pendingApproval'
    case 'plan-review': return 'pendingPlan'
    case 'question': return 'pendingQuestion'
    default: return ''
  }
}

export function classifySession({ archived, manual, status, childRunning }) {
  if (archived) return CATEGORY_SETTLED
  if (manual === CATEGORY_SNOOZED) return CATEGORY_SNOOZED
  if (status?.running === true || status?.pendingInteraction !== undefined || childRunning > 0) {
    return CATEGORY_WORKING
  }
  if (manual === CATEGORY_SETTLED) return CATEGORY_SETTLED
  return CATEGORY_NORMAL
}

function sortNormalRows(left, right) {
  if (left.pinned !== right.pinned) return left.pinned ? -1 : 1
  return right.updatedAt - left.updatedAt
}

function sortWorkingRows(left, right) {
  return right.updatedAt - left.updatedAt
}

function sortManualRows(left, right) {
  return (right.manualAt || right.updatedAt) - (left.manualAt || left.updatedAt)
}

function sortSettledRows(left, right) {
  if (left.archived !== right.archived) return left.archived ? 1 : -1
  return (right.manualAt || right.updatedAt) - (left.manualAt || left.updatedAt)
}

/** Build the grouped/sectioned view of every visible session. */
export function buildModel({ list, workspaces, statuses, state, currentId, panelActive, now = Date.now() }) {
  const items = Array.isArray(workspaces?.items) ? workspaces.items : []
  const archived = new Set(workspaces?.archivedSessionIds ?? [])
  const pinned = new Set(workspaces?.pinnedSessionIds ?? [])
  const ids = Array.isArray(list?.ids) ? list.ids : []
  const byId = list?.byId ?? {}

  const rows = []
  for (const id of ids) {
    const session = byId[id]
    if (session === undefined || session === null) continue
    if (session.origin === 'subagent') continue
    if (session.blank === true && id !== currentId) continue
    const isArchived = archived.has(id)
    const status = statuses?.get?.(id)
    const manualEntry = state?.statuses?.[id]
    const expiredSnooze = manualEntry?.state === CATEGORY_SNOOZED
      && Number.isFinite(manualEntry.until) && manualEntry.until <= now
    const manual = expiredSnooze ? null : (manualEntry?.state ?? null)
    const childRunning = childRunningCount(list, statuses, id)
    const category = classifySession({ archived: isArchived, manual, status, childRunning })
    const pending = status?.pendingInteraction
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
      workspaceId: undefined,
      workspaceTitle: '',
    })
  }

  const rowById = new Map(rows.map(row => [row.id, row]))
  const claimed = new Set()
  const groups = []
  for (const workspace of items) {
    const workspaceId = workspace.workspaceId
    const title = workspaceTitle(workspace, '')
    const members = []
    for (const id of workspace.sessionIds ?? []) {
      const row = rowById.get(id)
      if (row === undefined || claimed.has(id)) continue
      claimed.add(id)
      row.workspaceId = workspaceId
      row.workspaceTitle = title
      members.push(row)
    }
    const normalRows = members.filter(row => row.category === CATEGORY_NORMAL).sort(sortNormalRows)
    groups.push({
      id: 'ws:' + workspaceId,
      workspaceId,
      title,
      path: workspace.path,
      sessionCount: members.length,
      rows: normalRows,
    })
  }

  const ungroupedRows = rows.filter(row => !claimed.has(row.id))
  for (const row of ungroupedRows) row.workspaceTitle = ''
  groups.push({
    id: 'ungrouped',
    workspaceId: undefined,
    title: '',
    path: '',
    sessionCount: ungroupedRows.length,
    rows: ungroupedRows.filter(row => row.category === CATEGORY_NORMAL).sort(sortNormalRows),
  })

  const working = rows.filter(row => row.category === CATEGORY_WORKING).sort(sortWorkingRows)
  const snoozed = rows.filter(row => row.category === CATEGORY_SNOOZED).sort(sortManualRows)
  const settled = rows.filter(row => row.category === CATEGORY_SETTLED).sort(sortSettledRows)

  return {
    rows,
    rowById,
    groups,
    working,
    snoozed,
    settled,
    counts: {
      total: rows.length,
      normal: rows.filter(row => row.category === CATEGORY_NORMAL).length,
      working: working.length,
      snoozed: snoozed.length,
      settled: settled.length,
    },
    currentId: panelActive ? undefined : currentId,
  }
}

/** Merge local metadata matches with the ranked Host content-search page. */
export function searchRows(rows, query, remoteItems = []) {
  const q = typeof query === 'string' ? query.trim().toLowerCase() : ''
  if (q === '') return { items: [], hasMore: false }
  const rowById = new Map(rows.map(row => [row.id, row]))
  const local = rows.filter((row) => {
    if (row.session?.blank === true) return false
    const fields = [row.title, row.session?.displayTitle, row.session?.cwd, row.id, row.workspaceTitle]
    return fields.some(field => typeof field === 'string' && field.toLowerCase().includes(q))
  })
  local.sort((left, right) => right.updatedAt - left.updatedAt)
  const included = new Set(local.map(row => row.id))
  const items = local.map(row => ({ ...row, snippet: '' }))
  for (const item of remoteItems) {
    const row = rowById.get(item.sessionId ?? item.id)
    if (row === undefined || included.has(row.id)) continue
    included.add(row.id)
    items.push({ ...row, snippet: typeof item.snippet === 'string' ? item.snippet : '' })
  }
  return { items, hasMore: items.length >= 30 }
}

export function relativeTime(ms, now, t, language = 'zh-CN') {
  if (!Number.isFinite(ms) || ms <= 0) return ''
  const delta = Math.max(0, now - ms)
  const minutes = Math.floor(delta / 60000)
  if (minutes < 1) return t('timeNow')
  if (minutes < 60) return t('timeMinutes', { n: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('timeHours', { n: hours })
  const days = Math.floor(hours / 24)
  if (days < 7) return t('timeDays', { n: days })
  try {
    return new Intl.DateTimeFormat(language, { month: 'numeric', day: 'numeric' }).format(new Date(ms))
  } catch {
    return new Date(ms).toLocaleDateString()
  }
}

/** Split text around a case-insensitive query for lightweight highlighting. */
export function highlightParts(text, query) {
  const source = typeof text === 'string' ? text : ''
  const q = typeof query === 'string' ? query.trim() : ''
  if (q === '') return [{ text: source, match: false }]
  const lower = source.toLowerCase()
  const needle = q.toLowerCase()
  const parts = []
  let cursor = 0
  for (;;) {
    const index = lower.indexOf(needle, cursor)
    if (index === -1) {
      if (cursor < source.length) parts.push({ text: source.slice(cursor), match: false })
      break
    }
    if (index > cursor) parts.push({ text: source.slice(cursor, index), match: false })
    parts.push({ text: source.slice(index, index + q.length), match: true })
    cursor = index + q.length
  }
  return parts.length === 0 ? [{ text: source, match: false }] : parts
}
