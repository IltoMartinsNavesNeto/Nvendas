import type { OrderConfirmation } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'
import { Icon } from './Icon.tsx'

interface ConfirmedOrderProps {
  confirmation: OrderConfirmation
  onClose: () => void
}

export function ConfirmedOrder({ confirmation, onClose }: ConfirmedOrderProps) {
  const isConfirmed = confirmation.status === 'confirmed'
  return (
    <div className="confirmedOrder" role="status">
      <span className={isConfirmed ? 'resultMark isDone' : 'resultMark'}>
        <Icon name={isConfirmed ? 'check' : 'clock'} />
      </span>
      <h2 id="dialogTitle">{isConfirmed ? 'Pedido confirmado' : 'Pedido lançado'}</h2>
      <p className="confirmedTotal">{formatCents(confirmation.totalCents)}</p>
      <dl className="orderFacts">
        <div>
          <dt>Pedido</dt>
          <dd>{confirmation.orderNumber}</dd>
        </div>
        <div>
          <dt>Nº único no Sankhya</dt>
          <dd>{confirmation.erpOrderNumber}</dd>
        </div>
        <div>
          <dt>Situação</dt>
          <dd>{isConfirmed ? 'Confirmado' : 'Aguardando a loja'}</dd>
        </div>
      </dl>
      {!isConfirmed && <p className="hint">A loja vai confirmar. Não precisa enviar de novo.</p>}
      <button type="button" className="primaryButton" onClick={onClose}>
        Fazer outra venda
      </button>
      <a className="quietButton" href={confirmation.whatsappUrl} target="_blank" rel="noopener noreferrer">
        <Icon name="message" />
        Enviar resumo pelo WhatsApp
      </a>
    </div>
  )
}
