import type { OrderItemRequest } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'
import { Icon } from '../components/Icon.tsx'
import { getScreenLink } from '../hooks/useScreen.ts'
import type { SavedOrder } from '../orderStorage.ts'

const dateFormatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

function getCancellationUrl(storeWhatsappNumber: string, { orderNumber, erpOrderNumber }: SavedOrder): string {
  const message = `Olá! Quero cancelar o pedido ${orderNumber} (Sankhya ${erpOrderNumber}).`
  return `https://wa.me/${storeWhatsappNumber}?text=${encodeURIComponent(message)}`
}

interface OrdersScreenProps {
  orders: SavedOrder[]
  storeWhatsappNumber: string
  errorMessage: string
  onRepeat: (items: OrderItemRequest[]) => void
}

export function OrdersScreen({ orders, storeWhatsappNumber, errorMessage, onRepeat }: OrdersScreenProps) {
  return (
    <>
      <h1>Meus pedidos</h1>
      <p className="errorMessage" role="alert">
        {errorMessage}
      </p>
      {orders.length === 0 && (
        <div className="emptyState">
          <Icon name="receipt" />
          <p>Os pedidos que você confirmar aparecem aqui.</p>
          <a className="secondaryButton" href={getScreenLink('sell')}>
            Fazer um pedido
          </a>
        </div>
      )}
      <ul className="orderList">
        {orders.map((order) => {
          const isConfirmed = order.status === 'confirmed'
          return (
            <li key={order.orderNumber}>
              <div>
                <h2 className="numeric">{formatCents(order.totalCents)}</h2>
                <p>
                  {order.orderNumber} · Sankhya {order.erpOrderNumber}
                </p>
                <p>{dateFormatter.format(new Date(order.createdAt))}</p>
                <p className={isConfirmed ? 'orderStatus isConfirmed' : 'orderStatus'}>
                  <Icon name={isConfirmed ? 'check' : 'clock'} />
                  {isConfirmed ? 'Confirmado' : 'Aguardando a loja'}
                </p>
              </div>
              <div className="orderActions">
                <button
                  type="button"
                  className="secondaryButton"
                  aria-label={`Repetir pedido ${order.orderNumber}`}
                  onClick={() => onRepeat(order.items)}
                >
                  <Icon name="repeat" />
                  Repetir
                </button>
                <a
                  className="quietButton"
                  href={getCancellationUrl(storeWhatsappNumber, order)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Pedir cancelamento do pedido ${order.orderNumber} pelo WhatsApp`}
                >
                  Pedir cancelamento
                </a>
              </div>
            </li>
          )
        })}
      </ul>
      {orders.length > 0 && <p className="hint">Esta lista fica salva só neste aparelho.</p>}
    </>
  )
}
