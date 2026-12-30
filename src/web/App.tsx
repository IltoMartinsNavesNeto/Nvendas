import { StatusScreen } from './components/StatusScreen.tsx'
import { usePreferences } from './hooks/usePreferences.ts'
import { useSession } from './hooks/useSession.ts'
import { useStore } from './hooks/useStore.ts'
import { LoginScreen } from './screens/LoginScreen.tsx'
import { Workspace } from './Workspace.tsx'

export function App() {
  const store = useStore()
  const preferences = usePreferences()
  const { state, retry, signIn, signInToDemo, signOut, changeCustomer } = useSession()

  if (state.status !== 'ready') return <StatusScreen isOffline={state.status === 'offline'} onRetry={retry} />
  if (!state.session) return <LoginScreen store={store} onSignIn={signIn} onSignInToDemo={signInToDemo} />
  return (
    <Workspace
      // Carrinho, prazos e pedidos são de um cliente; trocar de cliente recomeça tudo.
      key={`${state.session.login}.${state.session.customer.code}`}
      session={state.session}
      store={store}
      preferences={preferences}
      onSignOut={signOut}
      onChangeCustomer={changeCustomer}
    />
  )
}
