import { useEffect, useRef, useState } from 'react'
import type { OrderItemRequest, Session, StoreInfo } from '../shared/contracts.ts'
import { getErrorMessage } from './apiClient.ts'
import { AppHeader } from './components/AppHeader.tsx'
import { BottomDialog } from './components/BottomDialog.tsx'
import { ConfirmedOrder } from './components/ConfirmedOrder.tsx'
import { CustomerBar } from './components/CustomerBar.tsx'
import { OrderReview } from './components/OrderReview.tsx'
import { StoreFooter } from './components/StoreFooter.tsx'
import { toOrderItems, useCart } from './hooks/useCart.ts'
import { useCheckout } from './hooks/useCheckout.ts'
import { useMediaQuery } from './hooks/useMediaQuery.ts'
import type { usePreferences } from './hooks/usePreferences.ts'
import { getScreenTitle, openScreen, replaceScreen, useScreen } from './hooks/useScreen.ts'
import { createOrderStorage } from './orderStorage.ts'
import { HomeScreen } from './screens/HomeScreen.tsx'
import { OrdersScreen } from './screens/OrdersScreen.tsx'
import { ProductsScreen } from './screens/ProductsScreen.tsx'
import { SellScreen } from './screens/SellScreen.tsx'
import { SettingsScreen } from './screens/SettingsScreen.tsx'

interface WorkspaceProps {
  session: Session
  store: StoreInfo
  preferences: ReturnType<typeof usePreferences>
  onSignOut: () => Promise<void>
  onChangeCustomer: (customerCode: string) => Promise<void>
}

export function Workspace({ session, store, preferences: preferenceState, onSignOut, onChangeCustomer }: WorkspaceProps) {
  const screenName = useScreen()
  // O carrinho abre sobre a tela de venda, sem trocar o que está atrás.
  const currentScreen = screenName === 'cart' ? 'sell' : screenName
  const isWide = useMediaQuery('(min-width: 64rem)')
  const { preferences, isDark, changePreferences } = preferenceState
  const [storage] = useState(() => createOrderStorage(session.login, session.customer.code))
  const cart = useCart(storage)
  const checkout = useCheckout(cart, session, storage)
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

  const isSeller = session.role === 'seller'
  const orderReviewProps = { session, cart, checkout }
  const customerBar = <CustomerBar session={session} onChangeCustomer={onChangeCustomer} />

  return (
    <>
      <AppHeader
        store={store}
        isSeller={isSeller}
        currentScreen={currentScreen}
        cartItemCount={cart.lines.length}
        isDark={isDark}
        onToggleTheme={() => changePreferences({ theme: isDark ? 'light' : 'dark' })}
      />

      <main ref={mainRef} tabIndex={-1}>
        {currentScreen === 'home' && (
          <HomeScreen
            isSeller={isSeller}
            customerBar={customerBar}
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
            isSeller={isSeller}
            notice={store.notice}
            customerBar={customerBar}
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
            priceTables={session.priceTables}
            orderPriceTableCode={session.orderPriceTableCode}
            hideOutOfStock={preferences.hideOutOfStock}
          />
        )}
        {currentScreen === 'orders' && (
          <OrdersScreen
            orders={checkout.orders}
            storeWhatsappNumber={store.company.whatsappNumber}
            errorMessage={repeatErrorMessage}
            onRepeat={repeatOrder}
          />
        )}
        {currentScreen === 'settings' && (
          <SettingsScreen
            session={session}
            onSignOut={onSignOut}
            preferences={preferences}
            orderCount={checkout.orders.length}
            onChange={changePreferences}
            onClearOrders={checkout.clearOrders}
          />
        )}
        {(currentScreen === 'home' || currentScreen === 'settings') && <StoreFooter store={store} />}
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
