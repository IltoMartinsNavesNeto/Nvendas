import { useEffect, useRef, type ReactNode } from 'react'

interface BottomDialogProps {
  children: ReactNode
  onClose: () => void
}

export function BottomDialog({ children, onClose }: BottomDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="bottomDialog"
      aria-labelledby="dialogTitle"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        // O conteúdo cobre toda a caixa, então só o fundo escuro chega aqui como alvo.
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="dialogContent">{children}</div>
    </dialog>
  )
}
