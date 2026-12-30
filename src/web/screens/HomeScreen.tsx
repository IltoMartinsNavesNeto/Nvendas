import type { ReactNode } from 'react'
import { formatCents } from '../../shared/money.ts'
import { Icon, type IconName } from '../components/Icon.tsx'
import { Logo } from '../components/Logo.tsx'
import { getScreenLink, type ScreenName } from '../hooks/useScreen.ts'

interface HomeLinkProps {
  screenName: ScreenName
  icon: IconName
  title: string
  children: ReactNode
}

function HomeLink({ screenName, icon, title, children }: HomeLinkProps) {
  return (
    <a className="homeLink" href={getScreenLink(screenName)}>
      <Icon name={icon} />
      <span>
        <strong>{title}</strong>
        <small>{children}</small>
      </span>
      <Icon name="chevron" />
    </a>
  )
}

interface HomeScreenProps {
  isSeller: boolean
  customerBar: ReactNode
  notice: string
  cartItemCount: number
  cartTotalCents: number
  orderCount: number
}

export function HomeScreen(props: HomeScreenProps) {
  const { isSeller, customerBar, notice, cartItemCount, cartTotalCents, orderCount } = props
  const hasCart = cartItemCount > 0
  return (
    <>
      <h1 className="homeTitle">{isSeller ? 'Venda' : 'Compre'} em poucos toques.</h1>
      {notice && <p className="storeNotice">{notice}</p>}
      {customerBar}
      <div className="homeLayout">
        <a className="homeHero" href={getScreenLink(hasCart ? 'cart' : 'sell')}>
          <Logo />
          <span>
            <strong>{hasCart ? 'Continuar pedido' : isSeller ? 'Nova venda' : 'Nova compra'}</strong>
            <small>
              {hasCart
                ? `${cartItemCount === 1 ? '1 produto' : `${cartItemCount} produtos`}, ${formatCents(cartTotalCents)}`
                : 'Escolha, confira e confirme'}
            </small>
          </span>
          <span className="heroArrow">
            <Icon name="chevron" />
          </span>
        </a>
        <div className="homeLinks">
          <HomeLink screenName="products" icon="box" title="Produtos e preços">
            Consulte estoque e tabelas
          </HomeLink>
          <HomeLink screenName="orders" icon="receipt" title="Meus pedidos">
            {orderCount > 0 ? `${orderCount} neste aparelho` : 'Nenhum pedido ainda'}
          </HomeLink>
          <HomeLink screenName="settings" icon="settings" title="Ajustes">
            Fundo, texto e produtos
          </HomeLink>
        </div>
      </div>
    </>
  )
}
