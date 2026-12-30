import type { ReactNode } from 'react'
import { formatCents } from '../../shared/money.ts'
import { CategoryFilter } from '../components/CategoryFilter.tsx'
import { ProductCard } from '../components/ProductCard.tsx'
import { ProductList } from '../components/ProductList.tsx'
import { ProductSearch } from '../components/ProductSearch.tsx'
import type { Cart } from '../hooks/useCart.ts'
import { useCatalog } from '../hooks/useCatalog.ts'

interface SellScreenProps {
  notice: string
  hideOutOfStock: boolean
  cart: Cart
  canRepeatOrder: boolean
  repeatErrorMessage: string
  renderHeader: (search: ReactNode) => ReactNode
  onRepeatOrder: () => void
  onOpenCart: () => void
}

export function SellScreen(props: SellScreenProps) {
  const { notice, cart, canRepeatOrder, repeatErrorMessage, renderHeader } = props
  const catalog = useCatalog({ onlyInStock: props.hideOutOfStock })

  return (
    <>
      {renderHeader(<ProductSearch search={catalog.search} onChange={catalog.changeSearch} />)}
      <main>
        <h1 className="visuallyHidden">Vender</h1>
        {notice && <p className="storeNotice">{notice}</p>}
        <CategoryFilter
          categories={catalog.categories}
          selectedCategory={catalog.category}
          onChange={catalog.changeCategory}
        />
        {canRepeatOrder && (
          <button type="button" className="repeatButton" onClick={props.onRepeatOrder}>
            Repetir último pedido
          </button>
        )}
        <p className="errorMessage" role="alert">
          {repeatErrorMessage}
        </p>
        <ProductList
          catalog={catalog}
          renderProduct={(product) => (
            <ProductCard
              key={product.code}
              product={product}
              quantity={cart.quantitiesByCode.get(product.code) ?? 0}
              onQuantityChange={cart.changeQuantity}
            />
          )}
        />
      </main>
      {cart.lines.length > 0 && (
        <div className="orderBar">
          <button type="button" className="primaryButton" onClick={props.onOpenCart}>
            <span>Ver pedido ({cart.lines.length})</span>
            <strong>{formatCents(cart.totalCents)}</strong>
          </button>
        </div>
      )}
    </>
  )
}
