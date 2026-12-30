import type { Product } from '../../shared/contracts.ts'
import { formatCents } from '../../shared/money.ts'

export function ProductInfoCard({ product }: { product: Product }) {
  return (
    <li className="productCard">
      <div className="productDetails">
        <h2>{product.name}</h2>
        <p>
          Cód. {product.code} · {product.category}
        </p>
      </div>
      <div className="productPurchase">
        <p className="price">
          {formatCents(product.priceCents)} <small>/ {product.unit}</small>
        </p>
        <span className={product.stockQuantity > 0 ? 'stockQuantity' : 'unavailable'}>
          {product.stockQuantity > 0 ? `${product.stockQuantity} em estoque` : 'Sem estoque'}
        </span>
      </div>
    </li>
  )
}
