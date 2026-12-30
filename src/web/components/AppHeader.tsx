import { useState } from 'react'
import { chooseTheme, getCurrentTheme } from '../theme.ts'

interface AppHeaderProps {
  search: string
  orderCount: number
  onSearchChange: (search: string) => void
  onOpenOrders: () => void
}

export function AppHeader({ search, orderCount, onSearchChange, onOpenOrders }: AppHeaderProps) {
  const [theme, setTheme] = useState(getCurrentTheme)
  const nextTheme = theme === 'dark' ? 'light' : 'dark'

  function changeTheme() {
    chooseTheme(nextTheme)
    setTheme(nextTheme)
  }

  return (
    <header className="appHeader">
      <div className="headerTop">
        <div className="brand">
          <img src="/logo.svg" alt="" width="40" height="40" />
          <span aria-hidden="true">vendas</span>
          <span className="visuallyHidden">Nvendas</span>
        </div>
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
      <input
        type="search"
        aria-label="Buscar produto por nome ou código"
        placeholder="Nome ou código do produto"
        maxLength={80}
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
      />
    </header>
  )
}
