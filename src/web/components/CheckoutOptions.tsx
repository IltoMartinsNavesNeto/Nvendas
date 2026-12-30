import type { Session } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'
import type { OrderChoices } from '../hooks/useCheckout.ts'

interface CheckoutOptionsProps {
  session: Session
  choices: OrderChoices
  onChange: (changes: Partial<OrderChoices>) => void
}

function listDiscounts(maxDiscountPercent: number): number[] {
  const wholeDiscounts = Array.from({ length: Math.floor(maxDiscountPercent) + 1 }, (_, percent) => percent)
  return Number.isInteger(maxDiscountPercent) ? wholeDiscounts : [...wholeDiscounts, maxDiscountPercent]
}

export function CheckoutOptions({ session, choices, onChange }: CheckoutOptionsProps) {
  const { paymentTerms, deliveryOptions, maxDiscountPercent } = session
  const delivery = deliveryOptions.find(({ code }) => code === choices.deliveryCode)
  return (
    <div className="checkoutOptions">
      <label className="selectField">
        <span>Pagamento</span>
        <select value={choices.paymentTermCode} onChange={(event) => onChange({ paymentTermCode: event.target.value })}>
          {paymentTerms.map(({ code, name, discountPercent }) => (
            <option key={code} value={code}>
              {discountPercent > 0 ? `${name}, ${discountPercent}% de desconto` : name}
            </option>
          ))}
        </select>
      </label>
      <label className="selectField">
        <span>Entrega</span>
        <select value={choices.deliveryCode} onChange={(event) => onChange({ deliveryCode: event.target.value })}>
          {deliveryOptions.map(({ code, name, feeCents }) => (
            <option key={code} value={code}>
              {feeCents > 0 ? `${name}, ${formatCents(feeCents)}` : name}
            </option>
          ))}
        </select>
        {delivery?.businessDays && (
          <small>
            {delivery.businessDays === 1 ? 'Pronto em 1 dia útil' : `Até ${delivery.businessDays} dias úteis`}
          </small>
        )}
      </label>
      {maxDiscountPercent > 0 && (
        <label className="selectField">
          <span>Desconto do vendedor</span>
          <select
            value={choices.discountPercent}
            onChange={(event) => onChange({ discountPercent: Number(event.target.value) })}
          >
            {listDiscounts(maxDiscountPercent).map((percent) => (
              <option key={percent} value={percent}>
                {percent === 0 ? 'Sem desconto' : `${percent.toLocaleString('pt-BR')}%`}
              </option>
            ))}
          </select>
        </label>
      )}
      <details>
        <summary>Pedido de compra e observação</summary>
        <label className="textField">
          <span>Número do pedido de compra (opcional)</span>
          <input
            maxLength={30}
            value={choices.purchaseNumber}
            onChange={(event) => onChange({ purchaseNumber: event.target.value })}
          />
        </label>
        <label className="textField">
          <span>Observação para a loja (opcional)</span>
          <input maxLength={200} value={choices.notes} onChange={(event) => onChange({ notes: event.target.value })} />
        </label>
      </details>
    </div>
  )
}
