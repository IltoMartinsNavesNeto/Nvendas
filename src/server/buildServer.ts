import fastifyHelmet from '@fastify/helmet'
import fastifyRateLimit from '@fastify/rate-limit'
import fastify, { type FastifyError, type FastifyInstance } from 'fastify'
import type { CompanyInfo, PriceTable, StoreInfo } from '../shared/contracts.ts'
import { AccountService } from './accountService.ts'
import { toApiError } from './apiError.ts'
import { DemoUserRepository } from './auth/demoUserRepository.ts'
import { SessionTokens } from './auth/sessionTokens.ts'
import type { UserRepository } from './auth/userRepository.ts'
import type { CatalogRepository } from './catalog/catalogRepository.ts'
import type { CustomerRepository } from './customers/customerRepository.ts'
import type { ErpOrderGateway } from './erp/erpOrderGateway.ts'
import { OrderService } from './orders/orderService.ts'
import { registerSalesRoutes } from './routes/salesRoutes.ts'
import { registerSessionRoutes } from './routes/sessionRoutes.ts'
import type { SalesPolicy } from './sales/salesPolicy.ts'

const maxBodyBytes = 32 * 1024
const requestsPerMinute = 300

export interface ServerOptions {
  catalogRepository: CatalogRepository
  customerRepository: CustomerRepository
  orderGateway: ErpOrderGateway
  userRepository: UserRepository
  sessionSecret: string
  salesPolicy: SalesPolicy
  company: CompanyInfo
  /** Tabela de quem não tem uma própria no cadastro. */
  priceTableCode: string
  /** Tabelas que quem vende pode consultar. */
  priceTables: PriceTable[]
  notice?: string
  enableLogs?: boolean
  trustProxy?: boolean
}

export async function buildServer(options: ServerOptions): Promise<FastifyInstance> {
  const { catalogRepository, customerRepository, userRepository, salesPolicy, company, priceTables } = options
  const demoUsers = userRepository instanceof DemoUserRepository ? userRepository : null
  const server = fastify({
    bodyLimit: maxBodyBytes,
    logger: options.enableLogs ? { level: 'warn' } : false,
    trustProxy: options.trustProxy ?? false,
  })

  server.setErrorHandler<FastifyError>((error, _request, reply) => {
    const { statusCode, body } = toApiError(error)
    if (statusCode === 500) server.log.error(error)
    return reply.status(statusCode).send(body)
  })

  // O HTTPS é responsabilidade do proxy; forçar aqui quebraria o teste na rede local.
  await server.register(fastifyHelmet, {
    contentSecurityPolicy: {
      directives: { styleSrc: ["'self'"], fontSrc: ["'self'"], upgradeInsecureRequests: null },
    },
  })
  await server.register(fastifyRateLimit, { max: requestsPerMinute, timeWindow: '1 minute' })

  // Preço e crédito são de cada cliente, então nada da API fica guardado no caminho.
  server.addHook('onSend', async (request, reply) => {
    if (request.url.startsWith('/api/')) reply.header('Cache-Control', 'no-store')
  })

  const accountService = new AccountService({
    customerRepository,
    priceTables,
    defaultPriceTableCode: options.priceTableCode,
    salesPolicy,
  })
  const sessionTokens = new SessionTokens(options.sessionSecret, userRepository)
  const orderService = new OrderService({
    catalogRepository,
    orderGateway: options.orderGateway,
    salesPolicy,
    storeWhatsappNumber: company.whatsappNumber,
    reportError: (error) => server.log.error(error),
  })

  server.get('/api/store', async (): Promise<StoreInfo> => ({
    company,
    notice: options.notice ?? '',
    isDemo: demoUsers !== null,
    minimumOrderCents: salesPolicy.minimumOrderCents,
    minimumInstallmentCents: salesPolicy.minimumInstallmentCents,
  }))
  registerSessionRoutes(server, { accountService, sessionTokens, userRepository, demoUsers })
  registerSalesRoutes(server, { accountService, catalogRepository, orderService, sessionTokens })

  return server
}
