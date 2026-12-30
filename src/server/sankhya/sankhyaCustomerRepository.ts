import { z } from 'zod'
import type { CustomerRecord, CustomerRepository } from '../customers/customerRepository.ts'
import type { SankhyaClient } from './sankhyaClient.ts'

const cacheDurationMs = 30_000

const customerRowSchema = z.tuple([
  z.coerce.number().int(),
  z.string(),
  z.string(),
  z.string().nullable(),
  z.coerce.number().nullable(),
  z.number().int().nullable(),
  z.coerce.number(),
  z.coerce.number().int(),
])

const toCents = (value: number) => Math.round(value * 100)

function toCustomer(row: unknown[]): CustomerRecord {
  const [code, name, active, blocked, creditLimit, priceTable, openBalance, overdueCount] = customerRowSchema.parse(row)
  return {
    code: String(code),
    name: name.trim(),
    isBlocked: active.trim() !== 'S' || blocked?.trim() === 'S',
    overdueInvoiceCount: overdueCount,
    // Limite vazio ou zerado significa que a loja controla o crédito fora deste campo.
    creditLimitCents: creditLimit ? toCents(creditLimit) : null,
    openBalanceCents: toCents(openBalance),
    priceTableCode: priceTable === null ? null : String(priceTable),
  }
}

export class SankhyaCustomerRepository implements CustomerRepository {
  private readonly client: SankhyaClient
  private readonly cache = new Map<string, { loadedAt: number; customers: CustomerRecord[] }>()

  constructor(client: SankhyaClient) {
    this.client = client
  }

  async findCustomers(codes: string[]): Promise<CustomerRecord[]> {
    const numericCodes = codes.filter((code) => /^\d{1,9}$/.test(code)).map(Number)
    if (numericCodes.length === 0) return []
    const cacheKey = numericCodes.join(',')
    const cached = this.cache.get(cacheKey)
    if (cached && Date.now() - cached.loadedAt < cacheDurationMs) return cached.customers
    const customers = (await this.client.query(this.buildSql(numericCodes))).map(toCustomer)
    this.cache.set(cacheKey, { loadedAt: Date.now(), customers })
    return customers
  }

  private buildSql(codes: number[]): string {
    return `
      SELECT P.CODPARC, P.NOMEPARC, P.ATIVO, P.BLOQUEAR, P.LIMCRED, P.CODTAB,
        COALESCE(F.OPENBALANCE, 0), COALESCE(F.OVERDUE, 0)
      FROM TGFPAR P
      LEFT JOIN (
        SELECT CODPARC, SUM(VLRDESDOB) AS OPENBALANCE,
          SUM(CASE WHEN DTVENC < CAST(GETDATE() AS DATE) THEN 1 ELSE 0 END) AS OVERDUE
        FROM TGFFIN
        WHERE RECDESP = 1 AND DHBAIXA IS NULL AND PROVISAO = 'N' AND CODPARC IN (${codes.join(', ')})
        GROUP BY CODPARC
      ) F ON F.CODPARC = P.CODPARC
      WHERE P.CLIENTE = 'S' AND P.CODPARC IN (${codes.join(', ')})
      ORDER BY P.NOMEPARC`
  }
}
