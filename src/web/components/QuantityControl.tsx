import type { Product } from '../../shared/contracts.ts'
import { Icon } from './Icon.tsx'

interface QuantityControlProps {
  product: Product
  quantity: number
  onChange: (product: Product, quantity: number) => void
}

export function QuantityControl({ product, quantity, onChange }: QuantityControlProps) {
  const { quantityStep, stockQuantity } = product
  if (stockQuantity < quantityStep) return <span className="unavailable">Sem estoque</span>

  if (quantity === 0) {
    return (
      <button
        type="button"
        className="addButton"
        aria-label={`Adicionar ${product.name}`}
        onClick={() => onChange(product, quantityStep)}
      >
        <Icon name="plus" />
        Adicionar
      </button>
    )
  }

  return (
    <div className="quantityControl" role="group" aria-label={`Quantidade de ${product.name}`}>
      <button type="button" aria-label="Diminuir" onClick={() => onChange(product, quantity - quantityStep)}>
        <Icon name="minus" />
      </button>
      <input
        inputMode="numeric"
        aria-label="Quantidade"
        value={quantity}
        // Em caixa fechada, digitar um algarismo por vez cairia em múltiplos errados.
        readOnly={quantityStep > 1}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          const typedQuantity = Number(event.target.value.replace(/\D/g, ''))
          if (typedQuantity > 0) onChange(product, typedQuantity)
        }}
      />
      <button
        type="button"
        aria-label="Aumentar"
        disabled={quantity + quantityStep > stockQuantity}
        onClick={() => onChange(product, quantity + quantityStep)}
      >
        <Icon name="plus" />
      </button>
    </div>
  )
}
