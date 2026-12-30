export type ThemeChoice = 'auto' | 'light' | 'dark'
export type TextSize = 'normal' | 'large'

export interface Preferences {
  theme: ThemeChoice
  textSize: TextSize
  hideOutOfStock: boolean
}

const storageKey = 'nvendas.preferences'
const defaultPreferences: Preferences = { theme: 'auto', textSize: 'normal', hideOutOfStock: false }

export function readPreferences(): Preferences {
  try {
    const stored: Partial<Preferences> | null = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    return {
      theme: stored?.theme === 'light' || stored?.theme === 'dark' ? stored.theme : defaultPreferences.theme,
      textSize: stored?.textSize === 'large' ? 'large' : defaultPreferences.textSize,
      hideOutOfStock: stored?.hideOutOfStock === true,
    }
  } catch {
    return defaultPreferences
  }
}

export function storePreferences(preferences: Preferences): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(preferences))
  } catch {
    // Sem armazenamento, a escolha vale até fechar a página.
  }
}

const barColors = { light: '#ffffff', dark: '#000000' }

/** Sem `data-theme`, a página segue o tema do aparelho. */
export function applyPreferences({ theme, textSize }: Preferences): void {
  const { dataset } = document.documentElement
  if (theme === 'auto') delete dataset.theme
  else dataset.theme = theme
  dataset.textSize = textSize
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const deviceTheme = meta.media.includes('dark') ? 'dark' : 'light'
    meta.content = barColors[theme === 'auto' ? deviceTheme : theme]
  }
}
