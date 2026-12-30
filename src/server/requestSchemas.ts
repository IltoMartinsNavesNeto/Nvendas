import { z } from 'zod'
import { maxItemsPerOrder, maxQuantityPerItem } from '../shared/contracts.ts'

const productCodeSchema = z.string().regex(/^[\w.-]{1,30}$/)

const priceTableSchema = z.string().trim().max(30).default('')

export const categoriesSchema = z.object({ priceTable: priceTableSchema })

export const productSearchSchema = z.object({
  priceTable: priceTableSchema,
  search: z.string().trim().max(80).default(''),
  category: z.string().trim().max(60).default(''),
  onlyInStock: z.stringbool().default(false),
  page: z.coerce.number().int().min(1).max(1000).default(1),
})

export const productCodesSchema = z.object({
  codes: z
    .string()
    .max(4000)
    .transform((codes) => codes.split(','))
    .pipe(z.array(productCodeSchema).min(1).max(maxItemsPerOrder)),
})

export const orderRequestSchema = z.strictObject({
  requestKey: z.string().regex(/^[a-f0-9]{32}$/),
  expectedTotalCents: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  items: z
    .array(
      z.strictObject({
        productCode: productCodeSchema,
        quantity: z.number().int().min(1).max(maxQuantityPerItem),
      }),
    )
    .min(1)
    .max(maxItemsPerOrder)
    .refine((items) => new Set(items.map((item) => item.productCode)).size === items.length),
})
