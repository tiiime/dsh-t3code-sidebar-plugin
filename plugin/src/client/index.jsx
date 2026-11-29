import T3OverlayHost from './t3overlay.jsx'
import AccountBar from './accountBar.jsx'
import en from '../../locale/en.json'
import zh from '../../locale/zh.json'

const NS = 'dshT3Sidebar'
const MODE_KEY = 'dsh-t3-sidebar:mode'
const DEFAULT_MODE_KEY = 'dsh-t3-sidebar:default-t3:0.3.3'

export const inject = ['slots', 'uiWorkspace', 'workspaces', 'sessions', 'uiSession', 'layout', 'locale', 'remote', 'accountUi', 'remote.account', 'remoteAccess']

function iconDict(dict) {
  const { meta, ...rest } = dict
  return rest
}

function applyInstallDefault() {
  try {
    if (window.localStorage.getItem(DEFAULT_MODE_KEY) === '1') return
    window.localStorage.setItem(MODE_KEY, 't3')
    window.localStorage.setItem(DEFAULT_MODE_KEY, '1')
  } catch {}
}

function readMode() {
  try {
    return window.localStorage.getItem(MODE_KEY) === 'dsh' ? 'dsh' : 't3'
  } catch {
    return 't3'
  }
}

function createModeStore() {
  let mode = readMode()
  const listeners = new Set()
  return {
    get: () => mode,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    set(next) {
      const value = next === 'dsh' ? 'dsh' : 't3'
      if (value === mode) return
      mode = value
      try { window.localStorage.setItem(MODE_KEY, value) } catch {}
      for (const listener of [...listeners]) listener(value)
    },
    dispose() { listeners.clear() },
  }
}

export function apply(ctx) {
  applyInstallDefault()

  ctx.effect(() => ctx.locale.register(NS, { en: iconDict(en), zh: iconDict(zh) }), 'dsh-t3-sidebar: dictionaries')

  const mode = createModeStore()

  let accountProfileCache = null
  let resolveAccountProfile = null
  let accountProfileReady = new Promise(resolve => { resolveAccountProfile = resolve })
  const readAccountProfile = async () => {
    try {
      const active = ctx.locale.getSnapshot().active ?? 'en'
      const result = await ctx.remote.account.getProfile(ctx.accountUi.clientMetadata(active))
      if (result.ok && result.value?.status === 'ready') return result.value.value
    } catch {
      // Signed out or access not ready; callers fall back to the generic avatar.
    }
    return null
  }
  ctx.effect(() => ctx.remoteAccess.whenAccess('account/watch', () => {
    let active = true
    readAccountProfile().then(profile => {
      if (!active) return
      accountProfileCache = profile
      if (resolveAccountProfile !== null) {
        resolveAccountProfile(profile)
        resolveAccountProfile = null
      }
    })
    return () => { active = false }
  }), 'dsh-t3-sidebar: account profile')

  ctx.effect(() => ctx.on('account-ui/change', () => {
    accountProfileCache = null
    accountProfileReady = null
    window.dispatchEvent(new Event('dsh-t3-account-change'))
  }), 'dsh-t3-sidebar: account changes')

  let settingsOpener = null

  const actions = {
    open: (sessionId) => { ctx.uiWorkspace.openSession(sessionId) },
    startSession: (workspaceId) => { ctx.uiWorkspace.startSession(workspaceId) },
    pin: (sessionId) => ctx.uiWorkspace.pinSession(sessionId),
    unpin: (sessionId) => ctx.uiWorkspace.unpinSession(sessionId),
    archive: (sessionId) => ctx.uiWorkspace.archiveSession(sessionId),
    unarchive: (sessionId) => ctx.uiWorkspace.unarchiveSession(sessionId),
    fork: (sessionId) => ctx.uiWorkspace.forkSession(sessionId),
    copy: async (sessionId) => {
      await navigator.clipboard.writeText(sessionId)
    },
    renameSession: async (sessionId, title) => {
      const result = await ctx.sessions.using(
        sessionId,
        { source: 'workspaceOperation' },
        reference => reference.binding.session.rename(title),
      )
      if (!result.ok) throw new Error(result.error.message)
    },
    searchSessions: async (query, signal) => {
      const result = await ctx.sessions.search(query, signal)
      if (!result.ok) throw new Error(result.error.message)
      return result.value
    },
    addWorkspace: async () => {
      const path = await ctx.uiWorkspace.pickDirectory()
      if (path === null || path === undefined || path === '') return undefined
      const workspace = await ctx.workspaces.create({ path })
      ctx.uiWorkspace.startSession(workspace.workspaceId)
      return workspace
    },
    setMode: (next) => { mode.set(next) },
    registerSettingsOpener: (opener) => {
      settingsOpener = typeof opener === 'function' ? opener : null
    },
    openSettings: (section) => { settingsOpener?.(section) },
    getAccountProfile: async () => {
      if (accountProfileCache !== null) return accountProfileCache
      if (accountProfileReady !== null) return accountProfileReady
      return null
    },
    refreshAccountProfile: async () => {
      accountProfileCache = null
      const profile = await readAccountProfile()
      accountProfileCache = profile
      accountProfileReady = Promise.resolve(profile)
      return profile
    },
    selectPanel: (id) => {
      try { ctx.layout.selectPanel(id) } catch { /* the panel may not be registered */ }
    },
    toggleSidebar: () => { ctx.layout.toggleSidebar() },
  }

  ctx.effect(() => {
    const disposeOverlay = ctx.slots.inject('shell.overlay', () => ctx.slots.register({
      name: 'shell.overlay',
      id: 'dsh-t3-overlay',
      locale: NS,
      inject: () => ({ mode, actions }),
    }, T3OverlayHost))
    return () => {
      disposeOverlay()
      mode.dispose()
    }
  }, 'dsh-t3-sidebar: overlay')

  ctx.effect(() => {
    const onKeyDown = (event) => {
      if (!(event.metaKey || event.ctrlKey) || !event.shiftKey || event.altKey) return
      if (event.key.toLowerCase() !== 't') return
      event.preventDefault()
      mode.set(mode.get() === 't3' ? 'dsh' : 't3')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, 'dsh-t3-sidebar: mode shortcut')

  ctx.slots.inject('settings.launcher', () => ctx.slots.register({
    name: 'settings.launcher',
    priority: -1000,
    locale: NS,
    inject: () => ({
      accountProfile: actions.getAccountProfile,
      refreshAccountProfile: actions.refreshAccountProfile,
      registerSettingsOpener: actions.registerSettingsOpener,
      toggleMode: () => mode.set('t3'),
    }),
  }, AccountBar))
}
