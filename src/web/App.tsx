import { useState } from 'react'
import { formatCents } from '../shared/money.ts'
import { getErrorMessage } from './apiClient.ts'
import { OrderDialog } from './components/OrderDialog.tsx'
import { ProductCard } from './components/ProductCard.tsx'
import { useCart } from './hooks/useCart.ts'
import { useCatalog } from './hooks/useCatalog.ts'
import { useCheckout } from './hooks/useCheckout.ts'
import { readStoredItems } from './orderStorage.ts'

export function App() {
  const catalog = useCatalog()
  const cart = useCart()
  const checkout = useCheckout(cart)
  const [isOrderOpen, setIsOrderOpen] = useState(false)
  const [repeatErrorMessage, setRepeatErrorMessage] = useState('')
  const lastOrderItems = readStoredItems('nvendas.lastOrder')
  const canRepeatOrder = lastOrderItems.length > 0 && cart.lines.length === 0

  async function repeatLastOrder() {
    setRepeatErrorMessage('')
    try {
      const availableLines = await cart.replaceItems(lastOrderItems)
      if (availableLines.length > 0) setIsOrderOpen(true)
      else setRepeatErrorMessage('Os produtos do último pedido estão sem estoque.')
    } catch (error) {
      setRepeatErrorMessage(getErrorMessage(error))
    }
  }

  function closeOrder() {
    setIsOrderOpen(false)
    if (checkout.confirmation) catalog.reload()
    checkout.reset()
  }

  return (
    <>
      <header className="appHeader">
        <div className="brand">
          <img src="/logo.svg" alt="" width="40" height="40" />
          <span>vendas</span>
          <span className="visuallyHidden">Nvendas</span>
        </div>
        <input
          type="search"
          aria-label="Buscar produto por nome ou código"
          placeholder="Nome ou código do produto"
          maxLength={80}
          value={catalog.search}
          onChange={(event) => catalog.changeSearch(event.target.value)}
        />
      </header>

      <main>
        <h1 className="visuallyHidden">Produtos</h1>
        <nav className="categories" aria-label="Categorias">
          {['', ...catalog.categories].map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={catalog.category === category}
              onClick={() => catalog.changeCategory(category)}
            >
              {category || 'Todos'}
            </button>
          ))}
        </nav>

        {canRepeatOrder && (
          <button type="button" className="repeatButton" onClick={repeatLastOrder}>
            Repetir último pedido
          </button>
        )}
        <p className="errorMessage" role="alert">
          {repeatErrorMessage}
        </p>

        <ul className="productList" aria-busy={catalog.isLoading}>
          {catalog.products.map((product) => (
            <ProductCard
              key={product.code}
              product={product}
              quantity={cart.quantitiesByCode.get(product.code) ?? 0}
              onQuantityChange={cart.changeQuantity}
            />
          ))}
        </ul>

        <div className="listStatus" role="status">
          {catalog.isLoading && <p>Carregando produtos…</p>}
          {catalog.errorMessage && (
            <>
              <p>{catalog.errorMessage}</p>
              <button type="button" className="secondaryButton" onClick={catalog.reload}>
                Tentar de novo
              </button>
            </>
          )}
          {!catalog.isLoading && !catalog.errorMessage && catalog.products.length === 0 && (
            <p>Nenhum produto encontrado. Tente outro nome ou o código.</p>
          )}
          {!catalog.isLoading && !catalog.errorMessage && catalog.hasNextPage && (
            <button type="button" className="secondaryButton" onClick={catalog.loadNextPage}>
              Mostrar mais produtos
            </button>
          )}
        </div>
      </main>

      {cart.lines.length > 0 && (
        <div className="orderBar">
          <button type="button" className="primaryButton" onClick={() => setIsOrderOpen(true)}>
            <span>Ver pedido ({cart.lines.length})</span>
            <strong>{formatCents(cart.totalCents)}</strong>
          </button>
        </div>
      )}

      {isOrderOpen && (
        <OrderDialog
          lines={cart.lines}
          totalCents={cart.totalCents}
          confirmation={checkout.confirmation}
          isSending={checkout.isSending}
          errorMessage={checkout.errorMessage}
          onQuantityChange={cart.changeQuantity}
          onSubmit={checkout.submitOrder}
          onClose={closeOrder}
        />
      )}
    </>
  )
}
