import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { z } from 'zod'
import type { User, UserRepository } from './userRepository.ts'

export const userSchema = z.strictObject({
  login: z.string().regex(/^[a-z0-9._@-]{3,60}$/, 'Use de 3 a 60 letras minúsculas, números, ponto, hífen ou @'),
  name: z.string().trim().min(2).max(80),
  role: z.enum(['buyer', 'seller']),
  customerCodes: z.array(z.string().regex(/^\d{1,9}$/, 'Use só o número do parceiro')).min(1).max(200),
  maxDiscountPercent: z.number().min(0).max(100),
  passwordHash: z.string().regex(/^[\w-]{22}\.[\w-]{43}$/),
})

function isMissingFile(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'ENOENT'
}

export class FileUserRepository implements UserRepository {
  private readonly filePath: string

  constructor(filePath: string) {
    this.filePath = filePath
  }

  async findUser(login: string): Promise<User | null> {
    return (await this.readUsers()).find((user) => user.login === login) ?? null
  }

  async saveUser(user: User): Promise<void> {
    const otherUsers = (await this.readUsers()).filter(({ login }) => login !== user.login)
    const temporaryPath = `${this.filePath}.tmp`
    await mkdir(dirname(this.filePath), { recursive: true })
    await writeFile(temporaryPath, JSON.stringify([...otherUsers, userSchema.parse(user)], null, 2), { mode: 0o600 })
    await rename(temporaryPath, this.filePath)
  }

  private async readUsers(): Promise<User[]> {
    try {
      return z.array(userSchema).parse(JSON.parse(await readFile(this.filePath, 'utf8')))
    } catch (error) {
      if (isMissingFile(error)) return []
      throw error
    }
  }
}
