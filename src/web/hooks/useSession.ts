import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Session, UserRole } from '../../shared/contracts.ts'
import {
  changeCustomer,
  fetchSession,
  sessionEndedEvent,
  signIn,
  signInToDemo,
  signOut,
} from '../apiClient.ts'

type SessionState = { status: 'loading' } | { status: 'offline' } | { status: 'ready'; session: Session | null }

/** Leva o símbolo do login até o cabeçalho, e de volta, quando o navegador sabe animar a troca. */
function animateScreenChange(update: () => void): void {
  const canAnimate = 'startViewTransition' in document && !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!canAnimate) return update()
  // Com a aba escondida o navegador pula a animação e avisa por erro; a troca acontece igual.
  document.startViewTransition(() => flushSync(update)).ready.catch(() => undefined)
}

export function useSession() {
  const [state, setState] = useState<SessionState>({ status: 'loading' })
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let isCurrent = true
    fetchSession().then(
      (session) => isCurrent && setState({ status: 'ready', session }),
      () => isCurrent && setState({ status: 'offline' }),
    )
    return () => {
      isCurrent = false
    }
  }, [reloadCount])

  useEffect(() => {
    const endSession = () => setState({ status: 'ready', session: null })
    addEventListener(sessionEndedEvent, endSession)
    return () => removeEventListener(sessionEndedEvent, endSession)
  }, [])

  const openSession = (session: Session | null) => animateScreenChange(() => setState({ status: 'ready', session }))

  return {
    state,
    retry: () => {
      setState({ status: 'loading' })
      setReloadCount((count) => count + 1)
    },
    signIn: async (login: string, password: string) => openSession(await signIn(login, password)),
    signInToDemo: async (role: UserRole) => openSession(await signInToDemo(role)),
    signOut: async () => {
      await signOut()
      openSession(null)
    },
    changeCustomer: async (customerCode: string) => {
      const session = await changeCustomer(customerCode)
      setState({ status: 'ready', session })
    },
  }
}
