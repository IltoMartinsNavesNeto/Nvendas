import type { UserRole } from '../../shared/contracts.ts'

export interface User {
  login: string
  name: string
  role: UserRole
  /** Clientes para quem este usuário pode comprar ou vender. */
  customerCodes: string[]
  maxDiscountPercent: number
  /** Nulo nos usuários da demonstração, que não entram com senha. */
  passwordHash: string | null
}

export interface UserRepository {
  findUser(login: string): Promise<User | null>
}

export const normalizeLogin = (login: string) => login.trim().toLocaleLowerCase('pt-BR')
