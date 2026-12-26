import { loadDisplay, saveDisplay, onLocalChoice } from '@/lib/display-storage'
import { useEffect, useState } from 'react'

export type TextScale = 'default' | 'large' | 'x-large'
export type Spacing = 'default' | 'relaxed'
export type Contrast = 'default' | 'high'
export type Motion = 'system' | 'reduced'

export type AccessibilityPreferences = {
  textScale: TextScale
  lineSpacing: Spacing
  letterSpacing: Spacing
  contrast: Contrast
  motion: Motion
}

export const defaultAccessibilityPreferences: AccessibilityPreferences = {
  textScale: 'default',
  lineSpacing: 'default',
  letterSpacing: 'default',
  contrast: 'default',
  motion: 'system',
}

function readPreferences(): AccessibilityPreferences {
  try {
    const saved = loadDisplay()
    if (!saved) return defaultAccessibilityPreferences

    const parsed = JSON.parse(saved) as Partial<AccessibilityPreferences>
    return { ...defaultAccessibilityPreferences, ...parsed }
  } catch {
    return defaultAccessibilityPreferences
  }
}

function applyPreferences(preferences: AccessibilityPreferences) {
  const root = document.documentElement
  root.dataset.wtlTextScale = preferences.textScale
  root.dataset.wtlLineSpacing = preferences.lineSpacing
  root.dataset.wtlLetterSpacing = preferences.letterSpacing
  root.dataset.wtlContrast = preferences.contrast
  root.dataset.wtlMotion = preferences.motion
}

export function useAccessibilityPreferences() {
  const [preferences, setPreferences] = useState<AccessibilityPreferences>(readPreferences)

  useEffect(() => {
    applyPreferences(preferences)
    const persist = () => saveDisplay(JSON.stringify(preferences))
    persist()
    return onLocalChoice(persist)
  }, [preferences])

  function updatePreference<Key extends keyof AccessibilityPreferences>(
    key: Key,
    value: AccessibilityPreferences[Key],
  ) {
    setPreferences((current) => ({ ...current, [key]: value }))
  }

  function resetPreferences() {
    setPreferences(defaultAccessibilityPreferences)
  }

  return { preferences, resetPreferences, updatePreference }
}
