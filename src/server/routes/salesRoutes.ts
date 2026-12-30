import type { FastifyInstance, FastifyRequest } from 'fastify'
import type { AccountService } from '../accountService.ts'
import type { SessionTokens } from '../auth/sessionTokens.ts'
import type { CatalogRepository } from '../catalog/catalogRepository.ts'
import type { Buyer, OrderService } from '../orders/orderService.ts'
import {
  categoriesSchema,
  orderRequestSchema,
  productCodesSchema,
  productSearchSchema,
  quoteRequestSchema,
} from '../requestSchemas.ts'
import { requireAccount } from './sessionRoutes.ts'

const pageSize = 24
const ordersPerMinute = 10

interface SalesRoutesOptions {
  accountService: AccountService
  catalogRepository: CatalogRepository
  orderService: OrderService
  sessionTokens: SessionTokens
}

/** Toda rota daqui exige sessão: preço, crédito e pedido pertencem a um cliente. */
export function registerSalesRoutes(server: FastifyInstance, options: SalesRoutesOptions): void {
  const { accountService, catalogRepository, orderService, sessionTokens } = options

  async function identifyBuyer(request: FastifyRequest): Promise<Buyer> {
    const account = await requireAccount(request, sessionTokens)
    return {
      login: account.user.login,
      maxDiscountPercent: account.user.maxDiscountPercent,
      customer: await accountService.getCustomer(account),
      priceTableCode: await accountService.getOrderPriceTable(account),
    }
  }

  server.get('/api/categories', async (request) => {
    const account = await requireAccount(request, sessionTokens)
    const { priceTable } = categoriesSchema.parse(request.query)
    return catalogRepository.listCategories(await accountService.selectPriceTable(account, priceTable))
  })

  server.get('/api/products', async (request) => {
    const account = await requireAccount(request, sessionTokens)
    const { search, category, page, priceTable, onlyInStock } = productSearchSchema.parse(request.query)
    return catalogRepository.searchProducts({
      searchText: search,
      category,
      page,
      pageSize,
      priceTableCode: await accountService.selectPriceTable(account, priceTable),
      onlyInStock,
    })
  })

  server.get('/api/products/by-code', async (request) => {
    const account = await requireAccount(request, sessionTokens)
    const { codes } = productCodesSchema.parse(request.query)
    return catalogRepository.findProductsByCodes(codes, await accountService.getOrderPriceTable(account))
  })

  server.post('/api/orders/quote', async (request) => {
    const buyer = await identifyBuyer(request)
    return orderService.quoteOrder(quoteRequestSchema.parse(request.body), buyer)
  })

  server.post(
    '/api/orders',
    { config: { rateLimit: { max: ordersPerMinute, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const buyer = await identifyBuyer(request)
      const confirmation = await orderService.placeOrder(orderRequestSchema.parse(request.body), buyer)
      return reply.status(201).send(confirmation)
    },
  )
}
