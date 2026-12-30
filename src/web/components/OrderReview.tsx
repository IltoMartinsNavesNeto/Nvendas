import type { Product } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'
import type { CartLine } from '../hooks/useCart.ts'
import { QuantityControl } from './QuantityControl.tsx'

interface OrderReviewProps {
  lines: CartLine[]
  totalCents: number
  isSending: boolean
  errorMessage: string
  onQuantityChange: (product: Product, quantity: number) => void
  onSubmit: () => void
  onClose: () => void
}

export function OrderReview(props: OrderReviewProps) {
  const { lines, totalCents, isSending, errorMessage, onQuantityChange, onSubmit, onClose } = props
  return (
    <>
      <header>
        <h1 id="dialogTitle">Seu pedido</h1>
        <button type="button" className="textButton" disabled={isSending} onClick={onClose}>
          Continuar comprando
        </button>
      </header>
      {lines.length === 0 && <p className="dialogEmpty">Seu pedido está vazio.</p>}
      <fieldset className="dialogList" disabled={isSending}>
        <legend className="visuallyHidden">Itens do pedido</legend>
        <ul>
          {lines.map(({ product, quantity }) => (
            <li key={product.code}>
              <div>
                <h2>{product.name}</h2>
                <p>{formatCents(product.priceCents * quantity)}</p>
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
        <p className="orderTotal">
          <span>Total</span>
          <strong>{formatCents(totalCents)}</strong>
        </p>
        <button
          type="button"
          className="primaryButton"
          disabled={isSending || lines.length === 0}
          onClick={onSubmit}
        >
          {isSending ? 'Lançando no Sankhya…' : 'Confirmar pedido'}
        </button>
      </footer>
    </>
  )
}
