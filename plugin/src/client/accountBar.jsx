import { useEffect, useState } from 'react'
import { ACCOUNT_STYLES } from './accountStyles.js'
import { DshNativeIcon } from './t3shell.jsx'

function UserGlyph({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="8" cy="5.2" r="2.6" />
      <path d="M3.2 13.2c.5-2.5 2.3-3.8 4.8-3.8s4.3 1.3 4.8 3.8" />
    </svg>
  )
}

/**
 * The compact account launcher in the original sidebar footer. The native
 * account menu is intentionally replaced so the T3 switch can sit on the
 * same row, immediately to the right of the avatar.
 */
export default function AccountBar({ wide, openSettings, accountProfile, refreshAccountProfile, registerSettingsOpener, toggleMode, t }) {
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    let active = true
    Promise.resolve(accountProfile())
      .then(value => { if (active) setProfile(value) })
      .catch(() => {})
    return () => { active = false }
  }, [accountProfile])

  useEffect(() => {
    const onChange = () => {
      Promise.resolve(refreshAccountProfile()).then(value => setProfile(value)).catch(() => {})
    }
    window.addEventListener('dsh-t3-account-change', onChange)
    return () => window.removeEventListener('dsh-t3-account-change', onChange)
  }, [refreshAccountProfile])

  useEffect(() => {
    registerSettingsOpener((section) => { openSettings(section) })
    return () => { registerSettingsOpener(null) }
  }, [openSettings, registerSettingsOpener])


  const name = profile?.name?.trim() ?? ''
  const initial = name === '' ? '' : name.slice(0, 1).toUpperCase()
  const label = name === '' ? t('account') : name

  return (
    <div className="dsh-account-bar" data-wide={wide ? 'true' : 'false'}>
      <style>{ACCOUNT_STYLES}</style>
      <button
        type="button"
        className="dsh-account-avatar"
        aria-label={t('account')}
        title={label}
        onClick={() => openSettings('account')}
      >
        {profile?.avatarUrl
          ? <img src={profile.avatarUrl} alt="" draggable="false" referrerPolicy="no-referrer" decoding="async" />
          : initial === ''
            ? <UserGlyph size={16} />
            : <span className="dsh-account-initial">{initial}</span>}
      </button>
      {wide ? (
        <button type="button" className="dsh-account-name" title={label} onClick={() => openSettings('account')}>
          {label}
        </button>
      ) : null}
      <button type="button" className="dsh-account-settings" aria-label={t('settings')} title={t('settings')} onClick={() => openSettings()}>
        <DshNativeIcon name="settings" size={15} />
      </button>
      <button type="button" className="dsh-account-t3" aria-label={t('switchToT3')} title={t('switchToT3')} onClick={toggleMode}>
        {wide ? t('t3Mode') : 'T3'}
      </button>
    </div>
  )
}
