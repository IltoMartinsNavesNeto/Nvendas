import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto'

const keyLength = 32
const saltLength = 16
const scryptOptions: ScryptOptions = { N: 2 ** 17, r: 8, p: 1, maxmem: 256 * 1024 * 1024 }

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, keyLength, scryptOptions, (error, key) => (error ? reject(error) : resolve(key)))
  })
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(saltLength)
  const key = await deriveKey(password, salt)
  return `${salt.toString('base64url')}.${key.toString('base64url')}`
}

/** Sem hash, faz o mesmo cálculo e recusa, para o tempo não revelar se o usuário existe. */
export async function verifyPassword(password: string, passwordHash: string | null): Promise<boolean> {
  const [salt = '', key = ''] = (passwordHash ?? '').split('.')
  const expectedKey = Buffer.from(key, 'base64url')
  const actualKey = await deriveKey(password, Buffer.from(salt, 'base64url'))
  return expectedKey.length === keyLength && timingSafeEqual(actualKey, expectedKey)
}
