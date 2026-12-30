import { useState, useSyncExternalStore } from 'react'
import { applyPreferences, readPreferences, storePreferences, type Preferences } from '../preferences.ts'

const darkModeQuery = matchMedia('(prefers-color-scheme: dark)')

function subscribeToDeviceTheme(onChange: () => void): () => void {
  darkModeQuery.addEventListener('change', onChange)
  return () => darkModeQuery.removeEventListener('change', onChange)
}

export function usePreferences() {
  const [preferences, setPreferences] = useState(readPreferences)
  const isDeviceDark = useSyncExternalStore(subscribeToDeviceTheme, () => darkModeQuery.matches)
  const isDark = preferences.theme === 'auto' ? isDeviceDark : preferences.theme === 'dark'

  function changePreferences(changes: Partial<Preferences>) {
    const nextPreferences = { ...preferences, ...changes }
    setPreferences(nextPreferences)
    applyPreferences(nextPreferences)
    storePreferences(nextPreferences)
  }

  return { preferences, isDark, changePreferences }
}
