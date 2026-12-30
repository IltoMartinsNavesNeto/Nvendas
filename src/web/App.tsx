import { useState, type ReactNode } from 'react'
import type { OrderItemRequest } from '../shared/contracts.ts'
import { getErrorMessage } from './apiClient.ts'
import { AppHeader } from './components/AppHeader.tsx'
import { BottomDialog } from './components/BottomDialog.tsx'
import { ConfirmedOrder } from './components/ConfirmedOrder.tsx'
import { OrderHistory } from './components/OrderHistory.tsx'
import { OrderReview } from './components/OrderReview.tsx'
import { toOrderItems, useCart } from './hooks/useCart.ts'
import { useCheckout } from './hooks/useCheckout.ts'
import { usePreferences } from './hooks/usePreferences.ts'
import { openScreen, useScreen } from './hooks/useScreen.ts'
import { useStore } from './hooks/useStore.ts'
import { HomeScreen } from './screens/HomeScreen.tsx'
import { ProductsScreen } from './screens/ProductsScreen.tsx'
import { SellScreen } from './screens/SellScreen.tsx'
import { SettingsScreen } from './screens/SettingsScreen.tsx'

type DialogName = 'order' | 'history'

export function App() {
  const screenName = useScreen()
  const store = useStore()
  const { preferences, isDark, changePreferences } = usePreferences()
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
    checkout.reset()
  }

  function continueSelling() {
    closeDialog()
    openScreen('sell')
  }

  function renderHeader(children?: ReactNode) {
    return (
      <AppHeader
        isDark={isDark}
        onToggleTheme={() => changePreferences({ theme: isDark ? 'light' : 'dark' })}
        orderCount={checkout.orders.length}
        onOpenOrders={openHistory}
      >
        {children}
      </AppHeader>
    )
  }

  return (
    <>
      {screenName === 'home' && (
        <>
          {renderHeader()}
          <HomeScreen
            notice={store.notice}
            cartItemCount={cart.lines.length}
            cartTotalCents={cart.totalCents}
            orderCount={checkout.orders.length}
            onOpenCart={() => setOpenDialog('order')}
            onOpenOrders={openHistory}
          />
        </>
      )}
      {screenName === 'sell' && (
        <SellScreen
          // Cada venda muda o estoque, então a tela recomeça e lê os produtos de novo.
          key={checkout.finishedOrderCount}
          notice={store.notice}
          hideOutOfStock={preferences.hideOutOfStock}
          cart={cart}
          canRepeatOrder={lastOrder !== undefined && cart.lines.length === 0}
          repeatErrorMessage={openDialog === null ? repeatErrorMessage : ''}
          renderHeader={renderHeader}
          onRepeatOrder={() => lastOrder && repeatOrder(lastOrder.items)}
          onOpenCart={() => setOpenDialog('order')}
        />
      )}
      {screenName === 'products' && (
        <ProductsScreen
          priceTables={store.priceTables}
          orderPriceTableCode={store.orderPriceTableCode}
          hideOutOfStock={preferences.hideOutOfStock}
          renderHeader={renderHeader}
        />
      )}
      {screenName === 'settings' && (
        <>
          {renderHeader()}
          <SettingsScreen
            preferences={preferences}
            orderCount={checkout.orders.length}
            onChange={changePreferences}
            onClearOrders={checkout.clearOrders}
          />
        </>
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
            <ConfirmedOrder confirmation={checkout.confirmation} onClose={continueSelling} />
          )}
          {openDialog === 'order' && !checkout.confirmation && (
            <OrderReview
              lines={cart.lines}
              totalCents={cart.totalCents}
              isSending={checkout.isSending}
              errorMessage={checkout.errorMessage}
              onQuantityChange={cart.changeQuantity}
              onSubmit={checkout.submitOrder}
              onClose={continueSelling}
            />
          )}
        </BottomDialog>
      )}
    </>
  )
}
