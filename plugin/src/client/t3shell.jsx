import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  buildModel,
  createDefaultState,
  highlightParts,
  normalizeState,
  relativeTime,
  searchRows,
  workspaceBasename,
} from './model.js'
import { SHELL_STYLES } from './shellStyles.js'
import en from '../../locale/en.json'

const STORAGE_KEY = 'dsh-t3-sidebar.v1'
const SHELL_KEY = 'dsh-t3-shell:v1'
const ORDER_KEY = 'dsh-t3-sidebar-order:v1'
const ORDER_KEYS = ['normal', 'working', 'snoozed', 'settled']

function cloneState(state) {
  return {
    statuses: { ...state.statuses },
    shelves: { ...state.shelves },
    collapsedWorkspaces: { ...state.collapsedWorkspaces },
  }
}

function readState() {
  try {
    return normalizeState(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null'))
  } catch {
    return createDefaultState()
  }
}

function writeState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // localStorage can be unavailable in restricted browser contexts.
  }
}

function readShelves() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SHELL_KEY) ?? 'null')
    if (parsed !== null && typeof parsed === 'object') {
      return {
        working: parsed.working !== false,
        snoozed: parsed.snoozed === true,
        settled: parsed.settled === true,
      }
    }
  } catch {
    // Fall through to T3's initial shelf state.
  }
  return { working: true, snoozed: false, settled: false }
}

function writeShelves(shelves) {
  try {
    window.localStorage.setItem(SHELL_KEY, JSON.stringify(shelves))
  } catch {
    // ignore
  }
}

function emptyOrder() {
  return { normal: [], working: [], snoozed: [], settled: [] }
}

function normalizeOrder(raw) {
  const base = emptyOrder()
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return base
  for (const key of ORDER_KEYS) {
    if (Array.isArray(raw[key])) base[key] = raw[key].filter(id => typeof id === 'string')
  }
  return base
}

function readOrder() {
  try {
    return normalizeOrder(JSON.parse(window.localStorage.getItem(ORDER_KEY) ?? 'null'))
  } catch {
    return emptyOrder()
  }
}

function writeOrder(order) {
  try {
    window.localStorage.setItem(ORDER_KEY, JSON.stringify(order))
  } catch {
    // localStorage can be unavailable in restricted browser contexts.
  }
}

function useStoredOrder() {
  const [order, setOrder] = useState(readOrder)
  const update = useCallback((mutator) => {
    setOrder((previous) => {
      const next = mutator(normalizeOrder(previous))
      writeOrder(next)
      return next
    })
  }, [])
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== ORDER_KEY) return
      setOrder(readOrder())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  return [order, update]
}

function applyOrder(rows, ids) {
  if (!Array.isArray(ids) || ids.length === 0) return rows
  const rank = new Map(ids.map((id, index) => [id, index]))
  return rows
    .map((row, index) => ({ row, index }))
    .sort((left, right) => {
      const leftRank = rank.has(left.row.id) ? rank.get(left.row.id) : Number.POSITIVE_INFINITY
      const rightRank = rank.has(right.row.id) ? rank.get(right.row.id) : Number.POSITIVE_INFINITY
      if (leftRank !== rightRank) return leftRank - rightRank
      return left.index - right.index
    })
    .map(entry => entry.row)
}

function useStoredState() {
  const [state, setState] = useState(readState)
  const update = useCallback((mutator) => {
    setState((previous) => {
      const next = mutator(cloneState(previous))
      writeState(next)
      return next
    })
  }, [])
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== STORAGE_KEY) return
      setState(readState())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  return [state, update]
}

function interpolate(text, params) {
  if (params === undefined) return text
  return String(text).replace(/\{(\w+)\}/g, (match, key) => {
    const value = params[key]
    return value === undefined ? match : String(value)
  })
}

function useTranslate(t) {
  return useCallback((key, params) => {
    if (typeof t === 'function') {
      try {
        const value = t(key, params)
        if (typeof value === 'string' && value !== key) return value
      } catch {
        // Fall through to bundled English text.
      }
    }
    const raw = en[key] ?? key
    return typeof raw === 'string' ? interpolate(raw, params) : key
  }, [t])
}

function errorText(error, tr) {
  const message = error instanceof Error ? error.message : String(error ?? '')
  const trimmed = message.trim()
  if (trimmed === '') return tr('errorGeneric')
  if (trimmed.includes('session/fork-unavailable')) return tr('forkUnavailable')
  if (trimmed.includes('workspace/session-active')) return tr('archiveRunning')
  return trimmed.length > 180 ? trimmed.slice(0, 180) + '…' : trimmed
}

function shortPath(value) {
  if (typeof value !== 'string' || value === '') return ''
  return value
    .replace(/^\/Users\/[^/]+/, '~')
    .replace(/^[A-Za-z]:\\Users\\[^\\]+/, '~')
}

function formatWake(until, tr, language) {
  if (!Number.isFinite(until) || until <= 0) return tr('snoozed')
  try {
    return new Intl.DateTimeFormat(language, {
      weekday: 'short',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(until))
  } catch {
    return new Date(until).toLocaleString()
  }
}

function projectName(row, tr) {
  return row.workspaceTitle || workspaceBasename(row.session?.cwd) || tr('ungrouped')
}

function projectLetters(title) {
  const words = title.trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return title.replace(/[^a-z0-9\u4e00-\u9fff]/gi, '').slice(0, 2).toUpperCase() || '??'
}

function projectHue(title) {
  let hash = 0
  for (let i = 0; i < title.length; i += 1) hash = (hash * 31 + title.charCodeAt(i)) % 360
  return hash
}

function titleOf(row, tr) {
  if (row.session?.blank === true) return tr('newSession')
  return row.title || tr('untitledSession')
}

function Icon({ name, size = 14, className }) {
  const base = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className,
    'aria-hidden': true,
    focusable: 'false',
  }
  switch (name) {
    case 'search':
      return <svg {...base}><circle cx="7" cy="7" r="4.2" /><path d="M10.2 10.2 13.5 13.5" /></svg>
    case 'plus':
      return <svg {...base}><path d="M8 3v10M3 8h10" /></svg>
    case 'sliders':
      return <svg {...base}><path d="M3 4h10M3 8h10M3 12h10" /><circle cx="6" cy="4" r="1.2" fill="currentColor" stroke="none" /><circle cx="10" cy="8" r="1.2" fill="currentColor" stroke="none" /><circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" /></svg>
    case 'pen':
      return <svg {...base}><path d="m3 13 .5-3 7-7 2.5 2.5-7 7z" /><path d="m9.5 4 2.5 2.5" /></svg>
    case 'panel':
      return <svg {...base}><rect x="2" y="2.5" width="12" height="11" rx="1.5" /><path d="M6.2 2.5v11" /></svg>
    case 'chevron':
      return <svg {...base}><path d="m6 3.5 4.5 4.5L6 12.5" /></svg>
    case 'pin':
      return <svg {...base}><path d="M5 2.5h6l-1 3.6 2 2v.9H4v-.9l2-2z" /><path d="M8 9v4.5" /></svg>
    case 'pinOff':
      return <svg {...base}><path d="M5 2.5h6l-1 3.6 2 2v.9H4v-.9l2-2z" /><path d="M8 9v4.5M2.5 2.5l11 11" /></svg>
    case 'clock':
      return <svg {...base}><circle cx="8" cy="8" r="5.3" /><path d="M8 4.8V8l2.2 1.3" /></svg>
    case 'alarmOff':
      return <svg {...base}><path d="M4.5 4.5A5 5 0 0 0 8 13a5 5 0 0 0 3.5-1.5M2.5 2.5l11 11" /><path d="M8 5v3" /></svg>
    case 'check':
      return <svg {...base}><path d="m4 8.2 2.6 2.6L12 5.2" /></svg>
    case 'undo':
      return <svg {...base}><path d="M5 4 2.5 6.5 5 9" /><path d="M2.8 6.5H9a3.7 3.7 0 0 1 0 7.4H7" /></svg>
    case 'more':
      return <svg {...base}><circle cx="3.5" cy="8" r="1.15" fill="currentColor" stroke="none" /><circle cx="8" cy="8" r="1.15" fill="currentColor" stroke="none" /><circle cx="12.5" cy="8" r="1.15" fill="currentColor" stroke="none" /></svg>
    case 'branch':
      return <svg {...base}><circle cx="4" cy="3" r="1.4" /><circle cx="4" cy="13" r="1.4" /><circle cx="12" cy="6" r="1.4" /><path d="M4 4.4v7.2M5.4 6h4.2a1 1 0 0 1 1 1v.6" /></svg>
    case 'dot':
      return <svg {...base}><circle cx="8" cy="8" r="3" fill="currentColor" stroke="none" /></svg>
    case 'folder':
      return <svg {...base}><path d="M2 4.5h4l1.2 1.6H14v6.4H2z" /></svg>
    case 'settings':
      return <svg {...base}><circle cx="8" cy="8" r="2.1" /><path d="M8 2.2v1.4M8 12.4v1.4M2.2 8h1.4M12.4 8h1.4M3.9 3.9l1 1M11.1 11.1l1 1M12.1 3.9l-1 1M4.9 11.1l-1 1" /></svg>
    case 'puzzle':
      return <svg {...base}><path d="M6 2.8h1.5a1.2 1.2 0 0 1 0 2.4H9v2.3h2.2a1.2 1.2 0 0 1 0 2.4H9V13H5.8V10a1.2 1.2 0 0 0 0-2.4V2.8z" /></svg>
    case 'calendar':
      return <svg {...base}><rect x="2.5" y="3.5" width="11" height="10" rx="1.2" /><path d="M2.5 6.3h11M5.2 2.3v2.4M10.8 2.3v2.4" /></svg>
    case 'x':
      return <svg {...base}><path d="m4.5 4.5 7 7M11.5 4.5l-7 7" /></svg>
    case 'copy':
      return <svg {...base}><rect x="5" y="5" width="7" height="7" rx="1.2" /><path d="M4 11H3.5A1.5 1.5 0 0 1 2 9.5v-6A1.5 1.5 0 0 1 3.5 2h6A1.5 1.5 0 0 1 11 3.5V4" /></svg>
    case 'fork':
      return <svg {...base}><circle cx="4" cy="3" r="1.4" /><circle cx="12" cy="3" r="1.4" /><circle cx="8" cy="13" r="1.4" /><path d="M4 4.4v1.2a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V4.4M8 7.6v4" /></svg>
    case 'pencil':
      return <svg {...base}><path d="m3 13 .5-3 7-7 2.5 2.5-7 7z" /></svg>
    case 'archive':
      return <svg {...base}><rect x="2" y="3" width="12" height="3" rx="0.6" /><path d="M3.5 6v6.4h9V6M6.5 8.5h3" /></svg>
    case 'unarchive':
      return <svg {...base}><rect x="2" y="3" width="12" height="3" rx="0.6" /><path d="M3.5 6v6.4h9V6M8 12V8.2M6.4 9.8 8 8.2l1.6 1.6" /></svg>
    case 'shield':
      return <svg {...base}><path d="M8 2.2 13 4v3.5c0 3-2 5.1-5 6.3-3-1.2-5-3.3-5-6.3V4z" /><path d="M8 6v2.2M8 10.2v.1" /></svg>
    case 'alert':
      return <svg {...base}><path d="M8 2.5 14 13H2z" /><path d="M8 6v3.2M8 11.4v.1" /></svg>
    default:
      return null
  }
}

function FishMark({ size = 22 }) {
  return (
    <svg className="t3s-fish" width={size} height={size * (17.04 / 23.16)} viewBox="0 0 23.16 17.04" aria-hidden="true">
      <path d="M22.9168 1.43018C22.6713 1.31018 22.5658 1.53918 22.4223 1.65519C22.3733 1.69269 22.3318 1.74169 22.2903 1.78669C21.9317 2.1697 21.5127 2.42121 20.9657 2.39121C20.1657 2.34621 19.4827 2.59771 18.8787 3.20973C18.7502 2.45521 18.3236 2.0047 17.6746 1.71569C17.3351 1.56568 16.9916 1.41518 16.7536 1.08867C16.5876 0.856163 16.5421 0.597155 16.4591 0.341647C16.4061 0.187643 16.3536 0.0301382 16.1761 0.00363739C15.9836 -0.0263635 15.9081 0.135141 15.8326 0.270145C15.5306 0.822162 15.4136 1.43018 15.4251 2.0462C15.4516 3.43174 16.0366 4.53527 17.1991 5.3203C17.3311 5.4103 17.3651 5.5003 17.3236 5.63181C17.2441 5.90231 17.1501 6.16482 17.0671 6.43533C17.0141 6.60784 16.9351 6.64584 16.7501 6.57033C16.1121 6.30383 15.5611 5.90931 15.074 5.4328C14.2475 4.63328 13.5 3.75075 12.568 3.05973C12.349 2.89822 12.13 2.74822 11.9034 2.60522C10.9524 1.68169 12.028 0.923165 12.277 0.833162C12.5375 0.739159 12.3675 0.41615 11.5259 0.42015C10.6844 0.42365 9.91439 0.705658 8.93286 1.08117C8.78935 1.13767 8.63835 1.17867 8.48384 1.21267C7.59332 1.04367 6.66829 1.00617 5.70226 1.11517C3.88321 1.31768 2.43016 2.1777 1.36213 3.64575C0.0790928 5.4103 -0.222916 7.41536 0.146595 9.50642C0.535106 11.7105 1.66014 13.535 3.38869 14.9616C5.18125 16.4406 7.24581 17.1657 9.60138 17.0266C11.0319 16.9441 12.6245 16.7526 14.421 15.2321C14.874 15.4576 15.3496 15.5476 16.1381 15.6151C16.7456 15.6716 17.3306 15.5851 17.7836 15.4911C18.4931 15.3411 18.4441 14.6841 18.1876 14.5636C16.1081 13.595 16.5646 13.9891 16.1496 13.67C17.2061 12.42 18.8202 10.1979 19.3182 7.17235C19.3672 6.83834 19.4297 6.36783 19.4222 6.09732C19.4182 5.93231 19.4562 5.86831 19.6447 5.84931C20.1657 5.78931 20.6712 5.64681 21.1357 5.3913C22.4833 4.65528 23.0268 3.44624 23.1548 1.9972C23.1738 1.77569 23.1508 1.54668 22.9168 1.43018ZM11.1749 14.4736C9.15936 12.889 8.18184 12.3675 7.77832 12.39C7.40081 12.4125 7.46881 12.8445 7.55182 13.126C7.63882 13.404 7.75182 13.5955 7.91033 13.8396C8.01983 14.0011 8.09533 14.2411 7.80083 14.4216C7.15181 14.8231 6.02327 14.2866 5.97027 14.2601C4.65673 13.4865 3.5587 12.4655 2.78467 11.069C2.03715 9.72493 1.60314 8.28289 1.53164 6.74384C1.51264 6.37233 1.62214 6.24082 1.99215 6.17332C2.47916 6.08332 2.98118 6.06432 3.46769 6.13582C5.52476 6.43633 7.27581 7.35586 8.74385 8.8129C9.58188 9.64243 10.2159 10.634 10.8689 11.6025C11.5634 12.631 12.3105 13.611 13.262 14.4146C13.598 14.6961 13.866 14.9101 14.1225 15.0681C13.349 15.1546 12.058 15.1731 11.1749 14.4746L11.1749 14.4736ZM12.141 8.25988C12.141 8.09488 12.273 7.96338 12.439 7.96338C12.4765 7.96338 12.5105 7.97088 12.541 7.98188C12.5825 7.99688 12.6205 8.01938 12.6505 8.05338C12.7035 8.10588 12.7335 8.18088 12.7335 8.25988C12.7335 8.42489 12.6015 8.55639 12.4355 8.55639C12.2695 8.55639 12.141 8.42489 12.141 8.25988ZM15.1415 9.79893C14.949 9.87793 14.7565 9.94544 14.5715 9.95294C14.2845 9.96794 13.9715 9.85143 13.8015 9.70893C13.5375 9.48742 13.3485 9.36342 13.2695 8.97691C13.2355 8.8119 13.2545 8.55639 13.2845 8.40989C13.3525 8.09438 13.277 7.89187 13.0545 7.70787C12.8735 7.55786 12.643 7.51636 12.39 7.51636C12.2955 7.51636 12.209 7.47486 12.1445 7.44136C12.039 7.38886 11.9519 7.25735 12.035 7.09585C12.0615 7.04335 12.19 6.91584 12.22 6.89334C12.5635 6.69784 12.9595 6.76184 13.326 6.90834C13.6655 7.04735 13.9225 7.30236 14.292 7.66287C14.6695 8.09838 14.7375 8.21838 14.9525 8.54539C15.1225 8.8009 15.277 9.06341 15.3831 9.36392C15.4471 9.55142 15.3641 9.70493 15.1415 9.79893Z" fill="currentColor" />
    </svg>
  )
}

function DshBrand() {
  return (
    <>
      <FishMark />
      <span className="t3s-brand-name">deepseek</span>
      <span className="t3s-brand-badge">HARNESS</span>
    </>
  )
}

export function DshNativeIcon({ name, size = 16 }) {
  const base = {
    width: size,
    height: size,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.3,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: 'false',
  }
  if (name === 'plugin') {
    return (
      <svg {...base} viewBox="0 0 16 16">
        <path d="M7.84457 5.06199C11.6605 4.93876 14.7962 6.14848 14.8484 7.76397C14.8875 8.97461 13.1838 10.0696 10.7215 10.5942" />
        <path d="M5.12742 8.07731C5.00419 4.26138 6.21391 1.12568 7.8294 1.07351C9.04004 1.03441 10.135 2.73808 10.6596 5.20037" />
        <path d="M8.02457 10.6802C4.20865 10.8034 1.07294 9.5937 1.02077 7.97821C0.981678 6.76758 2.68535 5.67262 5.14763 5.14798" />
        <path d="M10.7476 7.89535C10.8708 11.7113 9.66109 14.847 8.0456 14.8991C6.83496 14.9382 5.74 13.2346 5.21536 10.7723" />
      </svg>
    )
  }
  if (name === 'alarm') {
    return (
      <svg {...base} viewBox="0 0 17 17">
        <path d="M4.09372 11.9895L3.11865 14.0387" />
        <path d="M12.1392 11.9895L13.1143 14.0387" />
        <path d="M8.11646 4.78442V8.03442L10.6165 9.53442" />
        <path d="M8.11646 13.4094C11.154 13.4094 13.6165 10.947 13.6165 7.90942C13.6165 4.87186 11.154 2.40942 8.11646 2.40942C5.07889 2.40942 2.61646 4.87186 2.61646 7.90942C2.61646 10.947 5.07889 13.4094 8.11646 13.4094Z" />
        <path d="M1.75952 4.74323C2.30657 3.65639 3.12646 2.73047 4.12926 2.05542" />
        <path d="M14.3345 4.74323C13.7874 3.65639 12.9675 2.73047 11.9647 2.05542" />
      </svg>
    )
  }
  if (name === 'user') {
    return (
      <svg {...base} viewBox="0 0 16 16">
        <circle cx="8" cy="5.2" r="2.6" />
        <path d="M3.2 13.2c.5-2.5 2.3-3.8 4.8-3.8s4.3 1.3 4.8 3.8" />
      </svg>
    )
  }
  if (name === 'settings') {
    return (
      <svg {...base} viewBox="0 0 16 16">
        <path d="M8 9.75012C8.9665 9.75012 9.75 8.96662 9.75 8.00012C9.75 7.03362 8.9665 6.25012 8 6.25012C7.0335 6.25012 6.25 7.03362 6.25 8.00012C6.25 8.96662 7.0335 9.75012 8 9.75012Z" />
        <path d="M13.0107 7.79377C12.9505 7.89401 12.9205 7.94413 12.9205 7.99951C12.9205 8.0549 12.9505 8.10502 13.0106 8.20528L13.9849 9.83006C14.045 9.93029 14.0751 9.9804 14.0751 10.0358C14.0751 10.0911 14.045 10.1413 13.9849 10.2415L13.0037 11.8777C12.9468 11.9726 12.9184 12.0201 12.8725 12.0461C12.8267 12.072 12.7713 12.072 12.6607 12.072H10.6704C10.5598 12.072 10.5045 12.072 10.4586 12.098C10.4128 12.1239 10.3843 12.1714 10.3274 12.2662L9.33825 13.9142C9.28133 14.009 9.25287 14.0564 9.20703 14.0823C9.16118 14.1083 9.10588 14.1083 8.99529 14.1083H7.00486C6.89426 14.1083 6.83896 14.1083 6.79312 14.0823C6.74727 14.0564 6.71881 14.009 6.6619 13.9142L5.67273 12.2662C5.61581 12.1714 5.58735 12.1239 5.54151 12.098C5.49566 12.072 5.44036 12.072 5.32977 12.072H3.33945C3.2288 12.072 3.17347 12.072 3.12761 12.0461C3.08176 12.0201 3.0533 11.9726 2.9964 11.8777L2.0152 10.2415C1.9551 10.1413 1.92505 10.0911 1.92505 10.0358C1.92505 9.9804 1.9551 9.93029 2.0152 9.83006L2.98951 8.20528C3.04963 8.10502 3.07969 8.0549 3.07969 7.99951C3.07968 7.94413 3.04961 7.89401 2.98946 7.79377L2.01529 6.17011C1.95514 6.06987 1.92507 6.01975 1.92507 5.96437C1.92506 5.90899 1.95512 5.85886 2.01524 5.7586L2.9964 4.1224C3.0533 4.0275 3.08176 3.98005 3.12761 3.95408C3.17347 3.92811 3.2288 3.92811 3.33945 3.92811H5.32977C5.44036 3.92811 5.49566 3.92811 5.54151 3.90216C5.58735 3.87621 5.61581 3.82879 5.67273 3.73397L6.6619 2.08599C6.71881 1.99116 6.74727 1.94375 6.79312 1.9178C6.83896 1.89185 6.89426 1.89185 7.00486 1.89185H8.99529C9.10588 1.89185 9.16118 1.89185 9.20703 1.9178C9.25287 1.94375 9.28133 1.99116 9.33825 2.08599L10.3274 3.73397C10.3843 3.82879 10.4128 3.87621 10.4586 3.90216C10.5045 3.92811 10.5598 3.92811 10.6704 3.92811H12.6607C12.7713 3.92811 12.8267 3.92811 12.8725 3.95408C12.9184 3.98005 12.9468 4.0275 13.0037 4.1224L13.9849 5.7586C14.045 5.85886 14.0751 5.90899 14.0751 5.96437C14.0751 6.01975 14.045 6.06987 13.9849 6.17011L13.0107 7.79377Z" />
      </svg>
    )
  }
  if (name === 'projectAdd') {
    return (
      <svg {...base} viewBox="0 0 16 16">
        <path fill="currentColor" d="M5.54492 2.06738C5.91034 2.06754 6.26318 2.20149 6.53711 2.44336L7.94043 3.68164V4.7998C7.71462 4.74105 7.50367 4.63139 7.32617 4.47461L5.87598 3.19238C5.78477 3.11185 5.66658 3.06754 5.54492 3.06738H2.94922C2.67322 3.06738 2.44946 3.29145 2.44922 3.56738V12.4326C2.44927 12.7087 2.67311 12.9326 2.94922 12.9326H12.9326C13.2086 12.9325 13.4326 12.7086 13.4326 12.4326V8.53613H14.4326V12.4326C14.4326 13.2609 13.7609 13.9325 12.9326 13.9326H2.94922C2.12083 13.9326 1.44927 13.261 1.44922 12.4326V3.56738C1.44946 2.73916 2.12094 2.06738 2.94922 2.06738H5.54492Z" />
        <path d="M9.75977 4.50208H14.5509" />
        <path d="M12.1492 6.89758L12.1492 2.10642" />
      </svg>
    )
  }
  return null
}

function ProjectBadge({ title }) {
  return (
    <span
      className="t3s-badge"
      style={{ background: 'hsl(' + projectHue(title) + ' 42% 32%)' }}
      aria-hidden="true"
    >
      {projectLetters(title)}
    </span>
  )
}

function Highlighted({ text, query }) {
  const parts = highlightParts(text, query)
  return <>{parts.map((part, index) => part.match
    ? <mark className="t3s-mark" key={index}>{part.text}</mark>
    : <span key={index}>{part.text}</span>)}</>
}

function StatusPill({ row, tr, now, language }) {
  if (row.category === 'working') {
    if (row.pending?.kind === 'approval') {
      return <span className="t3s-status" data-tone="approval"><Icon name="shield" className="t3s-status-icon" size={12} />{tr('pendingApproval')}</span>
    }
    if (row.pending?.kind === 'plan-review') {
      return <span className="t3s-status" data-tone="input"><Icon name="alert" className="t3s-status-icon" size={12} />{tr('pendingPlan')}</span>
    }
    if (row.pending?.kind === 'question') {
      return <span className="t3s-status" data-tone="input"><Icon name="alert" className="t3s-status-icon" size={12} />{tr('pendingQuestion')}</span>
    }
    return <span className="t3s-status" data-tone="working"><span className="t3s-dot" />{tr('working')}</span>
  }
  if (row.unread) {
    return <span className="t3s-status" data-tone="done"><Icon name="check" className="t3s-status-icon" size={12} />{tr('done')}</span>
  }
  return <span className="t3s-status">{relativeTime(row.updatedAt, now, tr, language)}</span>
}

function useGitInfo(row, inspectGit) {
  const [git, setGit] = useState(null)
  const sessionId = row?.id
  const cwd = row?.session?.cwd
  useEffect(() => {
    let active = true
    if (typeof inspectGit !== 'function' || typeof cwd !== 'string' || cwd === '') {
      setGit(null)
      return () => { active = false }
    }
    Promise.resolve(inspectGit(sessionId, cwd))
      .then(value => { if (active) setGit(value) })
      .catch(() => { if (active) setGit(null) })
    return () => { active = false }
  }, [inspectGit, sessionId, cwd])
  return git
}

function DragGhost({ row, kind, width, inspectGit, tr, now, language }) {
  const title = titleOf(row, tr)
  const project = projectName(row, tr)
  const git = useGitInfo(row, inspectGit)
  const meta = row.archived ? tr('archived') : (git?.isGit ? (git.branch || tr('gitRepository')) : (shortPath(row.session?.cwd) || tr('local')))
  if (kind === 'snoozed' || kind === 'settled') {
    return (
      <div className="t3s-drag-ghost" style={{ width }}>
        <div className="t3s-slim t3s-drag-card">
          <ProjectBadge title={project} />
          <span className="t3s-slim-title">{title}</span>
          <span className="t3s-slim-time">{row.category === 'snoozed' ? formatWake(row.snoozedUntil, tr, language) : relativeTime(row.updatedAt, now, tr, language)}</span>
        </div>
      </div>
    )
  }
  return (
    <div className="t3s-drag-ghost" style={{ width }}>
      <div className="t3s-thread t3s-drag-card" data-active="true">
        <div className="t3s-thread-top">
          <ProjectBadge title={project} />
          <span className="t3s-project">{project}</span>
          {row.pinned ? <span className="t3s-pin"><Icon name="pin" size={12} /></span> : null}
          <StatusPill row={row} tr={tr} now={now} language={language} />
        </div>
        <span className="t3s-title">{title}</span>
        <div className="t3s-meta" title={git?.isGit ? [git.branch, git.worktree ? tr('worktree') : null, git.root].filter(Boolean).join(' · ') : meta}><Icon name={git?.isGit ? 'branch' : 'folder'} size={12} /><span>{meta}</span>{git?.worktree ? <span className="t3s-meta-tag">{tr('worktree')}</span> : null}</div>
      </div>
    </div>
  )
}

function SnoozeMenuItems({ row, onSnooze, tr, now }) {
  const presets = [
    { key: 'snoozeHour', until: now + 60 * 60 * 1000 },
    { key: 'snoozeFourHours', until: now + 4 * 60 * 60 * 1000 },
    { key: 'snoozeTomorrow', until: (() => { const d = new Date(now + 86400000); d.setHours(9, 0, 0, 0); return d.getTime() })() },
    { key: 'snoozeWeek', until: now + 7 * 86400000 },
  ]
  return (
    <>
      <div className="t3s-menu-title">{tr('snooze')}</div>
      {presets.map(preset => (
        <button
          key={preset.key}
          type="button"
          className="t3s-menu-item"
          onClick={() => onSnooze(row.id, preset.until)}
        >
          <Icon name="clock" size={13} />
          {tr(preset.key)}
        </button>
      ))}
      {row.manual === 'snoozed' ? (
        <button type="button" className="t3s-menu-item" onClick={() => onSnooze(row.id, null)}>
          <Icon name="alarmOff" size={13} />
          {tr('wakeNow')}
        </button>
      ) : null}
    </>
  )
}

function ThreadMenu({ row, onStatus, onSnooze, onPin, onSettle, onArchive, onRename, onFork, onCopy, canPin, canArchive, canRename, tr, now, language }) {
  return (
    <div className="t3s-menu" data-t3s-menu="true" onClick={event => event.stopPropagation()}>
      <div className="t3s-menu-title">{tr('status')}</div>
      <button type="button" className="t3s-menu-item" onClick={() => onStatus(row.id, 'normal')}>
        <Icon name="dot" size={13} />{tr('normal')}
      </button>
      <button type="button" className="t3s-menu-item" disabled={row.category !== 'working'} onClick={() => onStatus(row.id, 'normal')}>
        <Icon name="dot" size={13} />{tr('workingAuto')}
      </button>
      <button type="button" className="t3s-menu-item" onClick={() => onStatus(row.id, 'settled')}>
        <Icon name="check" size={13} />{tr('settled')}
      </button>
      <div className="t3s-menu-sep" />
      <SnoozeMenuItems row={row} onSnooze={onSnooze} tr={tr} now={now} />
      <div className="t3s-menu-sep" />
      {canPin ? <button type="button" className="t3s-menu-item" onClick={() => onPin(row)}><Icon name={row.pinned ? 'pinOff' : 'pin'} size={13} />{tr(row.pinned ? 'unpin' : 'pin')}</button> : null}
      {canRename ? <button type="button" className="t3s-menu-item" onClick={() => onRename(row)}><Icon name="pencil" size={13} />{tr('rename')}</button> : null}
      {!row.session.blank ? <button type="button" className="t3s-menu-item" onClick={() => onFork(row)}><Icon name="fork" size={13} />{tr('fork')}</button> : null}
      {!row.session.blank ? <button type="button" className="t3s-menu-item" onClick={() => onCopy(row)}><Icon name="copy" size={13} />{tr('copyId')}</button> : null}
      {canArchive ? <><div className="t3s-menu-sep" /><button type="button" className="t3s-menu-item" data-danger={row.archived ? undefined : 'true'} onClick={() => onArchive(row)}><Icon name={row.archived ? 'unarchive' : 'archive'} size={13} />{tr(row.archived ? 'unarchive' : 'archive')}</button></> : null}
    </div>
  )
}

function ThreadRow({ row, kind, current, menuOpen, snoozeOpen, renaming, renameDraft, dragging, dropBefore, onOpen, onMenu, onSnoozeMenu, onContextMenu, onStatus, onSnooze, onPin, onSettle, onArchive, onRename, onRenameDraft, onRenameSubmit, onRenameCancel, onFork, onCopy, onPointerDown, useSessionAccess, inspectGit, tr, now, language }) {
  const canPin = useSessionAccess(row.id, row.pinned ? 'workspace/unpinSession' : 'workspace/pinSession')
  const canArchive = useSessionAccess(row.id, row.archived ? 'workspace/unarchiveSession' : 'workspace/archiveSession')
  const canRename = useSessionAccess(row.id, 'session/rename')
  const title = titleOf(row, tr)
  const project = projectName(row, tr)
  const wake = row.category === 'snoozed' ? formatWake(row.snoozedUntil, tr, language) : null
  const git = useGitInfo(row, inspectGit)
  const meta = row.archived ? tr('archived') : (git?.isGit ? (git.branch || tr('gitRepository')) : (shortPath(row.session?.cwd) || tr('local')))
  return (
    <div
      className="t3s-thread"
      data-active={current}
      data-menu={menuOpen || snoozeOpen}
      data-recede={row.category === 'settled' || row.unread}
      data-session-id={row.id}
      data-drag-kind={kind}
      data-dragging={dragging}
      data-drop={dropBefore === true ? 'before' : dropBefore === false ? 'after' : undefined}
      onClick={() => onOpen(row)}
      onContextMenu={(event) => { event.preventDefault(); if (!row.session.blank) onContextMenu(row) }}
      onMouseDown={event => onPointerDown(row, kind, event)}
    >
      <div className="t3s-thread-top">
        <ProjectBadge title={project} />
        <span className="t3s-project">{project}</span>
        {row.pinned ? <span className="t3s-pin" title={tr('pinned')}><Icon name="pin" size={12} /></span> : null}
        <StatusPill row={row} tr={tr} now={now} language={language} />
        {!row.session.blank ? <div className="t3s-actions" onClick={event => event.stopPropagation()}>
          <button type="button" className="t3s-actionbtn" aria-label={tr('snooze')} title={tr('snooze')} onClick={() => onSnoozeMenu(row)}><Icon name="clock" size={14} /></button>
          <button type="button" className="t3s-actionbtn" aria-label={tr('settle')} title={tr('settle')} onClick={() => onSettle(row)}><Icon name="check" size={14} /></button>
          {canPin ? <button type="button" className="t3s-actionbtn" aria-label={tr(row.pinned ? 'unpin' : 'pin')} title={tr(row.pinned ? 'unpin' : 'pin')} onClick={() => onPin(row)}><Icon name={row.pinned ? 'pinOff' : 'pin'} size={14} /></button> : null}
          <button type="button" className="t3s-actionbtn" aria-label={tr('rowMenu')} title={tr('rowMenu')} onClick={() => onMenu(row)}><Icon name="more" size={14} /></button>
        </div> : null}
      </div>
      {renaming ? (
        <div className="t3s-rename">
          <input
            className="t3s-rename-input"
            value={renameDraft}
            autoFocus
            aria-label={tr('renamePlaceholder')}
            onFocus={event => event.currentTarget.select()}
            onChange={event => onRenameDraft(event.target.value)}
            onClick={event => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key === 'Enter') { event.preventDefault(); onRenameSubmit() }
              else if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onRenameCancel() }
            }}
          />
          <button type="button" className="t3s-actionbtn" aria-label={tr('save')} onClick={event => { event.stopPropagation(); onRenameSubmit() }}><Icon name="check" size={13} /></button>
          <button type="button" className="t3s-actionbtn" aria-label={tr('cancel')} onClick={event => { event.stopPropagation(); onRenameCancel() }}><Icon name="x" size={13} /></button>
        </div>
      ) : (
        <span className="t3s-title">{title}</span>
      )}
      <div className="t3s-meta" title={git?.isGit ? [git.branch, git.worktree ? tr('worktree') : null, git.root].filter(Boolean).join(' · ') : meta}>
        <Icon name={git?.isGit ? 'branch' : 'folder'} size={12} />
        <span>{meta}</span>
        {git?.worktree ? <span className="t3s-meta-tag">{tr('worktree')}</span> : null}
        {wake ? <><span>·</span><span>{wake}</span></> : null}
        {row.childRunning > 0 ? <><span>·</span><span>{tr('runningChild', { n: row.childRunning })}</span></> : null}
      </div>
      {menuOpen && !row.session.blank ? <ThreadMenu row={row} onStatus={onStatus} onSnooze={onSnooze} onPin={onPin} onSettle={onSettle} onArchive={onArchive} onRename={onRename} onFork={onFork} onCopy={onCopy} canPin={canPin} canArchive={canArchive} canRename={canRename} tr={tr} now={now} language={language} /> : null}
      {snoozeOpen && !row.session.blank ? <div className="t3s-menu" data-t3s-menu="true" onClick={event => event.stopPropagation()}><SnoozeMenuItems row={row} onSnooze={onSnooze} tr={tr} now={now} /></div> : null}
    </div>
  )
}

function SlimRow({ row, kind, current, menuOpen, dragging, dropBefore, onOpen, onMenu, onContextMenu, onStatus, onSnooze, onUnsettle, onUnarchive, onPin, onArchive, onRename, onFork, onCopy, onPointerDown, useSessionAccess, tr, now, language }) {
  const canPin = useSessionAccess(row.id, row.pinned ? 'workspace/unpinSession' : 'workspace/pinSession')
  const canArchive = useSessionAccess(row.id, row.archived ? 'workspace/unarchiveSession' : 'workspace/archiveSession')
  const canRename = useSessionAccess(row.id, 'session/rename')
  const title = titleOf(row, tr)
  const time = row.category === 'snoozed'
    ? formatWake(row.snoozedUntil, tr, language)
    : relativeTime(row.updatedAt, now, tr, language)
  return (
    <div
      className="t3s-slim"
      data-active={current}
      data-session-id={row.id}
      data-drag-kind={kind}
      data-dragging={dragging}
      data-drop={dropBefore === true ? 'before' : dropBefore === false ? 'after' : undefined}
      onClick={() => onOpen(row)}
      onContextMenu={(event) => { event.preventDefault(); onContextMenu(row) }}
      onMouseDown={event => onPointerDown(row, kind, event)}
    >
      <ProjectBadge title={projectName(row, tr)} />
      <span className="t3s-slim-title">{title}</span>
      <span className="t3s-slim-time">{time}</span>
      <button
        type="button"
        className="t3s-slim-undo"
        aria-label={tr(row.category === 'snoozed' ? 'wakeNow' : 'unsettle')}
        title={tr(row.category === 'snoozed' ? 'wakeNow' : 'unsettle')}
        onClick={(event) => {
          event.stopPropagation()
          if (row.category === 'snoozed') onSnooze(row.id, null)
          else onUnsettle(row)
        }}
      >
        <Icon name={row.category === 'snoozed' ? 'alarmOff' : 'undo'} size={13} />
      </button>
      {menuOpen ? <ThreadMenu row={row} onStatus={onStatus} onSnooze={onSnooze} onPin={onPin} onSettle={onUnsettle} onArchive={onArchive} onRename={onRename} onFork={onFork} onCopy={onCopy} canPin={canPin} canArchive={canArchive} canRename={canRename} tr={tr} now={now} language={language} /> : null}
    </div>
  )
}

function SearchResultRow({ row, current, query, onOpen, tr, now, language }) {
  const title = titleOf(row, tr)
  const meta = projectName(row, tr) + ' · ' + (row.archived ? tr('archived') : tr('local'))
  return (
    <button type="button" className="t3s-search-result" data-active={current} onClick={() => onOpen(row)}>
      <span className="t3s-search-result-top">
        <ProjectBadge title={projectName(row, tr)} />
        <span className="t3s-search-result-title"><Highlighted text={title} query={query} /></span>
        <span className="t3s-slim-time">{row.pendingKey ? tr(row.pendingKey) : relativeTime(row.updatedAt, now, tr, language)}</span>
      </span>
      <span className="t3s-search-result-meta">
        {meta}
        {row.snippet ? <span> · <Highlighted text={row.snippet} query={query} /></span> : null}
      </span>
    </button>
  )
}

function Section({ kind, label, rows, expanded, onToggle, first, render, tr }) {
  if (rows.length === 0 && kind !== 'settled') return null
  return (
    <section className="t3s-section" data-section={kind} data-first={first}>
      <button
        type="button"
        className="t3s-section-head"
        aria-expanded={expanded}
        aria-label={tr(expanded ? 'collapseShelf' : 'expandShelf', { name: label })}
        onClick={onToggle}
      >
        <Icon name="chevron" className="t3s-chev" data-open={expanded} size={12} />
        <span className="t3s-section-title">{label}</span>
        <span className="t3s-section-count">{rows.length}</span>
      </button>
      {expanded ? rows.map(row => render(row)) : null}
    </section>
  )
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
  t,
}) {
  const list = useSessions(state => state)
  const statuses = useSessionStatus(state => state)
  const workspaceSnapshot = useWorkspaces(state => state)
  const panelActive = usePanelInfo(info => info.activePanelId !== null)
  const [stored, updateStored] = useStoredState()
  const [order, updateOrder] = useStoredOrder()
  const [dragState, setDragState] = useState(null)
  const [dropTarget, setDropTarget] = useState(null)
  const suppressClickRef = useRef(false)
  const pointerDragRef = useRef(null)
  const reorderRef = useRef(null)
  const listRef = useRef(null)
  const ghostRef = useRef(null)
  const pendingFlipRef = useRef(null)
  const flipDragIdRef = useRef(null)
  const [shelves, setShelves] = useState(readShelves)
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState(null)
  const [scopeOpen, setScopeOpen] = useState(false)
  const [remote, setRemote] = useState({ query: '', items: [], status: 'idle' })
  const [openMenuId, setOpenMenuId] = useState(null)
  const [snoozeOpenId, setSnoozeOpenId] = useState(null)
  const [renamingId, setRenamingId] = useState(null)
  const [renameDraft, setRenameDraft] = useState('')
  const [notice, setNotice] = useState(null)
  const [adding, setAdding] = useState(false)
  const [profile, setProfile] = useState(null)
  const [now, setNow] = useState(() => Date.now())
  const searchInputRef = useRef(null)
  const tr = useTranslate(t)

  useEffect(() => {
    let active = true
    const applyProfile = (value) => { if (active) setProfile(value) }
    Promise.resolve(actions.getAccountProfile?.()).then(applyProfile).catch(() => {})
    const onChange = () => {
      Promise.resolve(actions.refreshAccountProfile?.()).then(applyProfile).catch(() => {})
    }
    window.addEventListener('dsh-t3-account-change', onChange)
    return () => {
      active = false
      window.removeEventListener('dsh-t3-account-change', onChange)
    }
  }, [actions.getAccountProfile, actions.refreshAccountProfile])

  const language = (typeof document !== 'undefined' && document.documentElement.lang)
    || (typeof navigator !== 'undefined' && navigator.language)
    || 'en'

  const currentId = useMemo(() => {
    if (panelActive) return undefined
    for (const session of Object.values(list.byId ?? {})) {
      if ((session?.retainedBy?.mainView ?? 0) > 0) return session.id
    }
    return undefined
  }, [list, panelActive])

  const model = useMemo(() => buildModel({
    list,
    workspaces: workspaceSnapshot,
    statuses,
    state: stored,
    currentId,
    panelActive,
    now,
  }), [list, workspaceSnapshot, statuses, stored, currentId, panelActive, now])

  const scopedRows = useMemo(() => {
    if (scope === null) return model.rows
    return model.rows.filter(row => row.workspaceId === scope)
  }, [model.rows, scope])

  const activeRows = useMemo(() => {
    const sorted = scopedRows
      .filter(row => row.category === 'normal')
      .sort((left, right) => {
        const leftBlank = left.session?.blank === true && left.id === model.currentId
        const rightBlank = right.session?.blank === true && right.id === model.currentId
        if (leftBlank !== rightBlank) return leftBlank ? -1 : 1
        if (left.pinned !== right.pinned) return left.pinned ? -1 : 1
        return right.updatedAt - left.updatedAt
      })
    const ordered = applyOrder(sorted, order.normal)
    const blankIndex = ordered.findIndex(row => row.session?.blank === true && row.id === model.currentId)
    if (blankIndex > 0) {
      const blank = ordered[blankIndex]
      return [blank, ...ordered.slice(0, blankIndex), ...ordered.slice(blankIndex + 1)]
    }
    return ordered
  }, [scopedRows, model.currentId, order.normal])
  const workingRows = useMemo(() => applyOrder(scopedRows.filter(row => row.category === 'working'), order.working), [scopedRows, order.working])
  const snoozedRows = useMemo(() => applyOrder(scopedRows.filter(row => row.category === 'snoozed'), order.snoozed), [scopedRows, order.snoozed])
  const settledRows = useMemo(() => applyOrder(scopedRows.filter(row => row.category === 'settled'), order.settled), [scopedRows, order.settled])
  useLayoutEffect(() => {
    const ghost = ghostRef.current
    if (dragState !== null && ghost !== null) {
      ghost.style.left = dragState.left + 'px'
      ghost.style.top = dragState.top + 'px'
    }
  }, [dragState])

  useLayoutEffect(() => {
    const previous = pendingFlipRef.current
    if (previous === null) return
    pendingFlipRef.current = null
    const draggedId = flipDragIdRef.current
    flipDragIdRef.current = null
    for (const element of document.querySelectorAll('.t3s-list [data-session-id]')) {
      const id = element.getAttribute('data-session-id')
      if (id === null || id === draggedId) continue
      const before = previous.get(id)
      if (before === undefined) continue
      const after = element.getBoundingClientRect()
      const delta = before.top - after.top
      if (Math.abs(delta) < 1) continue
      if (typeof element.animate !== 'function') continue
      element.animate(
        [{ transform: 'translateY(' + delta + 'px)' }, { transform: 'translateY(0)' }],
        { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' },
      )
    }
  }, [activeRows, workingRows, snoozedRows, settledRows])

  const normalizedQuery = query.trim()
  const remoteItems = remote.query === normalizedQuery ? remote.items : []
  const searchResults = useMemo(() => searchRows(scopedRows, normalizedQuery, remoteItems), [scopedRows, normalizedQuery, remoteItems])
  const isSearching = normalizedQuery !== ''

  const showNotice = useCallback((tone, text) => setNotice({ tone, text }), [])

  useEffect(() => {
    if (notice === null) return undefined
    const timer = window.setTimeout(() => setNotice(null), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!searchOpen) return undefined
    const frame = window.requestAnimationFrame(() => searchInputRef.current?.focus())
    return () => window.cancelAnimationFrame(frame)
  }, [searchOpen])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') {
        if (openMenuId !== null) setOpenMenuId(null)
        else if (snoozeOpenId !== null) setSnoozeOpenId(null)
        else if (renamingId !== null) setRenamingId(null)
        else if (scopeOpen) setScopeOpen(false)
        else if (searchOpen) { if (query !== '') setQuery(''); else setSearchOpen(false) }
        return
      }
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openMenuId, snoozeOpenId, renamingId, scopeOpen, searchOpen, query])

  useEffect(() => {
    if (openMenuId === null && snoozeOpenId === null && !scopeOpen) return undefined
    const onPointerDown = (event) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest('[data-t3s-menu]') !== null) return
      if (target.closest('[data-t3s-action]') !== null) return
      setOpenMenuId(null)
      setSnoozeOpenId(null)
      setScopeOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => document.removeEventListener('pointerdown', onPointerDown, true)
  }, [openMenuId, snoozeOpenId, scopeOpen])

  useEffect(() => {
    const ids = []
    for (const [id, entry] of Object.entries(stored.statuses)) {
      if (entry.state === 'snoozed' && Number.isFinite(entry.until) && entry.until <= now) ids.push(id)
      if (entry.state !== 'settled') continue
      const status = statuses.get(id)
      if (status?.running === true || status?.pendingInteraction !== undefined) ids.push(id)
    }
    if (ids.length === 0) return
    updateStored((previous) => {
      for (const id of ids) delete previous.statuses[id]
      return previous
    })
  }, [stored.statuses, statuses, now, updateStored])

  useEffect(() => {
    const q = query.trim()
    if (q === '') {
      setRemote({ query: '', items: [], status: 'idle' })
      return undefined
    }
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setRemote({ query: q, items: [], status: 'loading' })
      try {
        const value = await actions.searchSessions(q, controller.signal)
        if (controller.signal.aborted) return
        setRemote({ query: q, items: Array.isArray(value?.items) ? value.items : [], status: 'ready' })
      } catch {
        if (controller.signal.aborted) return
        setRemote({ query: q, items: [], status: 'error' })
      }
    }, 250)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query, actions])

  const changeStatus = useCallback((id, next, until) => {
    updateStored((previous) => {
      if (next === 'normal') delete previous.statuses[id]
      else previous.statuses[id] = {
        state: next,
        at: Date.now(),
        ...Number.isFinite(until) ? { until } : {},
      }
      return previous
    })
    setOpenMenuId(null)
    setSnoozeOpenId(null)
  }, [updateStored])

  const snooze = useCallback((id, until) => {
    if (until === null) changeStatus(id, 'normal')
    else changeStatus(id, 'snoozed', until)
  }, [changeStatus])

  const settle = useCallback((row) => {
    if (row.category === 'settled') changeStatus(row.id, 'normal')
    else changeStatus(row.id, 'settled')
  }, [changeStatus])

  const runAction = useCallback(async (operation, successText) => {
    try {
      await operation()
      if (successText !== undefined) showNotice('success', successText)
    } catch (error) {
      showNotice('error', errorText(error, tr))
    }
  }, [showNotice, tr])

  const openRow = useCallback((row) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    if (row.archived) {
      showNotice('info', tr('archivedHint'))
      setOpenMenuId(row.id)
      return
    }
    setOpenMenuId(null)
    setSnoozeOpenId(null)
    actions.open(row.id)
  }, [actions, showNotice, tr])

  const reorderRows = useCallback((kind, draggedId, targetId, before) => {
    if (!ORDER_KEYS.includes(kind) || draggedId === targetId) return
    const categoryRows = kind === 'normal'
      ? model.rows.filter(row => row.category === 'normal')
      : model[kind]
    const currentIds = categoryRows.map(row => row.id)
    const currentSet = new Set(currentIds)
    updateOrder((previous) => {
      const base = previous[kind].filter(id => currentSet.has(id))
      for (const id of currentIds) {
        if (!base.includes(id)) base.push(id)
      }
      const from = base.indexOf(draggedId)
      if (from < 0) return previous
      base.splice(from, 1)
      const target = base.indexOf(targetId)
      if (target < 0) return previous
      base.splice(target + (before ? 0 : 1), 0, draggedId)
      return { ...previous, [kind]: base }
    })
  }, [model, updateOrder])

  reorderRef.current = reorderRows

  const beginPointerDrag = useCallback((row, kind, event) => {
    if (event.button !== 0) return
    const target = event.target
    if (target instanceof Element && target.closest('button,input,a,textarea') !== null) return
    if (row.session?.blank === true) return
    const rect = event.currentTarget.getBoundingClientRect()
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
      active: false,
    }
  }, [])

  useEffect(() => {
    const clearDrag = () => {
      pointerDragRef.current = null
      setDragState(null)
      setDropTarget(null)
      document.body.style.userSelect = ''
      document.body.classList.remove('t3s-is-dragging')
      window.setTimeout(() => { suppressClickRef.current = false }, 0)
    }

    const onPointerMove = (event) => {
      const pending = pointerDragRef.current
      if (pending === null) return
      if (!pending.active) {
        if (Math.hypot(event.clientX - pending.startX, event.clientY - pending.startY) < 5) return
        pending.active = true
        suppressClickRef.current = true
        setDragState({
          id: pending.id,
          kind: pending.kind,
          row: pending.row,
          width: pending.width,
          left: event.clientX - pending.offsetX,
          top: event.clientY - pending.offsetY,
        })
        document.body.style.userSelect = 'none'
        document.body.classList.add('t3s-is-dragging')
      }
      event.preventDefault()
      if (ghostRef.current !== null) {
        ghostRef.current.style.left = (event.clientX - pending.offsetX) + 'px'
        ghostRef.current.style.top = (event.clientY - pending.offsetY) + 'px'
      }
      const list = listRef.current
      if (list !== null) {
        const bounds = list.getBoundingClientRect()
        if (event.clientY < bounds.top + 48) list.scrollTop -= 10
        else if (event.clientY > bounds.bottom - 48) list.scrollTop += 10
      }
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-session-id]')
      if (!(target instanceof Element)) {
        setDropTarget(null)
        return
      }
      const targetId = target.getAttribute('data-session-id')
      const targetKind = target.getAttribute('data-drag-kind')
      if (targetId === null || targetId === pending.id || targetKind !== pending.kind) {
        setDropTarget(null)
        return
      }
      const rect = target.getBoundingClientRect()
      const before = event.clientY < rect.top + rect.height / 2
      setDropTarget(previous => (
        previous !== null && previous.id === targetId && previous.kind === targetKind && previous.before === before
          ? previous
          : { id: targetId, kind: targetKind, before }
      ))
    }

    const onPointerUp = (event) => {
      const pending = pointerDragRef.current
      if (pending === null) return
      if (pending.active) {
        event.preventDefault()
        const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-session-id]')
        if (target instanceof Element) {
          const targetId = target.getAttribute('data-session-id')
          const targetKind = target.getAttribute('data-drag-kind')
          if (targetId !== null && targetId !== pending.id && targetKind === pending.kind) {
            const rect = target.getBoundingClientRect()
            const snapshot = new Map()
            for (const rowElement of document.querySelectorAll('.t3s-list [data-session-id]')) {
              const id = rowElement.getAttribute('data-session-id')
              if (id !== null) snapshot.set(id, rowElement.getBoundingClientRect())
            }
            pendingFlipRef.current = snapshot
            flipDragIdRef.current = pending.id
            reorderRef.current?.(pending.kind, pending.id, targetId, event.clientY < rect.top + rect.height / 2)
          }
        }
      }
      clearDrag()
    }

    const onPointerCancel = () => {
      if (pointerDragRef.current !== null) clearDrag()
    }

    window.addEventListener('mousemove', onPointerMove, { passive: false })
    window.addEventListener('mouseup', onPointerUp)
    window.addEventListener('pointercancel', onPointerCancel)
    return () => {
      window.removeEventListener('mousemove', onPointerMove)
      window.removeEventListener('mouseup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerCancel)
    }
  }, [])

  const pinRow = useCallback((row) => {
    setOpenMenuId(null)
    void runAction(
      () => row.pinned ? actions.unpin(row.id) : actions.pin(row.id),
      tr(row.pinned ? 'noticeUnpinned' : 'noticePinned'),
    )
  }, [actions, runAction, tr])

  const archiveRow = useCallback(async (row) => {
    setOpenMenuId(null)
    try {
      if (row.archived) await actions.unarchive(row.id)
      else await actions.archive(row.id)
      showNotice('success', tr(row.archived ? 'noticeUnarchived' : 'noticeArchived'))
    } catch (error) {
      showNotice('error', errorText(error, tr))
    }
  }, [actions, showNotice, tr])

  const forkRow = useCallback((row) => {
    setOpenMenuId(null)
    void runAction(() => actions.fork(row.id), tr('noticeForked'))
  }, [actions, runAction, tr])

  const copyRow = useCallback((row) => {
    setOpenMenuId(null)
    void runAction(() => actions.copy(row.id), tr('noticeCopied'))
  }, [actions, runAction, tr])

  const startRename = useCallback((row) => {
    setOpenMenuId(null)
    setRenamingId(row.id)
    setRenameDraft(row.session?.displayTitle || row.title || '')
  }, [])

  const submitRename = useCallback(async () => {
    if (renamingId === null) return
    const title = renameDraft.trim()
    if (title === '') {
      showNotice('error', tr('errorRenameEmpty'))
      return
    }
    try {
      await actions.renameSession(renamingId, title)
      setRenamingId(null)
      setRenameDraft('')
      showNotice('success', tr('noticeRenamed'))
    } catch (error) {
      showNotice('error', errorText(error, tr))
    }
  }, [actions, renamingId, renameDraft, showNotice, tr])

  const addWorkspace = useCallback(async () => {
    if (adding) return
    setAdding(true)
    setScopeOpen(false)
    try {
      const workspace = await actions.addWorkspace()
      if (workspace !== undefined) showNotice('success', tr('noticeWorkspaceAdded'))
    } catch (error) {
      showNotice('error', tr('noticeWorkspaceAddFailed') + ': ' + errorText(error, tr))
    } finally {
      setAdding(false)
    }
  }, [actions, adding, showNotice, tr])

  const toggleShelf = useCallback((key) => {
    setShelves((previous) => {
      const next = { ...previous, [key]: !previous[key] }
      writeShelves(next)
      return next
    })
  }, [])

  const menuFor = (row) => {
    setSnoozeOpenId(null)
    setOpenMenuId(previous => previous === row.id ? null : row.id)
  }
  const snoozeFor = (row) => {
    setOpenMenuId(null)
    setSnoozeOpenId(previous => previous === row.id ? null : row.id)
  }
  const contextFor = (row) => {
    setSnoozeOpenId(null)
    setOpenMenuId(row.id)
  }

  const renderCard = (row) => (
    <ThreadRow
      key={row.id}
      row={row}
      kind={row.category}
      current={row.id === model.currentId}
      menuOpen={openMenuId === row.id}
      snoozeOpen={snoozeOpenId === row.id}
      renaming={renamingId === row.id}
      renameDraft={renameDraft}
      onOpen={openRow}
      onMenu={menuFor}
      onSnoozeMenu={snoozeFor}
      onContextMenu={contextFor}
      onStatus={changeStatus}
      onSnooze={snooze}
      onPin={pinRow}
      onSettle={settle}
      onArchive={archiveRow}
      onRename={startRename}
      onRenameDraft={setRenameDraft}
      onRenameSubmit={submitRename}
      onRenameCancel={() => { setRenamingId(null); setRenameDraft('') }}
      onFork={forkRow}
      onCopy={copyRow}
      onPointerDown={beginPointerDrag}
      dragging={dragState?.id === row.id}
      dropBefore={dropTarget !== null && dropTarget.id === row.id && dropTarget.kind === row.category ? dropTarget.before : null}
      useSessionAccess={useSessionAccess}
      inspectGit={actions.inspectGit}
      tr={tr}
      now={now}
      language={language}
    />
  )

  const renderSlim = (row) => (
    <SlimRow
      key={row.id}
      row={row}
      kind={row.category}
      current={row.id === model.currentId}
      menuOpen={openMenuId === row.id}
      onOpen={openRow}
      onMenu={menuFor}
      onContextMenu={contextFor}
      onStatus={changeStatus}
      onSnooze={snooze}
      onUnsettle={settle}
      onUnarchive={archiveRow}
      onPin={pinRow}
      onArchive={archiveRow}
      onRename={startRename}
      onFork={forkRow}
      onCopy={copyRow}
      onPointerDown={beginPointerDrag}
      dragging={dragState?.id === row.id}
      dropBefore={dropTarget !== null && dropTarget.id === row.id && dropTarget.kind === row.category ? dropTarget.before : null}
      useSessionAccess={useSessionAccess}
      tr={tr}
      now={now}
      language={language}
    />
  )

  if (collapsed && !drawer) {
    return (
      <div className="t3s-shell">
        <style>{SHELL_STYLES}</style>
        <div className="t3s-rail">
          <span className="t3s-rail-brand"><FishMark size={19} /></span>
          <button type="button" className="t3s-railbtn" aria-label={tr('expandSidebar')} title={tr('expandSidebar')} onClick={() => actions.toggleSidebar()}><Icon name="panel" size={15} /></button>
          <button type="button" className="t3s-railbtn" aria-label={tr('newSession')} title={tr('newSession')} onClick={() => actions.startSession(scope ?? undefined)}><Icon name="pen" size={15} /></button>
          <button type="button" className="t3s-railbtn" aria-label={tr('search')} title={tr('search')} onClick={() => { actions.toggleSidebar(); setSearchOpen(true) }}><Icon name="search" size={15} /></button>
          <div style={{ flex: 1 }} />
          <button type="button" className="t3s-railbtn" aria-label={tr('switchToDsh')} title={tr('switchToDsh')} onClick={() => actions.setMode('dsh')}><Icon name="panel" size={15} /></button>
        </div>
      </div>
    )
  }

  const firstShelf = workingRows.length > 0 ? 'working' : snoozedRows.length > 0 ? 'snoozed' : 'settled'
  const scopeTitle = scope === null ? tr('allProjects') : (workspaceSnapshot.items?.find(item => item.workspaceId === scope)?.title || tr('allProjects'))

  return (
    <div className="t3s-shell">
      <style>{SHELL_STYLES}</style>
      <div className="t3s-top">
        <button type="button" className="t3s-brand" onClick={() => actions.selectPanel(null)} aria-label={tr('conversation')}>
          <DshBrand />
        </button>
        <div className="t3s-top-spacer" />
        <button type="button" className="t3s-topbtn" aria-label={tr('collapseSidebar')} title={tr('collapseSidebar')} onClick={() => actions.toggleSidebar()}>
          <Icon name={drawer ? 'x' : 'panel'} size={16} />
        </button>
      </div>
      <div className="t3s-searchrow">
        {searchOpen ? (
          <div className="t3s-searchbox">
            <Icon name="search" size={13} />
            <input
              ref={searchInputRef}
              className="t3s-searchinput"
              value={query}
              placeholder={tr('searchPlaceholder')}
              aria-label={tr('searchPlaceholder')}
              onChange={event => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault()
                  event.stopPropagation()
                  if (query !== '') setQuery('')
                  else setSearchOpen(false)
                }
              }}
            />
            {query !== '' ? <button type="button" className="t3s-searchclear" aria-label={tr('clearSearch')} onClick={() => setQuery('')}><Icon name="x" size={12} /></button> : null}
          </div>
        ) : (
          <button type="button" className="t3s-searchbtn" onClick={() => setSearchOpen(true)}>
            <Icon name="search" size={14} />
            <span>{tr('search')}</span>
          </button>
        )}
        <div className="t3s-search-actions">
          <button type="button" className="t3s-topbtn" data-t3s-action="scope" aria-label={tr('filterProjects')} title={tr('filterProjects')} aria-expanded={scopeOpen} onClick={() => setScopeOpen(previous => !previous)}>
            <Icon name="sliders" size={14} />
          </button>
          <button type="button" className="t3s-topbtn" aria-label={tr('newSession')} title={tr('newSession')} onClick={() => actions.startSession(scope ?? undefined)}>
            <Icon name="pen" size={14} />
          </button>
        </div>
      </div>
      {scopeOpen ? (
        <div className="t3s-menu" data-t3s-menu="true" style={{ top: 80, left: 8, right: 'auto', width: 220 }} onClick={event => event.stopPropagation()}>
          <div className="t3s-menu-title">{tr('filterProjects')}</div>
          <button type="button" className="t3s-menu-item" onClick={() => { setScope(null); setScopeOpen(false) }}><Icon name="folder" size={13} />{tr('allProjects')}</button>
          {workspaceSnapshot.items?.map(workspace => (
            <button key={workspace.workspaceId} type="button" className="t3s-menu-item" onClick={() => { setScope(workspace.workspaceId); setScopeOpen(false) }}>
              <ProjectBadge title={workspace.title || workspaceBasename(workspace.path)} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{workspace.title || workspaceBasename(workspace.path)}</span>
            </button>
          ))}
          <div className="t3s-menu-sep" />
          <button type="button" className="t3s-menu-item" onClick={addWorkspace}><Icon name="plus" size={13} />{tr('addWorkspace')}</button>
        </div>
      ) : null}
      {notice !== null ? <div className="t3s-notice" data-tone={notice.tone} role={notice.tone === 'error' ? 'alert' : 'status'}>{notice.text}</div> : null}
      <div className="t3s-list" ref={listRef}>
        {isSearching ? (
          <>
            {remote.status === 'loading' ? <div className="t3s-empty">{tr('searching')}</div> : null}
            {searchResults.items.length === 0 && remote.status !== 'loading' ? <div className="t3s-empty"><strong>{tr('noMatches')}</strong></div> : null}
            {searchResults.items.map(row => (
              <SearchResultRow key={row.id} row={row} current={row.id === model.currentId} query={normalizedQuery} onOpen={openRow} tr={tr} now={now} language={language} />
            ))}
            {remote.status === 'error' ? <div className="t3s-empty">{tr('searchError')}</div> : null}
          </>
        ) : (
          <>
            {activeRows.length === 0 && workingRows.length === 0 && snoozedRows.length === 0 && settledRows.length === 0 ? (
              <div className="t3s-empty">
                <strong>{tr('emptyTitle')}</strong>
                <span>{tr('emptyHint')}</span>
                <div className="t3s-empty-actions">
                  <button type="button" className="t3s-btn" onClick={() => actions.startSession(scope ?? undefined)}>{tr('newSession')}</button>
                  <button type="button" className="t3s-btn" disabled={adding} onClick={addWorkspace}>{tr('addWorkspace')}</button>
                </div>
              </div>
            ) : null}
            {activeRows.map(renderCard)}
            <Section kind="working" label={tr('working')} rows={workingRows} expanded={shelves.working} onToggle={() => toggleShelf('working')} first={firstShelf === 'working'} render={renderCard} tr={tr} />
            <Section kind="snoozed" label={tr('snoozed')} rows={snoozedRows} expanded={shelves.snoozed} onToggle={() => toggleShelf('snoozed')} first={firstShelf === 'snoozed'} render={renderSlim} tr={tr} />
            <Section kind="settled" label={tr('settled')} rows={settledRows} expanded={shelves.settled} onToggle={() => toggleShelf('settled')} first={firstShelf === 'settled'} render={renderSlim} tr={tr} />
          </>
        )}
      </div>
      {dragState !== null ? (
        <div
          ref={ghostRef}
          className="t3s-drag-ghost"
          style={{ width: dragState.width }}
        >
          <DragGhost row={dragState.row} kind={dragState.kind} width={dragState.width} inspectGit={actions.inspectGit} tr={tr} now={now} language={language} />
        </div>
      ) : null}
      <div className="t3s-footer">
        <button type="button" className="t3s-avatar" aria-label={tr('account')} title={profile?.name ?? tr('account')} onClick={() => actions.openSettings('account')}>
          {profile?.avatarUrl
            ? <img src={profile.avatarUrl} alt="" draggable="false" referrerPolicy="no-referrer" decoding="async" />
            : profile?.name
              ? <span className="t3s-avatar-initial">{(profile.name.trim()[0] ?? '').toUpperCase()}</span>
              : <DshNativeIcon name="user" size={15} />}
        </button>
        <button type="button" className="t3s-footerbtn" aria-label={tr('settings')} title={tr('settings')} onClick={() => actions.openSettings('general')}><DshNativeIcon name="settings" /></button>
        <button type="button" className="t3s-footerbtn" aria-label={tr('plugins')} title={tr('plugins')} onClick={() => actions.selectPanel('plugins')}><DshNativeIcon name="plugin" /></button>
        <button type="button" className="t3s-footerbtn" aria-label={tr('automations')} title={tr('automations')} onClick={() => actions.selectPanel('schedules')}><DshNativeIcon name="alarm" /></button>
        <button type="button" className="t3s-footerbtn" aria-label={tr('addWorkspace')} title={tr('addWorkspace')} disabled={adding} onClick={addWorkspace}>{adding ? <span className="t3s-spinner" /> : <DshNativeIcon name="projectAdd" />}</button>
        <button type="button" className="t3s-mode" aria-label={tr('switchToDsh')} title={tr('switchToDsh')} onClick={() => actions.setMode('dsh')}>
          <b>T3</b><span className="t3s-mode-sep">/</span><span>DSH</span>
        </button>
      </div>
    </div>
  )
}

export default T3Shell
