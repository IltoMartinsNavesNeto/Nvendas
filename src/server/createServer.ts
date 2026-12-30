import type { FastifyInstance } from 'fastify'
import { buildServer } from './buildServer.ts'
import { SampleCatalogRepository } from './catalog/sampleCatalogRepository.ts'
import type { AppConfig } from './config.ts'
import { SimulatedOrderGateway } from './erp/simulatedOrderGateway.ts'
import { SankhyaCatalogRepository } from './sankhya/sankhyaCatalogRepository.ts'
import { SankhyaClient } from './sankhya/sankhyaClient.ts'

export function createServer(config: AppConfig, trustProxy = false): Promise<FastifyInstance> {
  const { sankhya, priceTableCode, storeWhatsappNumber } = config
  return buildServer({
    catalogRepository: sankhya
      ? new SankhyaCatalogRepository(new SankhyaClient(sankhya), sankhya)
      : new SampleCatalogRepository(),
    orderGateway: new SimulatedOrderGateway(),
    notice: sankhya
      ? 'Produtos e estoque da base de testes. O lançamento no Sankhya é simulado.'
      : 'Demonstração: produtos, estoque e Sankhya são simulados.',
    priceTableCode,
    storeWhatsappNumber,
    enableLogs: true,
    trustProxy,
  })
}
