import { useState } from 'react'
import type { Session } from '../../shared/contracts.ts'
import { getErrorMessage } from '../apiClient.ts'
import { Icon } from './Icon.tsx'

interface AccountPanelProps {
  session: Session
  onSignOut: () => Promise<void>
}

export function AccountPanel({ session, onSignOut }: AccountPanelProps) {
  const [errorMessage, setErrorMessage] = useState('')
  const roleName = session.role === 'seller' ? 'Vendas' : 'Compras'
  return (
    <section className="accountPanel" aria-label="Sua conta">
      <span className="accountIcon">
        <Icon name="user" />
      </span>
      <div>
        <h2>{session.userName}</h2>
        <p>
          {roleName} · {session.customer.name}
        </p>
      </div>
      <button
        type="button"
        className="secondaryButton"
        onClick={() => onSignOut().catch((error) => setErrorMessage(getErrorMessage(error)))}
      >
        <Icon name="signOut" />
        Sair
      </button>
      {errorMessage && (
        <p className="errorMessage" role="alert">
          {errorMessage}
        </p>
      )}
    </section>
  )
}
