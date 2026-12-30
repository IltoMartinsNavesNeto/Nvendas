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
  async findUser(login: string): Promise<User | null> {
    return Object.values(demoUsers).find((user) => user.login === login) ?? null
  }

  getUserByRole(role: UserRole): User {
    return demoUsers[role]
  }
}
