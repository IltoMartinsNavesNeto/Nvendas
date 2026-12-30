import type { InjectOptions } from 'fastify'
import type { UserRole } from '../src/shared/contracts.ts'
import { DemoUserRepository } from '../src/server/auth/demoUserRepository.ts'
import { buildServer, type ServerOptions } from '../src/server/buildServer.ts'
import { SampleCatalogRepository } from '../src/server/catalog/sampleCatalogRepository.ts'
import { samplePriceTables } from '../src/server/catalog/sampleProducts.ts'
import { SampleCustomerRepository } from '../src/server/customers/sampleCustomerRepository.ts'
import { SimulatedOrderGateway } from '../src/server/erp/simulatedOrderGateway.ts'
import { samplePolicy } from '../src/server/sales/salesPolicy.ts'

export function createPublicServer(overrides: Partial<ServerOptions> = {}) {
  return buildServer({
    catalogRepository: new SampleCatalogRepository(),
    customerRepository: new SampleCustomerRepository(),
    orderGateway: new SimulatedOrderGateway(),
    userRepository: new DemoUserRepository(),
    sessionSecret: 'segredo-de-teste-com-mais-de-32-letras',
    salesPolicy: samplePolicy,
    company: { name: 'Loja', document: '', address: '', email: '', whatsappNumber: '5500000000000' },
    priceTableCode: 'varejo',
    priceTables: samplePriceTables,
    ...overrides,
  })
}

export function readSessionCookie(headers: Record<string, unknown>): string {
  return String(headers['set-cookie']).split(';')[0] ?? ''
}

/** Servidor em que toda requisição já leva a sessão de um usuário de exemplo. */
export async function createSignedInServer(role: UserRole, overrides: Partial<ServerOptions> = {}) {
  const server = await createPublicServer(overrides)
  const login = await server.inject({ method: 'POST', url: '/api/session/demo', payload: { role } })
  let cookie = readSessionCookie(login.headers)
  return {
    async inject(request: string | InjectOptions) {
      const options = typeof request === 'string' ? { url: request } : request
      const response = await server.inject({ ...options, headers: { cookie } })
      if (response.headers['set-cookie']) cookie = readSessionCookie(response.headers)
      return response
    },
  }
}

export type SignedInServer = Awaited<ReturnType<typeof createSignedInServer>>
