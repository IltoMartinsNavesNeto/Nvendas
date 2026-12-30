import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { loadConfig } from '../config.ts'
import { FileUserRepository, userSchema } from './fileUserRepository.ts'
import { hashPassword } from './passwordHash.ts'
import { normalizeLogin } from './userRepository.ts'

const minPasswordLength = 10

let isHidden = false
const terminalOutput = new Writable({
  write(chunk, _encoding, done) {
    if (!isHidden) process.stdout.write(chunk)
    done()
  },
})
const terminal = createInterface({ input: process.stdin, output: terminalOutput, terminal: true })

async function askPassword(question: string): Promise<string> {
  process.stdout.write(question)
  isHidden = true
  const password = await terminal.question('')
  isHidden = false
  process.stdout.write('\n')
  return password
}

async function createUser(): Promise<void> {
  const login = normalizeLogin(await terminal.question('Usuário: '))
  const name = await terminal.question('Nome: ')
  const isSeller = (await terminal.question('É vendedor? (s/n): ')).trim().toLowerCase() === 's'
  const customerCodes = (await terminal.question('Código do parceiro no Sankhya (separe por vírgula): ')).split(',')
  const discountText = isSeller ? await terminal.question('Desconto máximo em %: ') : '0'
  const password = await askPassword(`Senha (pelo menos ${minPasswordLength} caracteres, não aparece na tela): `)
  if (password.length < minPasswordLength) throw new Error('Senha curta demais')
  if (password !== (await askPassword('Repita a senha: '))) throw new Error('As senhas não são iguais')

  const user = userSchema.parse({
    login,
    name,
    role: isSeller ? 'seller' : 'buyer',
    customerCodes: customerCodes.map((code) => code.trim()),
    maxDiscountPercent: Number(discountText.replace(',', '.')),
    passwordHash: await hashPassword(password),
  })
  await new FileUserRepository(loadConfig(process.env).usersFile).saveUser(user)
  console.log(`Usuário ${user.login} salvo.`)
}

try {
  await createUser()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
} finally {
  terminal.close()
}
