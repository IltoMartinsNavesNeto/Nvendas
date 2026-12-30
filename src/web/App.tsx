import { useState } from 'react'
import type { OrderItemRequest } from '../shared/contracts.ts'
import { formatCents } from '../shared/money.ts'
import { getErrorMessage } from './apiClient.ts'
import { AppHeader } from './components/AppHeader.tsx'
import { BottomDialog } from './components/BottomDialog.tsx'
import { ConfirmedOrder } from './components/ConfirmedOrder.tsx'
import { OrderHistory } from './components/OrderHistory.tsx'
import { OrderReview } from './components/OrderReview.tsx'
import { ProductCard } from './components/ProductCard.tsx'
import { toOrderItems, useCart } from './hooks/useCart.ts'
import { useCatalog } from './hooks/useCatalog.ts'
import { useCheckout } from './hooks/useCheckout.ts'

type DialogName = 'order' | 'history'

export function App() {
  const catalog = useCatalog()
  const cart = useCart()
  const checkout = useCheckout(cart)
  const [openDialog, setOpenDialog] = useState<DialogName | null>(null)
  const [repeatErrorMessage, setRepeatErrorMessage] = useState('')
  const [lastOrder] = checkout.orders

  async function repeatOrder(items: OrderItemRequest[]) {
    setRepeatErrorMessage('')
    try {
      const newItems = items.filter((item) => !cart.quantitiesByCode.has(item.productCode))
      const availableLines = await cart.replaceItems([...toOrderItems(cart.lines), ...newItems])
      if (availableLines.length > 0) setOpenDialog('order')
      else setRepeatErrorMessage('Os produtos desse pedido estão sem estoque.')
    } catch (error) {
      setRepeatErrorMessage(getErrorMessage(error))
    }
  }

  function openHistory() {
    setRepeatErrorMessage('')
    setOpenDialog('history')
  }

  function closeDialog() {
    if (checkout.isSending) return
    setOpenDialog(null)
    if (checkout.confirmation) catalog.reload()
    checkout.reset()
  }

  return (
    <>
      <AppHeader
        search={catalog.search}
        orderCount={checkout.orders.length}
        onSearchChange={catalog.changeSearch}
        onOpenOrders={openHistory}
      />

      <main>
        <h1 className="visuallyHidden">Produtos</h1>
        {catalog.store.isSimulation && (
          <p className="simulationNotice">Demonstração: produtos, estoque e Sankhya são simulados.</p>
        )}
        <nav className="categories" aria-label="Categorias">
          {['', ...catalog.store.categories].map((category) => (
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

        {lastOrder && cart.lines.length === 0 && (
          <button type="button" className="repeatButton" onClick={() => repeatOrder(lastOrder.items)}>
            Repetir último pedido
          </button>
        )}
        <p className="errorMessage" role="alert">
          {openDialog === null && repeatErrorMessage}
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
          <button type="button" className="primaryButton" onClick={() => setOpenDialog('order')}>
            <span>Ver pedido ({cart.lines.length})</span>
            <strong>{formatCents(cart.totalCents)}</strong>
          </button>
        </div>
      )}

      {openDialog && (
        <BottomDialog onClose={closeDialog}>
          {openDialog === 'history' && (
            <OrderHistory
              orders={checkout.orders}
              errorMessage={repeatErrorMessage}
              onRepeat={repeatOrder}
              onClose={closeDialog}
            />
          )}
          {openDialog === 'order' && checkout.confirmation && (
            <ConfirmedOrder confirmation={checkout.confirmation} onClose={closeDialog} />
          )}
          {openDialog === 'order' && !checkout.confirmation && (
            <OrderReview
              lines={cart.lines}
              totalCents={cart.totalCents}
              isSending={checkout.isSending}
              errorMessage={checkout.errorMessage}
              onQuantityChange={cart.changeQuantity}
              onSubmit={checkout.submitOrder}
              onClose={closeDialog}
            />
          )}
        </BottomDialog>
      )}
    </>
  )
}
