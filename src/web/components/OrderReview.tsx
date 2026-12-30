import type { Product } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'
import type { CartLine } from '../hooks/useCart.ts'
import { QuantityControl } from './QuantityControl.tsx'

interface OrderReviewProps {
  titleId: string
  lines: CartLine[]
  totalCents: number
  isSending: boolean
  errorMessage: string
  onQuantityChange: (product: Product, quantity: number) => void
  onSubmit: () => void
  /** Sem esta função, o pedido fica fixo na tela e não há o que fechar. */
  onClose?: () => void
}

export function OrderReview(props: OrderReviewProps) {
  const { titleId, lines, totalCents, isSending, errorMessage, onQuantityChange, onSubmit, onClose } = props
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
      {lines.length === 0 && <p className="hint">Nenhum produto ainda. Toque em Adicionar para começar.</p>}
      <fieldset disabled={isSending}>
        <legend className="visuallyHidden">Itens do pedido</legend>
        <ul className="orderLines">
          {lines.map(({ product, quantity }) => (
            <li key={product.code}>
              <div>
                <h3>{product.name}</h3>
                <p className="numeric">
                  Cód. {product.code} · {formatCents(product.priceCents * quantity)}
                </p>
              </div>
              <QuantityControl product={product} quantity={quantity} onChange={onQuantityChange} />
            </li>
          ))}
        </ul>
      </fieldset>
      <footer>
        <p className="errorMessage" role="alert">
          {errorMessage}
        </p>
        {lines.length > 0 && (
          <>
            <p className="orderTotal">
              <span>Total</span>
              <strong className="numeric">{formatCents(totalCents)}</strong>
            </p>
            <button type="button" className="primaryButton" disabled={isSending} onClick={onSubmit}>
              {isSending ? 'Lançando no Sankhya…' : 'Confirmar pedido'}
            </button>
          </>
        )}
      </footer>
    </div>
  )
}
