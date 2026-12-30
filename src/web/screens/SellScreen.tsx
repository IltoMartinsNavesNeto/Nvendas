import type { ReactNode } from 'react'
import { formatCents } from '../../shared/money.ts'
import { CategoryFilter } from '../components/CategoryFilter.tsx'
import { Icon } from '../components/Icon.tsx'
import { ProductCard } from '../components/ProductCard.tsx'
import { ProductList } from '../components/ProductList.tsx'
import { ProductSearch } from '../components/ProductSearch.tsx'
import type { Cart } from '../hooks/useCart.ts'
import { useCatalog } from '../hooks/useCatalog.ts'
import { getScreenLink } from '../hooks/useScreen.ts'

interface SellScreenProps {
  isSeller: boolean
  notice: string
  customerBar: ReactNode
  hideOutOfStock: boolean
  cart: Cart
  /** Em telas largas o pedido fica ao lado dos produtos. */
  orderPanel: ReactNode
  canRepeatOrder: boolean
  repeatErrorMessage: string
  onRepeatOrder: () => void
}

export function SellScreen(props: SellScreenProps) {
  const { isSeller, notice, customerBar, hideOutOfStock, cart, orderPanel } = props
  const { canRepeatOrder, repeatErrorMessage, onRepeatOrder } = props
  const catalog = useCatalog({ onlyInStock: hideOutOfStock })

  return (
    <div className={orderPanel ? 'sellLayout hasPanel' : 'sellLayout'}>
      <div className="sellCatalog">
        <h1>{isSeller ? 'Vender' : 'Comprar'}</h1>
        {notice && <p className="storeNotice">{notice}</p>}
        {customerBar}
        <ProductSearch search={catalog.search} onChange={catalog.changeSearch} />
        <CategoryFilter
          categories={catalog.categories}
          selectedCategory={catalog.category}
          onChange={catalog.changeCategory}
        />
        {canRepeatOrder && (
          <button type="button" className="repeatButton" onClick={onRepeatOrder}>
            <Icon name="repeat" />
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
      </div>
      {orderPanel && (
        <aside className="orderPanel" aria-labelledby="orderPanelTitle">
          {orderPanel}
        </aside>
      )}
      {!orderPanel && cart.lines.length > 0 && (
        <div className="orderBar">
          <a className="primaryButton" href={getScreenLink('cart')}>
            <span>Ver pedido ({cart.lines.length})</span>
            <strong className="numeric">{formatCents(cart.totalCents)}</strong>
          </a>
        </div>
      )}
    </div>
  )
}
