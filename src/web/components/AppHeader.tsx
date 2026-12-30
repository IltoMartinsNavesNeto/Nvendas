import { useState, type ReactNode } from 'react'
import { getScreenLink } from '../hooks/useScreen.ts'
import { chooseTheme, getCurrentTheme } from '../theme.ts'

interface AppHeaderProps {
  orderCount: number
  onOpenOrders: () => void
  children?: ReactNode
}

export function AppHeader({ orderCount, onOpenOrders, children }: AppHeaderProps) {
  const [theme, setTheme] = useState(getCurrentTheme)
  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  function changeTheme() {
    chooseTheme(nextTheme)
    setTheme(nextTheme)
  }

  return (
    <header className="appHeader">
      <div className="headerTop">
        <a className="brand" href={getScreenLink('home')} aria-label="Nvendas, ir para o início">
          <img src="/logo.svg" alt="" width="40" height="40" />
          <span aria-hidden="true">vendas</span>
        </a>
        <button
          type="button"
          className="themeButton"
          aria-label={nextTheme === 'dark' ? 'Mudar para fundo preto' : 'Mudar para fundo branco'}
          onClick={changeTheme}
        >
          <span aria-hidden="true">{nextTheme === 'dark' ? '🌙' : '☀️'}</span>
        </button>
        <button type="button" onClick={onOpenOrders}>
          Pedidos{orderCount > 0 && ` (${orderCount})`}
        </button>
      </div>
      {children}
    </header>
  )
}
