import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import type { SessionStatus } from '../../shared/contracts.ts'
import type { AccountService } from '../accountService.ts'
import { RequestError } from '../apiError.ts'
import type { DemoUserRepository } from '../auth/demoUserRepository.ts'
import { LoginAttempts } from '../auth/loginAttempts.ts'
import { verifyPassword } from '../auth/passwordHash.ts'
import { sessionDurationSeconds, type Account, type SessionTokens } from '../auth/sessionTokens.ts'
import { normalizeLogin, type User, type UserRepository } from '../auth/userRepository.ts'
import { customerChoiceSchema, demoLoginSchema, loginSchema } from '../requestSchemas.ts'

const cookieName = 'nvendas_session'
const loginsPerMinute = 10
const loginRateLimit = { config: { rateLimit: { max: loginsPerMinute, timeWindow: '1 minute' } } }

interface SessionRoutesOptions {
  accountService: AccountService
  sessionTokens: SessionTokens
  userRepository: UserRepository
  /** Presente só na demonstração, que aceita entrar sem senha. */
  demoUsers: DemoUserRepository | null
}

function writeCookie(request: FastifyRequest, reply: FastifyReply, value: string, maxAgeSeconds: number): void {
  const secureFlag = request.protocol === 'https' ? '; Secure' : ''
  reply.header(
    'Set-Cookie',
    `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSeconds}${secureFlag}`,
  )
}

function readCookie(request: FastifyRequest): string {
  const cookies = request.headers.cookie?.split(';') ?? []
  const prefix = `${cookieName}=`
  return cookies.map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(prefix))?.slice(prefix.length) ?? ''
}

export async function requireAccount(request: FastifyRequest, sessionTokens: SessionTokens): Promise<Account> {
  const account = await sessionTokens.read(readCookie(request))
  if (!account) throw new RequestError(401, 'notAuthenticated', 'Sua sessão terminou. Entre de novo.')
  return account
}

export function registerSessionRoutes(server: FastifyInstance, options: SessionRoutesOptions): void {
  const { accountService, sessionTokens, userRepository, demoUsers } = options
  const loginAttempts = new LoginAttempts()

  async function openSession(request: FastifyRequest, reply: FastifyReply, account: Account) {
    const session = await accountService.describe(account)
    writeCookie(request, reply, sessionTokens.create(account), sessionDurationSeconds)
    return session
  }

  function openFirstCustomer(request: FastifyRequest, reply: FastifyReply, user: User) {
    return openSession(request, reply, { user, customerCode: user.customerCodes[0] ?? '' })
  }

  server.get('/api/session', async (request): Promise<SessionStatus> => {
    const account = await sessionTokens.read(readCookie(request))
    return { session: account && (await accountService.describe(account)) }
  })

  server.post('/api/session', loginRateLimit, async (request, reply) => {
    const credentials = loginSchema.parse(request.body)
    const login = normalizeLogin(credentials.login)
    if (loginAttempts.isLocked(login)) {
      throw new RequestError(429, 'loginLocked', 'Muitas tentativas. Aguarde 15 minutos ou fale com a loja.')
    }
    loginAttempts.registerAttempt(login)
    const user = await userRepository.findUser(login)
    if (!(await verifyPassword(credentials.password, user?.passwordHash ?? null)) || !user) {
      throw new RequestError(401, 'invalidCredentials', 'Usuário ou senha não conferem.')
    }
    loginAttempts.clear(login)
    return openFirstCustomer(request, reply, user)
  })

  if (demoUsers) {
    server.post('/api/session/demo', loginRateLimit, (request, reply) =>
      openFirstCustomer(request, reply, demoUsers.getUserByRole(demoLoginSchema.parse(request.body).role)),
    )
  }

  server.put('/api/session/customer', async (request, reply) => {
    const { user } = await requireAccount(request, sessionTokens)
    const { customerCode } = customerChoiceSchema.parse(request.body)
    if (!user.customerCodes.includes(customerCode)) {
      throw new RequestError(403, 'invalidRequest', 'Este cliente não está na sua carteira.')
    }
    return openSession(request, reply, { user, customerCode })
  })

  server.delete('/api/session', async (request, reply) => {
    writeCookie(request, reply, '', 0)
    return reply.status(204).send()
  })
}
