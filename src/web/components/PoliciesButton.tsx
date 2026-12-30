import { useState, type ReactNode } from 'react'
import type { StoreInfo } from '../../shared/contracts.ts'
import { BottomDialog } from './BottomDialog.tsx'
import { StoreConditions } from './StoreConditions.tsx'

interface PoliciesButtonProps {
  store: StoreInfo
  className: string
  /** Necessário quando o conteúdo é só um ícone. */
  label?: string
  children: ReactNode
}

export function PoliciesButton({ store, className, label, children }: PoliciesButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <button type="button" className={className} aria-label={label} title={label} onClick={() => setIsOpen(true)}>
        {children}
      </button>
      {isOpen && (
        <BottomDialog onClose={() => setIsOpen(false)}>
          <StoreConditions store={store} onClose={() => setIsOpen(false)} />
        </BottomDialog>
      )}
    </>
  )
}
