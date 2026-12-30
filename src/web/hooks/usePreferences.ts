import { useState } from 'react'
import { applyPreferences, readPreferences, storePreferences, type Preferences } from '../preferences.ts'
import { useMediaQuery } from './useMediaQuery.ts'

export function usePreferences() {
  const [preferences, setPreferences] = useState(readPreferences)
  const isDeviceDark = useMediaQuery('(prefers-color-scheme: dark)')
  const isDark = preferences.theme === 'auto' ? isDeviceDark : preferences.theme === 'dark'

  function changePreferences(changes: Partial<Preferences>) {
    const nextPreferences = { ...preferences, ...changes }
    setPreferences(nextPreferences)
    applyPreferences(nextPreferences)
    storePreferences(nextPreferences)
  }

  return { preferences, isDark, changePreferences }
}
