import { createHmac, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import type { User, UserRepository } from './userRepository.ts'

export const sessionDurationSeconds = 8 * 60 * 60

const payloadSchema = z.strictObject({ login: z.string(), customerCode: z.string(), expiresAt: z.number() })

export interface Account {
  user: User
  customerCode: string
}

/** A sessão vai assinada no cookie, então vale em qualquer instância do servidor. */
export class SessionTokens {
  private readonly secret: string
  private readonly userRepository: UserRepository

  constructor(secret: string, userRepository: UserRepository) {
    this.secret = secret
    this.userRepository = userRepository
  }

  create({ user, customerCode }: Account, now = Date.now()): string {
    const payload = { login: user.login, customerCode, expiresAt: now + sessionDurationSeconds * 1000 }
    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url')
    return `${encodedPayload}.${this.sign(encodedPayload, user).toString('base64url')}`
  }

  async read(token: string, now = Date.now()): Promise<Account | null> {
    const [encodedPayload = '', signature = ''] = token.split('.')
    const payload = this.decode(encodedPayload)
    if (!payload || payload.expiresAt <= now) return null
    const user = await this.userRepository.findUser(payload.login)
    if (!user) return null
    const expectedSignature = this.sign(encodedPayload, user)
    const actualSignature = Buffer.from(signature, 'base64url')
    if (actualSignature.length !== expectedSignature.length) return null
    if (!timingSafeEqual(actualSignature, expectedSignature)) return null
    return user.customerCodes.includes(payload.customerCode) ? { user, customerCode: payload.customerCode } : null
  }

  private decode(encodedPayload: string) {
    try {
      const payload: unknown = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'))
      return payloadSchema.safeParse(payload).data ?? null
    } catch {
      return null
    }
  }

  // O hash da senha entra na assinatura: trocar a senha encerra as sessões abertas.
  private sign(encodedPayload: string, user: User): Buffer {
    return createHmac('sha256', this.secret).update(`${encodedPayload}.${user.passwordHash ?? ''}`).digest()
  }
}
