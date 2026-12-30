import type { OrderItemRequest } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'
import type { SavedOrder } from '../orderStorage.ts'

const dateFormatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

interface OrderHistoryProps {
  orders: SavedOrder[]
  errorMessage: string
  onRepeat: (items: OrderItemRequest[]) => void
  onClose: () => void
}

export function OrderHistory({ orders, errorMessage, onRepeat, onClose }: OrderHistoryProps) {
  return (
    <>
      <header>
        <h1 id="dialogTitle">Meus pedidos</h1>
        <button type="button" className="textButton" onClick={onClose}>
          Voltar
        </button>
      </header>
      <p className="errorMessage" role="alert">
        {errorMessage}
      </p>
      {orders.length === 0 && <p className="dialogEmpty">Os pedidos confirmados aparecem aqui.</p>}
      <ul className="dialogList">
        {orders.map((order) => (
          <li key={order.orderNumber}>
            <div>
              <h2>
                {order.orderNumber}, {formatCents(order.totalCents)}
              </h2>
              <p>
                {dateFormatter.format(new Date(order.createdAt))} · Sankhya {order.erpOrderNumber}
              </p>
              <p className={order.status === 'confirmed' ? 'orderStatus isConfirmed' : 'orderStatus'}>
                {order.status === 'confirmed' ? 'Confirmado' : 'Aguardando a loja'}
              </p>
            </div>
            <button
              type="button"
              className="secondaryButton"
              aria-label={`Repetir pedido ${order.orderNumber}`}
              onClick={() => onRepeat(order.items)}
            >
              Repetir
            </button>
          </li>
        ))}
      </ul>
      {orders.length > 0 && <p className="dialogNote">Esta lista fica salva só neste aparelho.</p>}
    </>
  )
}
