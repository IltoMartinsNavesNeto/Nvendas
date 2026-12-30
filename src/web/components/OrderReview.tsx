import type { Session } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'
import type { Cart } from '../hooks/useCart.ts'
import type { Checkout } from '../hooks/useCheckout.ts'
import { CheckoutOptions } from './CheckoutOptions.tsx'
import { QuantityControl } from './QuantityControl.tsx'
import { OrderIssues, QuoteSummary } from './QuoteSummary.tsx'

interface OrderReviewProps {
  titleId: string
  session: Session
  cart: Cart
  checkout: Checkout
  /** Sem esta função, o pedido fica fixo na tela e não há o que fechar. */
  onClose?: () => void
}

export function OrderReview({ titleId, session, cart, checkout, onClose }: OrderReviewProps) {
  const { quote, isQuoteCurrent, isSending, errorMessage } = checkout
  const canSubmit = quote !== null && isQuoteCurrent && quote.issues.length === 0 && !isSending
  return (
    <div className="orderReview">
      <header>
        <h2 id={titleId}>Seu pedido</h2>
        {onClose && (
          <button type="button" className="quietButton" disabled={isSending} onClick={onClose}>
            Continuar comprando
          </button>
        )}
      </header>
      {cart.lines.length === 0 ? (
        <p className="hint">Nenhum produto ainda. Toque em Adicionar para começar.</p>
      ) : (
        <fieldset disabled={isSending}>
          <legend className="visuallyHidden">Itens e condições do pedido</legend>
          <ul className="orderLines">
            {cart.lines.map(({ product, quantity }) => (
              <li key={product.code}>
                <div>
                  <h3>{product.name}</h3>
                  <p className="numeric">
                    Cód. {product.code} · {formatCents(product.priceCents * quantity)}
                  </p>
                </div>
                <QuantityControl product={product} quantity={quantity} onChange={cart.changeQuantity} />
              </li>
            ))}
          </ul>
          <CheckoutOptions session={session} choices={checkout.choices} onChange={checkout.changeChoices} />
          {quote && <QuoteSummary quote={quote} isCurrent={isQuoteCurrent} />}
        </fieldset>
      )}
      <footer>
        <p className="errorMessage" role="alert">
          {errorMessage}
        </p>
        {cart.lines.length > 0 && (
          <>
            {quote && (
              <>
                <p className="orderTotal">
                  <span>Total</span>
                  <strong className="numeric">{formatCents(quote.totalCents)}</strong>
                </p>
                <OrderIssues issues={quote.issues} />
              </>
            )}
            <button type="button" className="primaryButton" disabled={!canSubmit} onClick={checkout.submitOrder}>
              {isSending ? 'Lançando no Sankhya…' : 'Confirmar pedido'}
            </button>
            <p className="acceptance">Ao confirmar, você aceita as condições de venda.</p>
          </>
        )}
      </footer>
    </div>
  )
}
