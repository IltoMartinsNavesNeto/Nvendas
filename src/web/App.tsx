import { useEffect, useRef, useState } from 'react'
import type { OrderItemRequest } from '../shared/contracts.ts'
import { getErrorMessage } from './apiClient.ts'
import { AppHeader } from './components/AppHeader.tsx'
import { BottomDialog } from './components/BottomDialog.tsx'
import { ConfirmedOrder } from './components/ConfirmedOrder.tsx'
import { OrderReview } from './components/OrderReview.tsx'
import { toOrderItems, useCart } from './hooks/useCart.ts'
import { useCheckout } from './hooks/useCheckout.ts'
import { useMediaQuery } from './hooks/useMediaQuery.ts'
import { usePreferences } from './hooks/usePreferences.ts'
import { getScreenTitle, openScreen, replaceScreen, useScreen } from './hooks/useScreen.ts'
import { useStore } from './hooks/useStore.ts'
import { HomeScreen } from './screens/HomeScreen.tsx'
import { OrdersScreen } from './screens/OrdersScreen.tsx'
import { ProductsScreen } from './screens/ProductsScreen.tsx'
import { SellScreen } from './screens/SellScreen.tsx'
import { SettingsScreen } from './screens/SettingsScreen.tsx'

export function App() {
  const screenName = useScreen()
  // O carrinho abre sobre a tela de venda, sem trocar o que está atrás.
  const currentScreen = screenName === 'cart' ? 'sell' : screenName
  const isWide = useMediaQuery('(min-width: 64rem)')
  const store = useStore()
  const { preferences, isDark, changePreferences } = usePreferences()
  const cart = useCart()
  const checkout = useCheckout(cart)
  const [repeatErrorMessage, setRepeatErrorMessage] = useState('')
  const [lastOrder] = checkout.orders
  const mainRef = useRef<HTMLElement>(null)
  const previousScreenRef = useRef(currentScreen)

  useEffect(() => {
    document.title = getScreenTitle(screenName)
  }, [screenName])

  useEffect(() => {
    if (previousScreenRef.current === currentScreen) return
    previousScreenRef.current = currentScreen
    setRepeatErrorMessage('')
    scrollTo(0, 0)
    mainRef.current?.focus({ preventScroll: true })
  }, [currentScreen])

  async function repeatOrder(items: OrderItemRequest[]) {
    setRepeatErrorMessage('')
    try {
      const newItems = items.filter((item) => !cart.quantitiesByCode.has(item.productCode))
      const availableLines = await cart.replaceItems([...toOrderItems(cart.lines), ...newItems])
      if (availableLines.length > 0) openScreen('cart')
      else setRepeatErrorMessage('Os produtos desse pedido estão sem estoque.')
    } catch (error) {
      setRepeatErrorMessage(getErrorMessage(error))
    }
  }

  function returnToProducts() {
    if (checkout.isSending) return
    checkout.reset()
    replaceScreen('sell')
  }

  const orderReviewProps = {
    lines: cart.lines,
    totalCents: cart.totalCents,
    isSending: checkout.isSending,
    errorMessage: checkout.errorMessage,
    onQuantityChange: cart.changeQuantity,
    onSubmit: checkout.submitOrder,
  }

  return (
    <>
      <AppHeader
        currentScreen={currentScreen}
        cartItemCount={cart.lines.length}
        isDark={isDark}
        onToggleTheme={() => changePreferences({ theme: isDark ? 'light' : 'dark' })}
      />

      <main ref={mainRef} tabIndex={-1}>
        {currentScreen === 'home' && (
          <HomeScreen
            notice={store.notice}
            cartItemCount={cart.lines.length}
            cartTotalCents={cart.totalCents}
            orderCount={checkout.orders.length}
          />
        )}
        {currentScreen === 'sell' && (
          <SellScreen
            // Cada venda muda o estoque, então a tela recomeça e lê os produtos de novo.
            key={checkout.finishedOrderCount}
            notice={store.notice}
            hideOutOfStock={preferences.hideOutOfStock}
            cart={cart}
            orderPanel={isWide && <OrderReview {...orderReviewProps} titleId="orderPanelTitle" />}
            canRepeatOrder={lastOrder !== undefined && cart.lines.length === 0}
            repeatErrorMessage={repeatErrorMessage}
            onRepeatOrder={() => lastOrder && repeatOrder(lastOrder.items)}
          />
        )}
        {currentScreen === 'products' && (
          <ProductsScreen
            priceTables={store.priceTables}
            orderPriceTableCode={store.orderPriceTableCode}
            hideOutOfStock={preferences.hideOutOfStock}
          />
        )}
        {currentScreen === 'orders' && (
          <OrdersScreen orders={checkout.orders} errorMessage={repeatErrorMessage} onRepeat={repeatOrder} />
        )}
        {currentScreen === 'settings' && (
          <SettingsScreen
            preferences={preferences}
            orderCount={checkout.orders.length}
            onChange={changePreferences}
            onClearOrders={checkout.clearOrders}
          />
        )}
      </main>

      {checkout.confirmation && (
        <BottomDialog onClose={returnToProducts}>
          <ConfirmedOrder confirmation={checkout.confirmation} onClose={returnToProducts} />
        </BottomDialog>
      )}
      {!checkout.confirmation && screenName === 'cart' && !isWide && (
        <BottomDialog onClose={returnToProducts}>
          <OrderReview {...orderReviewProps} titleId="dialogTitle" onClose={returnToProducts} />
        </BottomDialog>
      )}
    </>
  )
}
