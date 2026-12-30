import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import type { StoreInfo, UserRole } from '../../shared/contracts.ts'
import { getErrorMessage } from '../apiClient.ts'
import { Icon, type IconName } from '../components/Icon.tsx'
import { LoopMark, type LoopStage } from '../components/LoopMark.tsx'
import { StoreFooter } from '../components/StoreFooter.tsx'

const minLoginLength = 3

const promises: { icon: IconName; text: string }[] = [
  { icon: 'tag', text: 'O preço da sua tabela' },
  { icon: 'box', text: 'O estoque de agora' },
  { icon: 'shield', text: 'O crédito conferido antes de fechar' },
]

const demoProfiles: { role: UserRole; icon: IconName; title: string; description: string }[] = [
  { role: 'buyer', icon: 'bag', title: 'Comprador', description: 'Compra para a própria empresa' },
  { role: 'seller', icon: 'user', title: 'Vendedor', description: 'Atende três clientes e dá desconto' },
]

function getGreeting(hour = new Date().getHours()): string {
  if (hour >= 5 && hour < 12) return 'Bom dia'
  return hour >= 12 && hour < 18 ? 'Boa tarde' : 'Boa noite'
}

function getStage(login: string, password: string, isSending: boolean): LoopStage {
  if (isSending) return 'sending'
  if (login.trim().length < minLoginLength) return 'empty'
  return password ? 'full' : 'half'
}

interface LoginScreenProps {
  store: StoreInfo
  onSignIn: (login: string, password: string) => Promise<void>
  onSignInToDemo: (role: UserRole) => Promise<void>
}

export function LoginScreen({ store, onSignIn, onSignInToDemo }: LoginScreenProps) {
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [hasCapsLock, setHasCapsLock] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const passwordRef = useRef<HTMLInputElement>(null)

  async function enter(openSession: () => Promise<void>) {
    setErrorMessage('')
    setIsSending(true)
    try {
      await openSession()
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
      setPassword('')
      setIsSending(false)
      passwordRef.current?.focus()
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!isSending) void enter(() => onSignIn(login, password))
  }

  const checkCapsLock = (event: KeyboardEvent) => setHasCapsLock(event.getModifierState('CapsLock'))

  return (
    <main className="loginScreen">
      <section className="loginStage">
        <LoopMark stage={getStage(login, password, isSending)} />
        <div className="loginPitch">
          <p className="loginHeadline">Venda sem parar.</p>
          <ul>
            {promises.map(({ icon, text }) => (
              <li key={icon}>
                <Icon name={icon} />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="loginPanel">
        <div className="loginContent">
          <h1>{getGreeting()}</h1>
          <p className="loginLead">Entre no Nvendas para comprar ou vender.</p>

          <form onSubmit={submit}>
            <label className="textField">
              <span>Usuário</span>
              <input
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
                maxLength={60}
                value={login}
                onChange={(event) => setLogin(event.target.value)}
              />
            </label>
            <div className="passwordField">
              <label className="textField">
                <span>Senha</span>
                <input
                  ref={passwordRef}
                  name="password"
                  type={isPasswordVisible ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  maxLength={200}
                  aria-describedby="passwordHint"
                  value={password}
                  onKeyDown={checkCapsLock}
                  onKeyUp={checkCapsLock}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              <button
                type="button"
                className="iconButton"
                aria-label={isPasswordVisible ? 'Esconder senha' : 'Mostrar senha'}
                onClick={() => setIsPasswordVisible(!isPasswordVisible)}
              >
                <Icon name={isPasswordVisible ? 'eyeOff' : 'eye'} />
              </button>
            </div>
            <p id="passwordHint" className="hint" aria-live="polite">
              {hasCapsLock ? 'Caps Lock está ligado.' : ''}
            </p>
            <p className="errorMessage" role="alert">
              {errorMessage}
            </p>
            <button type="submit" className="primaryButton" disabled={isSending}>
              {isSending ? 'Entrando…' : 'Entrar'}
            </button>
          </form>

          {store.isDemo ? (
            <div className="demoAccess">
              <h2>Conhecer sem cadastro</h2>
              <div>
                {demoProfiles.map(({ role, icon, title, description }) => (
                  <button key={role} type="button" disabled={isSending} onClick={() => enter(() => onSignInToDemo(role))}>
                    <Icon name={icon} />
                    <span>
                      <strong>{title}</strong>
                      <small>{description}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="hint">Esqueceu a senha ou ainda não tem acesso? Fale com a loja.</p>
          )}
        </div>
        <StoreFooter store={store} />
      </section>
    </main>
  )
}
