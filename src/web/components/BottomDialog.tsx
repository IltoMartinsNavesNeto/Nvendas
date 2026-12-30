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
    <dialog ref={dialogRef} className="bottomDialog" aria-labelledby="dialogTitle" onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}>
      {children}
    </dialog>
  )
}
