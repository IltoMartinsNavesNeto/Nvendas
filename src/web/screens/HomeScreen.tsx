import { formatCents } from '../../shared/money.ts'
import { Icon } from '../components/Icon.tsx'
import { getScreenLink } from '../hooks/useScreen.ts'

interface HomeScreenProps {
  notice: string
  cartItemCount: number
  cartTotalCents: number
  orderCount: number
  onOpenCart: () => void
  onOpenOrders: () => void
}

export function HomeScreen(props: HomeScreenProps) {
  const { notice, cartItemCount, cartTotalCents, orderCount, onOpenCart, onOpenOrders } = props
  return (
    <main className="homeScreen">
      <h1>O que você quer fazer?</h1>
      {notice && <p className="storeNotice">{notice}</p>}
      <div className="homeOptions">
        <a className="homeOption isPrimary" href={getScreenLink('sell')}>
          <Icon name="bag" />
          <strong>Nova venda</strong>
          <span>Escolha os produtos e confirme o pedido</span>
        </a>
        {cartItemCount > 0 && (
          <button type="button" className="homeOption" onClick={onOpenCart}>
            <Icon name="clock" />
            <strong>Continuar pedido</strong>
            <span>
              {cartItemCount === 1 ? '1 produto' : `${cartItemCount} produtos`}, {formatCents(cartTotalCents)}
            </span>
          </button>
        )}
        <a className="homeOption" href={getScreenLink('products')}>
          <Icon name="box" />
          <strong>Produtos e preços</strong>
          <span>Só para consultar</span>
        </a>
        <button type="button" className="homeOption" onClick={onOpenOrders}>
          <Icon name="receipt" />
          <strong>Meus pedidos</strong>
          <span>{orderCount > 0 ? `${orderCount} neste aparelho` : 'Nenhum pedido ainda'}</span>
        </button>
        <a className="homeOption" href={getScreenLink('settings')}>
          <Icon name="settings" />
          <strong>Configurações</strong>
          <span>Fundo, texto e produtos</span>
        </a>
      </div>
    </main>
  )
}
