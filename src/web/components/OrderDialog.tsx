import { useEffect, useRef } from 'react'
import type { OrderConfirmation, Product } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'
import type { CartLine } from '../hooks/useCart.ts'
import { QuantityControl } from './QuantityControl.tsx'

interface OrderDialogProps {
  lines: CartLine[]
  totalCents: number
  confirmation: OrderConfirmation | null
  isSending: boolean
  errorMessage: string
  onQuantityChange: (product: Product, quantity: number) => void
  onSubmit: () => void
  onClose: () => void
}

export function OrderDialog(props: OrderDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog ref={dialogRef} className="orderDialog" aria-labelledby="orderTitle" onCancel={props.onClose}>
      {props.confirmation ? (
        <ConfirmedOrder confirmation={props.confirmation} onClose={props.onClose} />
      ) : (
        <OrderReview {...props} />
      )}
    </dialog>
  )
}

function OrderReview(props: OrderDialogProps) {
  const { lines, totalCents, isSending, errorMessage, onQuantityChange, onSubmit, onClose } = props
  return (
    <>
      <header>
        <h1 id="orderTitle">Seu pedido</h1>
        <button type="button" className="textButton" onClick={onClose}>
          Continuar comprando
        </button>
      </header>
      {lines.length === 0 && <p className="orderEmpty">Seu pedido está vazio.</p>}
      <ul className="orderLines">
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
          {isSending ? 'Conferindo preço e estoque…' : 'Fechar pedido'}
        </button>
      </footer>
    </>
  )
}

interface ConfirmedOrderProps {
  confirmation: OrderConfirmation
  onClose: () => void
}

function ConfirmedOrder({ confirmation, onClose }: ConfirmedOrderProps) {
  return (
    <div className="confirmedOrder" role="status">
      <img src="/logo.svg" alt="" width="72" height="72" />
      <h1 id="orderTitle">Falta só enviar</h1>
      <p>
        Pedido <strong>{confirmation.orderNumber}</strong>, {formatCents(confirmation.totalCents)}. Envie a
        mensagem para a loja confirmar.
      </p>
      <a className="primaryButton" href={confirmation.whatsappUrl} target="_blank" rel="noopener noreferrer">
        Enviar pelo WhatsApp
      </a>
      <button type="button" className="textButton" onClick={onClose}>
        Fazer outra venda
      </button>
    </div>
  )
}
