import type { FastifyInstance } from 'fastify'
import { buildServer } from './buildServer.ts'
import { SampleCatalogRepository } from './catalog/sampleCatalogRepository.ts'
import type { AppConfig } from './config.ts'
import { SimulatedOrderGateway } from './erp/simulatedOrderGateway.ts'

interface HostingOptions {
  staticDirectory?: string
  trustProxy?: boolean
}

export function createServer(config: AppConfig, hosting: HostingOptions): Promise<FastifyInstance> {
  return buildServer({
    catalogRepository: new SampleCatalogRepository(),
    orderGateway: new SimulatedOrderGateway(),
    priceTableCode: config.priceTableCode,
    storeWhatsappNumber: config.storeWhatsappNumber,
    enableLogs: true,
    ...hosting,
  })
}
