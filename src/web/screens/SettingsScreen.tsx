import type { Session } from '../../shared/contracts.ts'
import { AccountPanel } from '../components/AccountPanel.tsx'
import { ClearOrders } from '../components/ClearOrders.tsx'
import type { IconName } from '../components/Icon.tsx'
import { OptionGroup } from '../components/OptionGroup.tsx'
import type { Preferences, TextSize, ThemeChoice } from '../preferences.ts'

const themeOptions: { value: ThemeChoice; label: string; icon: IconName }[] = [
  { value: 'light', label: 'Claro', icon: 'sun' },
  { value: 'dark', label: 'Escuro', icon: 'moon' },
  { value: 'auto', label: 'Automático', icon: 'device' },
]

const textSizeOptions: { value: TextSize; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'large', label: 'Grande' },
]

interface SettingsScreenProps {
  session: Session
  onSignOut: () => Promise<void>
  preferences: Preferences
  orderCount: number
  onChange: (changes: Partial<Preferences>) => void
  onClearOrders: () => void
}

export function SettingsScreen(props: SettingsScreenProps) {
  const { session, preferences, orderCount, onSignOut, onChange, onClearOrders } = props
  return (
    <>
      <h1>Ajustes</h1>
      <AccountPanel session={session} onSignOut={onSignOut} />
      <div className="settingsLayout">
        <OptionGroup
          title="Fundo"
          name="theme"
          options={themeOptions}
          selectedValue={preferences.theme}
          onChange={(theme) => onChange({ theme })}
        />
        <OptionGroup
          title="Tamanho do texto"
          name="textSize"
          options={textSizeOptions}
          selectedValue={preferences.textSize}
          onChange={(textSize) => onChange({ textSize })}
        />
        <fieldset className="settingsGroup">
          <legend>Produtos</legend>
          <label className="settingsSwitch">
            Esconder produtos sem estoque
            <input
              type="checkbox"
              role="switch"
              checked={preferences.hideOutOfStock}
              onChange={(event) => onChange({ hideOutOfStock: event.target.checked })}
            />
          </label>
        </fieldset>
        <section className="settingsGroup">
          <h2>Pedidos neste aparelho</h2>
          <ClearOrders orderCount={orderCount} onClear={onClearOrders} />
        </section>
      </div>
      <p className="hint">Os ajustes ficam salvos só neste aparelho.</p>
    </>
  )
}
