import fastifyHelmet from '@fastify/helmet'
import fastifyRateLimit from '@fastify/rate-limit'
import fastifyStatic from '@fastify/static'
import fastify, { type FastifyError, type FastifyInstance } from 'fastify'
import { ZodError } from 'zod'
import type { ApiError, StoreInfo } from '../shared/contracts.ts'
import type { CatalogRepository } from './catalog/catalogRepository.ts'
import type { ErpOrderGateway } from './erp/erpOrderGateway.ts'
import { OrderError } from './orders/orderError.ts'
import { OrderService } from './orders/orderService.ts'
import { orderRequestSchema, productCodesSchema, productSearchSchema } from './requestSchemas.ts'

const pageSize = 12
const maxBodyBytes = 32 * 1024
const requestsPerMinute = 300
const ordersPerMinute = 10

interface ServerOptions {
  catalogRepository: CatalogRepository
  orderGateway: ErpOrderGateway
  priceTableCode: string
  storeWhatsappNumber: string
  staticDirectory?: string
  enableLogs?: boolean
  trustProxy?: boolean
}

function toApiError(error: FastifyError | Error): { statusCode: number; body: ApiError } {
  if (error instanceof OrderError) {
    const statusCode = error.code === 'erpUnavailable' ? 503 : 409
    return { statusCode, body: { code: error.code, message: error.message } }
  }
  const statusCode = 'statusCode' in error ? (error.statusCode ?? 500) : 500
  if (statusCode === 429) {
    return { statusCode, body: { code: 'tooManyRequests', message: 'Muitas tentativas. Aguarde um minuto.' } }
  }
  if (error instanceof ZodError || (statusCode >= 400 && statusCode < 500)) {
    return { statusCode: 400, body: { code: 'invalidRequest', message: 'Confira os dados e tente de novo.' } }
  }
  return { statusCode: 500, body: { code: 'unexpectedError', message: 'Algo falhou aqui. Tente de novo.' } }
}

export async function buildServer(options: ServerOptions): Promise<FastifyInstance> {
  const { catalogRepository, orderGateway, priceTableCode, storeWhatsappNumber } = options
  const orderService = new OrderService({ catalogRepository, orderGateway, priceTableCode, storeWhatsappNumber })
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

  server.get('/api/store', async (): Promise<StoreInfo> => ({
    categories: await catalogRepository.listCategories(),
    isSimulation: orderGateway.isSimulation,
  }))

  server.get('/api/products', (request) => {
    const { search, category, page } = productSearchSchema.parse(request.query)
    return catalogRepository.searchProducts({ searchText: search, category, page, pageSize, priceTableCode })
  })

  server.get('/api/products/by-code', (request) => {
    const { codes } = productCodesSchema.parse(request.query)
    return catalogRepository.findProductsByCodes(codes, priceTableCode)
  })

  server.post(
    '/api/orders',
    { config: { rateLimit: { max: ordersPerMinute, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const confirmation = await orderService.placeOrder(orderRequestSchema.parse(request.body))
      return reply.status(201).send(confirmation)
    },
  )

  if (options.staticDirectory) {
    await server.register(fastifyStatic, { root: options.staticDirectory })
  }

  return server
}
