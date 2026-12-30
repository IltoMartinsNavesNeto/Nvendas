import { useEffect, useState } from 'react'
import type { StoreInfo } from '../../shared/contracts.ts'
import { fetchStore } from '../apiClient.ts'

export function useStore(): StoreInfo {
  const [store, setStore] = useState<StoreInfo>({
    company: { name: '', document: '', address: '', email: '', whatsappNumber: '' },
    notice: '',
    isDemo: false,
    minimumOrderCents: 0,
    minimumInstallmentCents: 0,
  })

  useEffect(() => {
    // Sem esses dados a busca e a venda continuam funcionando, então a falha não interrompe a tela.
    fetchStore().then(setStore, () => undefined)
  }, [])

  return store
}
