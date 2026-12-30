import { getScreenLink, type ScreenName } from '../hooks/useScreen.ts'
import { Icon, type IconName } from './Icon.tsx'
import { Logo } from './Logo.tsx'

const links: { screenName: ScreenName; label: string; icon: IconName }[] = [
  { screenName: 'home', label: 'Início', icon: 'home' },
  { screenName: 'sell', label: 'Vender', icon: 'bag' },
  { screenName: 'products', label: 'Produtos', icon: 'box' },
  { screenName: 'orders', label: 'Pedidos', icon: 'receipt' },
  { screenName: 'settings', label: 'Ajustes', icon: 'settings' },
]

interface AppHeaderProps {
  isSeller: boolean
  currentScreen: ScreenName
  cartItemCount: number
  isDark: boolean
  onToggleTheme: () => void
}

export function AppHeader({ isSeller, currentScreen, cartItemCount, isDark, onToggleTheme }: AppHeaderProps) {
  return (
    <header className="appHeader">
      <div className="headerContent">
        <a className="brand" href={getScreenLink('home')} aria-label="Nvendas, ir para o início">
          <Logo />
          <span aria-hidden="true">vendas</span>
        </a>
        <nav className="mainNavigation" aria-label="Principal">
          {links.map(({ screenName, label, icon }) => (
            <a
              key={screenName}
              href={getScreenLink(screenName)}
              aria-current={currentScreen === screenName ? 'page' : undefined}
            >
              <Icon name={icon} />
              {screenName === 'sell' && !isSeller ? 'Comprar' : label}
              {screenName === 'sell' && cartItemCount > 0 && (
                <span className="cartBadge">
                  {cartItemCount}
                  <span className="visuallyHidden"> no pedido</span>
                </span>
              )}
            </a>
          ))}
        </nav>
        <button
          type="button"
          className="iconButton"
          aria-label={isDark ? 'Mudar para fundo branco' : 'Mudar para fundo preto'}
          onClick={onToggleTheme}
        >
          <Icon name={isDark ? 'sun' : 'moon'} />
        </button>
      </div>
    </header>
  )
}
