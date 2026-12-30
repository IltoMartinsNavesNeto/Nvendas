import type { StoreInfo } from '../../shared/contracts.ts'
import { Icon } from './Icon.tsx'
import { PoliciesButton } from './PoliciesButton.tsx'

export function StoreFooter({ store }: { store: StoreInfo }) {
  const { name, document } = store.company
  return (
    <footer className="storeFooter">
      <p>{name ? [name, document && `CNPJ ${document}`].filter(Boolean).join(' · ') : 'Nvendas'}</p>
      <PoliciesButton store={store} className="quietButton">
        <Icon name="shield" />
        Nossas políticas
      </PoliciesButton>
    </footer>
  )
}
