import { useState } from 'react'
import type { StoreInfo } from '../../shared/contracts.ts'
import { BottomDialog } from './BottomDialog.tsx'
import { StoreConditions } from './StoreConditions.tsx'

export function StoreFooter({ store }: { store: StoreInfo }) {
  const [isOpen, setIsOpen] = useState(false)
  const { name, document } = store.company
  return (
    <footer className="storeFooter">
      <p>{name ? [name, document && `CNPJ ${document}`].filter(Boolean).join(' · ') : 'Nvendas'}</p>
      <button type="button" className="quietButton" onClick={() => setIsOpen(true)}>
        Condições de venda e privacidade
      </button>
      {isOpen && (
        <BottomDialog onClose={() => setIsOpen(false)}>
          <StoreConditions store={store} onClose={() => setIsOpen(false)} />
        </BottomDialog>
      )}
    </footer>
  )
}
