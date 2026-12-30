import type { ReactNode } from 'react'
import { getScreenLink } from '../hooks/useScreen.ts'
import { Icon } from './Icon.tsx'

interface AppHeaderProps {
  isDark: boolean
  onToggleTheme: () => void
  orderCount: number
  onOpenOrders: () => void
  children?: ReactNode
}

export function AppHeader({ isDark, onToggleTheme, orderCount, onOpenOrders, children }: AppHeaderProps) {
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
          aria-label={isDark ? 'Mudar para fundo branco' : 'Mudar para fundo preto'}
          onClick={onToggleTheme}
        >
          <Icon name={isDark ? 'sun' : 'moon'} />
        </button>
        <button type="button" onClick={onOpenOrders}>
          Pedidos{orderCount > 0 && ` (${orderCount})`}
        </button>
      </div>
      {children}
    </header>
  )
}
