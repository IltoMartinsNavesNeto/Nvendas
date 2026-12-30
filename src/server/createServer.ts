import { randomBytes } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import type { CompanyInfo } from '../shared/contracts.ts'
import { DemoUserRepository } from './auth/demoUserRepository.ts'
import { FileUserRepository } from './auth/fileUserRepository.ts'
import { buildServer } from './buildServer.ts'
import { SampleCatalogRepository } from './catalog/sampleCatalogRepository.ts'
import { samplePriceTables } from './catalog/sampleProducts.ts'
import type { AppConfig } from './config.ts'
import { SampleCustomerRepository } from './customers/sampleCustomerRepository.ts'
import { SimulatedOrderGateway } from './erp/simulatedOrderGateway.ts'
import { createErpPolicy, samplePolicy } from './sales/salesPolicy.ts'
import { SankhyaCatalogRepository } from './sankhya/sankhyaCatalogRepository.ts'
import { SankhyaClient } from './sankhya/sankhyaClient.ts'
import { SankhyaCustomerRepository } from './sankhya/sankhyaCustomerRepository.ts'
import { SankhyaOrderGateway } from './sankhya/sankhyaOrderGateway.ts'

// Protege só a entrada sem senha. A sessão de quem tem senha também depende do hash dela.
const demoSessionSecret = 'demonstracao-publica-sem-dados-reais'

const sampleCompany: Omit<CompanyInfo, 'whatsappNumber'> = {
  name: 'Loja de exemplo (empresa fictícia)',
  document: '00.000.000/0000-00',
  address: 'Endereço de exemplo',
  email: 'contato@example.com',
}

function createServices(config: AppConfig) {
  const { sankhya } = config
  if (!sankhya) {
    return {
      catalogRepository: new SampleCatalogRepository(),
      customerRepository: new SampleCustomerRepository(),
      orderGateway: new SimulatedOrderGateway(),
      userRepository: new DemoUserRepository(config.demoUsers),
      sessionSecret: config.sessionSecret || demoSessionSecret,
      salesPolicy: samplePolicy,
      company: { ...sampleCompany, whatsappNumber: config.company.whatsappNumber },
      priceTables: samplePriceTables,
      notice: 'Demonstração: produtos, clientes e Sankhya são simulados.',
    }
  }
  const client = new SankhyaClient(sankhya)
  return {
    catalogRepository: new SankhyaCatalogRepository(client, sankhya),
    customerRepository: new SankhyaCustomerRepository(client),
    orderGateway: new SankhyaOrderGateway(client, sankhya),
    userRepository: new FileUserRepository(config.usersFile),
    // Sem segredo fixo, reiniciar o servidor encerra as sessões.
    sessionSecret: config.sessionSecret || randomBytes(32).toString('hex'),
    salesPolicy: createErpPolicy({ ...sankhya, minimumOrderCents: config.minimumOrderCents }),
    company: config.company,
    priceTables: config.priceTables,
    notice: 'Base de testes: o pedido confirmado aqui é lançado no Sankhya de testes.',
  }
}

export function createServer(config: AppConfig, trustProxy = false): Promise<FastifyInstance> {
  return buildServer({
    ...createServices(config),
    priceTableCode: config.priceTableCode,
    enableLogs: true,
    trustProxy,
  })
}
