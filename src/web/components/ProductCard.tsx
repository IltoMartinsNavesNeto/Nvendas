import type { Product } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'
import { QuantityControl } from './QuantityControl.tsx'

interface ProductCardProps {
  product: Product
  quantity: number
  onQuantityChange: (product: Product, quantity: number) => void
}

export function ProductCard({ product, quantity, onQuantityChange }: ProductCardProps) {
  return (
    <li className={quantity > 0 ? 'productCard isSelected' : 'productCard'}>
      <div className="productDetails">
        <h2>{product.name}</h2>
        <p>
          Cód. {product.code}
          {product.stockQuantity > 0 && ` · ${product.stockQuantity} em estoque`}
          {product.quantityStep > 1 && ` · de ${product.quantityStep} em ${product.quantityStep}`}
        </p>
      </div>
      <div className="productPurchase">
        <p className="price">
          {formatCents(product.priceCents)} <small>/ {product.unit}</small>
        </p>
        <QuantityControl product={product} quantity={quantity} onChange={onQuantityChange} />
      </div>
    </li>
  )
}
