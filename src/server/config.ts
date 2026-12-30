import { z } from 'zod'
import type { CompanyInfo, PriceTable } from '../shared/contracts.ts'
import { userSchema } from './auth/fileUserRepository.ts'
import type { User } from './auth/userRepository.ts'

const integerCodeSchema = z.coerce.number().int().nonnegative()

const environmentSchema = z.object({
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  PRICE_TABLE_CODE: z.string().min(1).default('varejo'),
  VISIBLE_PRICE_TABLES: z
    .string()
    .regex(/^([\w.-]{1,30}:[^:,]{1,40}(,|$))*$/, 'Use código:nome, separados por vírgula')
    .default(''),
  STORE_WHATSAPP_NUMBER: z
    .string()
    .regex(/^(\d{12,13})?$/, 'Use país, DDD e número, só com dígitos')
    .default(''),
  COMPANY_NAME: z.string().max(120).default(''),
  COMPANY_DOCUMENT: z.string().max(20).default(''),
  COMPANY_ADDRESS: z.string().max(200).default(''),
  COMPANY_EMAIL: z.union([z.literal(''), z.email()]).default(''),
  MINIMUM_ORDER_CENTS: z.coerce.number().int().nonnegative().default(0),
  USERS_FILE: z.string().min(1).default('data/users.json'),
  DEMO_USERS: z
    .string()
    .default('[]')
    .transform((text): unknown => JSON.parse(text))
    .pipe(z.array(userSchema)),
  SESSION_SECRET: z.union([z.literal(''), z.string().min(32, 'Use pelo menos 32 caracteres')]).default(''),
})

// Até a aprovação para produção, só a base de testes pode ser usada.
const sankhyaSchema = z.object({
  SANKHYA_BASE_URL: z.url().refine((url) => new URL(url).hostname.split(/[.-]/).includes('teste'), {
    message: 'Use a base de testes do Sankhya',
  }),
  SANKHYA_USER: z.string().min(1),
  SANKHYA_PASSWORD: z.string().min(1),
  SANKHYA_COMPANY_CODE: integerCodeSchema,
  SANKHYA_STOCK_LOCATION_CODE: integerCodeSchema,
  SANKHYA_OPERATION_CODE: integerCodeSchema,
  SANKHYA_NEGOTIATION_CODE: integerCodeSchema,
  SANKHYA_NEGOTIATION_NAME: z.string().trim().min(1).max(60).default('Condição combinada com a loja'),
  SANKHYA_NATURE_CODE: integerCodeSchema,
  SANKHYA_COST_CENTER_CODE: integerCodeSchema,
  SANKHYA_SELLER_CODE: integerCodeSchema,
})

export interface SankhyaConfig {
  baseUrl: string
  user: string
  password: string
  companyCode: number
  stockLocationCode: number
  operationCode: number
  negotiationCode: number
  negotiationName: string
  natureCode: number
  costCenterCode: number
  sellerCode: number
}

export interface AppConfig {
  host: string
  port: number
  priceTableCode: string
  priceTables: PriceTable[]
  company: CompanyInfo
  minimumOrderCents: number
  usersFile: string
  demoUsers: User[]
  sessionSecret: string
  sankhya: SankhyaConfig | null
}

function loadSankhyaConfig(environment: NodeJS.ProcessEnv): SankhyaConfig | null {
  if (!environment.SANKHYA_BASE_URL) return null
  const values = sankhyaSchema.parse(environment)
  return {
    baseUrl: values.SANKHYA_BASE_URL,
    user: values.SANKHYA_USER,
    password: values.SANKHYA_PASSWORD,
    companyCode: values.SANKHYA_COMPANY_CODE,
    stockLocationCode: values.SANKHYA_STOCK_LOCATION_CODE,
    operationCode: values.SANKHYA_OPERATION_CODE,
    negotiationCode: values.SANKHYA_NEGOTIATION_CODE,
    negotiationName: values.SANKHYA_NEGOTIATION_NAME,
    natureCode: values.SANKHYA_NATURE_CODE,
    costCenterCode: values.SANKHYA_COST_CENTER_CODE,
    sellerCode: values.SANKHYA_SELLER_CODE,
  }
}

function parsePriceTables(text: string): PriceTable[] {
  return text
    .split(',')
    .filter(Boolean)
    .map((entry) => {
      const [code = '', name = ''] = entry.split(':')
      return { code, name: name.trim() }
    })
}

export function loadConfig(environment: NodeJS.ProcessEnv): AppConfig {
  const values = environmentSchema.parse(environment)
  const priceTables = parsePriceTables(values.VISIBLE_PRICE_TABLES)
  if (priceTables.length > 0 && !priceTables.some(({ code }) => code === values.PRICE_TABLE_CODE)) {
    throw new Error('VISIBLE_PRICE_TABLES precisa incluir PRICE_TABLE_CODE')
  }
  return {
    host: values.HOST,
    port: values.PORT,
    priceTableCode: values.PRICE_TABLE_CODE,
    priceTables,
    company: {
      name: values.COMPANY_NAME,
      document: values.COMPANY_DOCUMENT,
      address: values.COMPANY_ADDRESS,
      email: values.COMPANY_EMAIL,
      whatsappNumber: values.STORE_WHATSAPP_NUMBER,
    },
    minimumOrderCents: values.MINIMUM_ORDER_CENTS,
    usersFile: values.USERS_FILE,
    demoUsers: values.DEMO_USERS,
    sessionSecret: values.SESSION_SECRET,
    sankhya: loadSankhyaConfig(environment),
  }
}
