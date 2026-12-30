import type { FastifyInstance } from 'fastify'
import { buildServer } from './buildServer.ts'
import { SampleCatalogRepository } from './catalog/sampleCatalogRepository.ts'
import { samplePriceTables } from './catalog/sampleProducts.ts'
import type { AppConfig } from './config.ts'
import { SimulatedOrderGateway } from './erp/simulatedOrderGateway.ts'
import { SankhyaCatalogRepository } from './sankhya/sankhyaCatalogRepository.ts'
import { SankhyaClient } from './sankhya/sankhyaClient.ts'
import { SankhyaOrderGateway } from './sankhya/sankhyaOrderGateway.ts'

function createErpServices({ sankhya, priceTables }: AppConfig) {
  if (!sankhya) {
    return {
      catalogRepository: new SampleCatalogRepository(),
      orderGateway: new SimulatedOrderGateway(),
      priceTables: samplePriceTables,
      notice: 'Demonstração: produtos, estoque e Sankhya são simulados.',
    }
  }
  const client = new SankhyaClient(sankhya)
  return {
    catalogRepository: new SankhyaCatalogRepository(client, sankhya),
    orderGateway: new SankhyaOrderGateway(client, sankhya),
    priceTables,
    notice: 'Base de testes: o pedido confirmado aqui é lançado no Sankhya de testes.',
  }
}

export function createServer(config: AppConfig, trustProxy = false): Promise<FastifyInstance> {
  return buildServer({
    ...createErpServices(config),
    priceTableCode: config.priceTableCode,
    storeWhatsappNumber: config.storeWhatsappNumber,
    enableLogs: true,
    trustProxy,
  })
}
