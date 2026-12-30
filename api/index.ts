import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadConfig } from '../src/server/config.ts'
import { createServer } from '../src/server/createServer.ts'

// A Vercel sobrescreve o cabeçalho com o IP do visitante, então aqui ele é confiável.
const serverPromise = createServer(loadConfig(process.env), { trustProxy: true })

export default async function handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const server = await serverPromise
  await server.ready()
  server.server.emit('request', request, response)
}
