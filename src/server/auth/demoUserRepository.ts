import type { UserRole } from '../../shared/contracts.ts'
import type { User, UserRepository } from './userRepository.ts'

const demoUsers: Record<UserRole, User> = {
  buyer: {
    login: 'demo-comprador',
    name: 'Comprador de exemplo',
    role: 'buyer',
    customerCodes: ['101'],
    maxDiscountPercent: 0,
    passwordHash: null,
  },
  seller: {
    login: 'demo-vendedor',
    name: 'Vendedor de exemplo',
    role: 'seller',
    customerCodes: ['101', '102', '103'],
    maxDiscountPercent: 5,
    passwordHash: null,
  },
}

export class DemoUserRepository implements UserRepository {
  private readonly users: User[]

  /** Os usuários extras entram com senha, mas continuam vendo só dados fictícios. */
  constructor(extraUsers: User[] = []) {
    this.users = [...Object.values(demoUsers), ...extraUsers]
  }

  async findUser(login: string): Promise<User | null> {
    return this.users.find((user) => user.login === login) ?? null
  }

  getUserByRole(role: UserRole): User {
    return demoUsers[role]
  }
}
