import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { FileUserRepository } from '../src/server/auth/fileUserRepository.ts'
import { LoginAttempts } from '../src/server/auth/loginAttempts.ts'
import { hashPassword, verifyPassword } from '../src/server/auth/passwordHash.ts'
import { SessionTokens, sessionDurationSeconds } from '../src/server/auth/sessionTokens.ts'
import type { User } from '../src/server/auth/userRepository.ts'
import { loadConfig } from '../src/server/config.ts'
import { createServer } from '../src/server/createServer.ts'
import { createPublicServer, createSignedInServer, readSessionCookie } from './testServer.ts'

const password = 'senha-ficticia-1'
let folder = ''
let users: FileUserRepository
let user: User

before(async () => {
  folder = await mkdtemp(join(tmpdir(), 'nvendas-'))
  users = new FileUserRepository(join(folder, 'users.json'))
  user = {
    login: 'ana',
    name: 'Ana',
    role: 'buyer',
    customerCodes: ['101'],
    maxDiscountPercent: 0,
    passwordHash: await hashPassword(password),
  }
  await users.saveUser(user)
})

after(() => rm(folder, { recursive: true }))

async function signIn(credentials: object, server?: Awaited<ReturnType<typeof createPublicServer>>) {
  const targetServer = server ?? (await createPublicServer({ userRepository: users }))
  return targetServer.inject({ method: 'POST', url: '/api/session', payload: credentials })
}

test('senha guardada só como hash, com sal próprio', async () => {
  const otherHash = await hashPassword(password)
  assert.notEqual(otherHash, user.passwordHash)
  assert.equal(await verifyPassword(password, otherHash), true)
  assert.equal(await verifyPassword('outra', otherHash), false)
  assert.equal(await verifyPassword('', null), false)
})

test('entra com a senha certa e recebe um cookie protegido', async () => {
  const response = await signIn({ login: ' ANA ', password })
  const cookie = String(response.headers['set-cookie'])
  assert.equal(response.statusCode, 200)
  assert.equal(response.json().customer.code, '101')
  assert.equal(response.body.includes('passwordHash'), false)
  assert.ok(cookie.includes('HttpOnly') && cookie.includes('SameSite=Strict'))
})

test('cookie exige HTTPS quando o site está em HTTPS', async () => {
  const server = await createPublicServer({ trustProxy: true })
  const response = await server.inject({
    method: 'POST',
    url: '/api/session/demo',
    payload: { role: 'buyer' },
    headers: { 'x-forwarded-proto': 'https' },
  })
  assert.ok(String(response.headers['set-cookie']).endsWith('; Secure'))
})

test('usuário inexistente e senha errada recebem a mesma resposta', async () => {
  const wrongPassword = await signIn({ login: 'ana', password: 'errada' })
  const unknownUser = await signIn({ login: 'ninguem', password })
  assert.equal(wrongPassword.statusCode, 401)
  assert.equal(wrongPassword.body, unknownUser.body)
})

test('bloqueia o usuário depois de cinco erros, mesmo com a senha certa', async () => {
  const server = await createPublicServer({ userRepository: users })
  for (let attempt = 0; attempt < 5; attempt += 1) await signIn({ login: 'ana', password: 'errada' }, server)
  const response = await signIn({ login: 'ana', password }, server)
  assert.equal(response.statusCode, 429)
  assert.equal(response.json().code, 'loginLocked')
})

test('bloqueio termina depois de quinze minutos', () => {
  const attempts = new LoginAttempts()
  for (let attempt = 0; attempt < 5; attempt += 1) attempts.registerAttempt('ana', 0)
  assert.equal(attempts.isLocked('ana', 15 * 60_000 - 1), true)
  assert.equal(attempts.isLocked('ana', 15 * 60_000), false)
})

test('sessão expira, não aceita alteração e termina ao trocar a senha', async () => {
  const tokens = new SessionTokens('segredo-de-teste-com-mais-de-32-letras', users)
  const token = tokens.create({ user, customerCode: '101' }, 0)
  const [, signature] = token.split('.')
  const forgedPayload = Buffer.from(JSON.stringify({ login: 'ana', customerCode: '101', expiresAt: 9e15 })).toString('base64url')
  assert.ok(await tokens.read(token, 1))
  assert.equal(await tokens.read(token, sessionDurationSeconds * 1000), null)
  assert.equal(await tokens.read(`${forgedPayload}.${signature}`, 1), null)
  assert.equal(await tokens.read('lixo', 1), null)
  assert.equal(await tokens.read(tokens.create({ user, customerCode: '999' }, 0), 1), null)
  await users.saveUser({ ...user, passwordHash: await hashPassword('senha-ficticia-2') })
  assert.equal(await tokens.read(token, 1), null)
  await users.saveUser(user)
})

test('nenhuma rota de venda responde sem sessão', async () => {
  const server = await createPublicServer()
  const requests = [
    { method: 'GET', url: '/api/products' },
    { method: 'GET', url: '/api/products/by-code?codes=1001' },
    { method: 'GET', url: '/api/categories' },
    { method: 'POST', url: '/api/orders/quote' },
    { method: 'POST', url: '/api/orders' },
    { method: 'PUT', url: '/api/session/customer' },
  ] as const
  assert.deepEqual((await server.inject('/api/session')).json(), { session: null })
  for (const request of requests) assert.equal((await server.inject(request)).statusCode, 401, request.url)
})

test('usuário configurado entra na demonstração com senha e só vê clientes fictícios', async () => {
  const demoUser = {
    login: 'convidado',
    name: 'Convidado',
    role: 'seller',
    customerCodes: ['101', '102'],
    maxDiscountPercent: 5,
    passwordHash: await hashPassword(password),
  }
  const server = await createServer(loadConfig({ DEMO_USERS: JSON.stringify([demoUser]) }))
  const accepted = await signIn({ login: 'convidado', password }, server)
  assert.equal(accepted.statusCode, 200)
  assert.deepEqual(
    accepted.json().customers.map(({ code }: { code: string }) => code),
    ['101', '102'],
  )
  assert.equal((await signIn({ login: 'convidado', password: 'errada' }, server)).statusCode, 401)
  assert.equal((await signIn({ login: 'demo-vendedor', password: 'errada' }, server)).statusCode, 401)
})

test('entrada sem senha só existe na demonstração', async () => {
  const server = await createPublicServer({ userRepository: users })
  const response = await server.inject({ method: 'POST', url: '/api/session/demo', payload: { role: 'seller' } })
  assert.equal(response.statusCode, 404)
})

test('sair apaga o cookie', async () => {
  const server = await createPublicServer()
  const response = await server.inject({ method: 'DELETE', url: '/api/session' })
  assert.equal(readSessionCookie(response.headers), 'nvendas_session=')
  assert.ok(String(response.headers['set-cookie']).includes('Max-Age=0'))
})

test('vendedor troca de cliente só dentro da carteira, e o preço acompanha', async () => {
  const server = await createSignedInServer('seller')
  const change = (customerCode: string) =>
    server.inject({ method: 'PUT', url: '/api/session/customer', payload: { customerCode } })
  assert.equal((await change('999')).statusCode, 403)
  assert.equal((await change('102')).json().orderPriceTableCode, 'atacado')
  const [product] = (await server.inject('/api/products/by-code?codes=1001')).json()
  assert.equal(product.priceCents, 7990)
})

test('comprador não vê a tabela de outros nem troca de cliente', async () => {
  const server = await createSignedInServer('buyer')
  const { session } = (await server.inject('/api/session')).json()
  const change = await server.inject({ method: 'PUT', url: '/api/session/customer', payload: { customerCode: '102' } })
  assert.deepEqual(session.priceTables, [{ code: 'varejo', name: 'Varejo' }])
  assert.equal((await server.inject('/api/products?priceTable=atacado')).statusCode, 400)
  assert.equal(change.statusCode, 403)
})
