import type { OrderConfirmation } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'

interface ConfirmedOrderProps {
  confirmation: OrderConfirmation
  onClose: () => void
}

export function ConfirmedOrder({ confirmation, onClose }: ConfirmedOrderProps) {
  const isConfirmed = confirmation.status === 'confirmed'
  return (
    <div className="confirmedOrder" role="status">
      <img src="/logo.svg" alt="" width="72" height="72" />
      <h1 id="dialogTitle">{isConfirmed ? 'Pedido confirmado' : 'Pedido lançado'}</h1>
      <p>
        <strong>{confirmation.orderNumber}</strong>, {formatCents(confirmation.totalCents)}
      </p>
      <ol className="orderSteps">
        <li className="isDone">Preço e estoque conferidos</li>
        <li className="isDone">
          Lançado no Sankhya, nº único <strong>{confirmation.erpOrderNumber}</strong>
        </li>
        <li className={isConfirmed ? 'isDone' : undefined}>
          {isConfirmed ? 'Confirmado no Sankhya' : 'Aguardando a loja confirmar. Não precisa enviar de novo.'}
        </li>
      </ol>
      <button type="button" className="primaryButton" onClick={onClose}>
        Fazer outra venda
      </button>
      <a className="textButton" href={confirmation.whatsappUrl} target="_blank" rel="noopener noreferrer">
        Enviar resumo pelo WhatsApp
      </a>
    </div>
  )
}
