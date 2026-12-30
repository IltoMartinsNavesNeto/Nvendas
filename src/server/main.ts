import { fileURLToPath } from 'node:url'
import fastifyStatic from '@fastify/static'
import { loadConfig } from './config.ts'
import { createServer } from './createServer.ts'

const config = loadConfig(process.env)
const server = await createServer(config)
await server.register(fastifyStatic, { root: fileURLToPath(new URL('../../dist', import.meta.url)) })

const address = await server.listen({ host: config.host, port: config.port })
console.log(`Nvendas em ${address}, com catálogo ${config.sankhya ? 'da base de testes' : 'de exemplo'}`)
