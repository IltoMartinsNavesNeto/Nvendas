import { useState } from 'react'

interface ClearOrdersProps {
  orderCount: number
  onClear: () => void
}

export function ClearOrders({ orderCount, onClear }: ClearOrdersProps) {
  const [isConfirming, setIsConfirming] = useState(false)

  if (orderCount === 0) return <p className="settingsHint">Nenhum pedido salvo neste aparelho.</p>

  if (!isConfirming) {
    return (
      <button type="button" className="secondaryButton" onClick={() => setIsConfirming(true)}>
        Apagar lista de pedidos ({orderCount})
      </button>
    )
  }

  return (
    <div role="alert">
      <p>Apagar a lista deste aparelho? Não dá para desfazer. Os pedidos continuam no Sankhya.</p>
      <div className="settingsActions">
        <button type="button" className="dangerButton" onClick={onClear}>
          Apagar
        </button>
        <button type="button" className="secondaryButton" onClick={() => setIsConfirming(false)}>
          Cancelar
        </button>
      </div>
    </div>
  )
}
