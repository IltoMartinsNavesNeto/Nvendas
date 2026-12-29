import { z } from 'zod'

const environmentSchema = z.object({
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  PRICE_TABLE_CODE: z.string().min(1).default('varejo'),
  STORE_WHATSAPP_NUMBER: z
    .string()
    .regex(/^(\d{12,13})?$/, 'Use país, DDD e número, só com dígitos')
    .default(''),
})

export interface AppConfig {
  host: string
  port: number
  priceTableCode: string
  storeWhatsappNumber: string
}

export function loadConfig(environment: NodeJS.ProcessEnv): AppConfig {
  const values = environmentSchema.parse(environment)
  return {
    host: values.HOST,
    port: values.PORT,
    priceTableCode: values.PRICE_TABLE_CODE,
    storeWhatsappNumber: values.STORE_WHATSAPP_NUMBER,
  }
}
