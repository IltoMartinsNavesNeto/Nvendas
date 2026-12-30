export type Theme = 'light' | 'dark'

const storageKey = 'nvendas.theme'

function readStoredTheme(): Theme | null {
  try {
    const storedTheme = localStorage.getItem(storageKey)
    return storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : null
  } catch {
    return null
  }
}

export function getCurrentTheme(): Theme {
  return readStoredTheme() ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
}

export function applyStoredTheme(): void {
  const storedTheme = readStoredTheme()
  if (storedTheme) document.documentElement.dataset.theme = storedTheme
}

export function chooseTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(storageKey, theme)
  } catch {
    // Sem armazenamento, a escolha vale até fechar a página.
  }
}
