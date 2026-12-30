import { fileURLToPath } from 'node:url'
import { loadConfig } from './config.ts'
import { createServer } from './createServer.ts'

const config = loadConfig(process.env)
const server = await createServer(config, {
  staticDirectory: fileURLToPath(new URL('../../dist', import.meta.url)),
})

const address = await server.listen({ host: config.host, port: config.port })
console.log(`Nvendas em ${address}, com produtos e Sankhya simulados`)
