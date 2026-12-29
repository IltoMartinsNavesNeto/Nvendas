import { fileURLToPath } from 'node:url'
import { buildServer } from './buildServer.ts'
import { SampleCatalogRepository } from './catalog/sampleCatalogRepository.ts'
import { loadConfig } from './config.ts'

const config = loadConfig(process.env)
const server = await buildServer({
  catalogRepository: new SampleCatalogRepository(),
  priceTableCode: config.priceTableCode,
  storeWhatsappNumber: config.storeWhatsappNumber,
  staticDirectory: fileURLToPath(new URL('../../dist', import.meta.url)),
  enableLogs: true,
})

const address = await server.listen({ host: config.host, port: config.port })
console.log(`Nvendas em ${address}, com produtos de exemplo`)
