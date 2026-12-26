// Covers optional display settings only. Never enumerate or delete unrelated app data.
const consentKey = 'webappx.display-consent.v1'
const settingsKey = 'sfwa-wtl:accessibility-preferences'
const changed = 'webappx:display-consent'
export type DisplayChoice = 'allow' | 'deny' | 'unset'
let temporary: DisplayChoice | undefined

export function displayChoice(): DisplayChoice {
  if (temporary) return temporary
  try {
    const value = window.localStorage.getItem(consentKey)
    if (value === 'allow' || value === 'deny') return value
  } catch { /* Storage is unavailable. */ }
  return 'unset'
}

export function chooseStorage(allow: boolean) {
  const value = allow ? 'allow' : 'deny'
  temporary = value
  try {
    window.localStorage.setItem(consentKey, value)
    if (!allow) window.localStorage.removeItem(settingsKey)
    temporary = undefined
  } catch { /* Retain this choice in memory when persistence is blocked. */ }
  window.dispatchEvent(new Event(changed))
  return !temporary
}

export function subscribeStorage(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === consentKey || event.key === null) {
      temporary = undefined
      callback()
    }
  }
  window.addEventListener(changed, callback)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(changed, callback)
    window.removeEventListener('storage', onStorage)
  }
}

export function loadDisplay() {
  if (displayChoice() !== 'allow') return null
  try { return window.localStorage.getItem(settingsKey) } catch { return null }
}

export function saveDisplay(value: string) {
  if (displayChoice() !== 'allow' || temporary) return
  try { window.localStorage.setItem(settingsKey, value) } catch { /* Retain in memory. */ }
}

// Only the tab where consent was granted may persist its current settings.
export function onLocalChoice(callback: () => void) {
  window.addEventListener(changed, callback)
  return () => window.removeEventListener(changed, callback)
}
