import { z } from 'zod'
import type { Product, ProductPage } from '../../shared/contracts.ts'
import type { CatalogRepository, ProductSearch } from '../catalog/catalogRepository.ts'
import { searchInProducts } from '../catalog/productSearch.ts'
import type { SankhyaClient } from './sankhyaClient.ts'

const cacheDurationMs = 5 * 60_000
const productsPerQuery = 5000
const maxCategories = 12

const integerSchema = z.coerce.number().int().nonnegative()
const productRowSchema = z.tuple([
  z.coerce.number().int(),
  z.string(),
  z.string(),
  z.string(),
  z.coerce.number().positive(),
  z.coerce.number(),
])

const priceRuleRowSchema = z.tuple([z.number().int().nonnegative().nullable(), z.number().nullable()])

interface PriceRule {
  originTableCode: string
  percentage: number
}

interface CatalogCache {
  loadedAt: number
  products: Promise<Product[]>
}

export interface SankhyaCatalogOptions {
  companyCode: number
  stockLocationCode: number
}

function toSentenceCase(text: string): string {
  const cleanText = text.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')
  return cleanText.charAt(0).toLocaleUpperCase('pt-BR') + cleanText.slice(1)
}

function toProduct(row: unknown[]): Product {
  const [code, name, category, unit, price, stockQuantity] = productRowSchema.parse(row)
  return {
    code: String(code),
    name: toSentenceCase(name),
    category: toSentenceCase(category),
    unit: unit.trim().toLocaleLowerCase('pt-BR'),
    priceCents: Math.round(price * 100),
    stockQuantity: Math.max(0, Math.floor(stockQuantity)),
    // O agrupamento mínimo (AGRUPMIN) está vazio no cadastro atual.
    quantityStep: 1,
  }
}

function addPercentage(product: Product, percentage: number): Product {
  return { ...product, priceCents: Math.round(product.priceCents * (1 + percentage / 100)) }
}

export class SankhyaCatalogRepository implements CatalogRepository {
  private readonly client: SankhyaClient
  private readonly options: SankhyaCatalogOptions
  private readonly cachesByPriceTable = new Map<string, CatalogCache>()

  constructor(client: SankhyaClient, options: SankhyaCatalogOptions) {
    this.client = client
    this.options = options
  }

  async listCategories(priceTableCode: string): Promise<string[]> {
    const productCounts = new Map<string, number>()
    for (const { category } of await this.getProducts(priceTableCode)) {
      productCounts.set(category, (productCounts.get(category) ?? 0) + 1)
    }
    return [...productCounts]
      .sort(([, firstCount], [, secondCount]) => secondCount - firstCount)
      .slice(0, maxCategories)
      .map(([category]) => category)
  }

  async searchProducts(search: ProductSearch): Promise<ProductPage> {
    return searchInProducts(await this.getProducts(search.priceTableCode), search)
  }

  /** Consulta o ERP na hora, sem cache, porque o resultado decide o preço e o estoque da venda. */
  async findProductsByCodes(productCodes: string[], priceTableCode: string): Promise<Product[]> {
    const numericCodes = productCodes.filter((code) => /^\d{1,9}$/.test(code)).map(Number)
    if (numericCodes.length === 0) return []
    const { originTableCode, percentage } = await this.loadPriceRule(priceTableCode)
    const rows = await this.client.query(
      this.buildProductsSql(originTableCode, `P.CODPROD IN (${numericCodes.join(', ')})`),
    )
    return rows.map(toProduct).map((product) => addPercentage(product, percentage))
  }

  private getProducts(priceTableCode: string): Promise<Product[]> {
    const cache = this.cachesByPriceTable.get(priceTableCode)
    if (!cache) return this.refreshProducts(priceTableCode)
    if (Date.now() - cache.loadedAt > cacheDurationMs) void this.refreshProducts(priceTableCode, cache.products)
    return cache.products
  }

  private refreshProducts(priceTableCode: string, previousProducts?: Promise<Product[]>): Promise<Product[]> {
    const loadingProducts = this.loadProducts(priceTableCode)
    this.cachesByPriceTable.set(priceTableCode, {
      loadedAt: Date.now(),
      products: previousProducts ?? loadingProducts,
    })
    loadingProducts.then(
      () => this.cachesByPriceTable.set(priceTableCode, { loadedAt: Date.now(), products: loadingProducts }),
      () => {
        if (!previousProducts) this.cachesByPriceTable.delete(priceTableCode)
      },
    )
    return previousProducts ?? loadingProducts
  }

  private async loadProducts(priceTableCode: string): Promise<Product[]> {
    const { originTableCode, percentage } = await this.loadPriceRule(priceTableCode)
    if (originTableCode === priceTableCode) return this.loadPricedProducts(priceTableCode)
    const originProducts = await this.getProducts(originTableCode)
    return originProducts.map((product) => addPercentage(product, percentage))
  }

  /** Uma tabela tem preço próprio ou é um percentual sobre a tabela de origem. */
  private async loadPriceRule(priceTableCode: string): Promise<PriceRule> {
    const priceTable = integerSchema.parse(priceTableCode)
    const [row] = await this.client.query(
      `SELECT TOP 1 CODTABORIG, PERCENTUAL FROM TGFTAB
       WHERE CODTAB = ${priceTable} AND DTVIGOR <= GETDATE()
       ORDER BY DTVIGOR DESC, NUTAB DESC`,
    )
    if (!row) throw new Error(`Tabela de preço ${priceTable} sem versão em vigor`)
    const [originTable, percentage] = priceRuleRowSchema.parse(row)
    if (!percentage || originTable === null) return { originTableCode: priceTableCode, percentage: 0 }
    return { originTableCode: String(originTable), percentage }
  }

  private async loadPricedProducts(priceTableCode: string): Promise<Product[]> {
    const products: Product[] = []
    let lastCode = 0
    while (true) {
      const rows = await this.client.query(
        this.buildProductsSql(priceTableCode, `P.CODPROD > ${lastCode} AND E.AVAILABLE >= 1`),
      )
      const lastProduct = rows.map(toProduct).map((product) => products.push(product) && product).at(-1)
      if (!lastProduct) return products
      lastCode = Number(lastProduct.code)
    }
  }

  private buildProductsSql(priceTableCode: string, condition: string): string {
    const priceTable = integerSchema.parse(priceTableCode)
    const { companyCode, stockLocationCode } = this.options
    return `
      SELECT TOP ${productsPerQuery}
        P.CODPROD, P.DESCRPROD, G.DESCRGRUPOPROD, P.CODVOL, V.VLRVENDA, E.AVAILABLE
      FROM TGFPRO P
      JOIN TGFGRU G ON G.CODGRUPOPROD = P.CODGRUPOPROD
      JOIN (
        SELECT CODPROD, SUM(ESTOQUE - RESERVADO) AS AVAILABLE
        FROM TGFEST
        WHERE CODEMP = ${companyCode} AND CODLOCAL = ${stockLocationCode} AND CODPARC = 0
        GROUP BY CODPROD
      ) E ON E.CODPROD = P.CODPROD
      CROSS APPLY (
        SELECT TOP 1 X.VLRVENDA
        FROM TGFEXC X
        JOIN TGFTAB T ON T.NUTAB = X.NUTAB
        WHERE X.CODPROD = P.CODPROD AND T.CODTAB = ${priceTable} AND T.DTVIGOR <= GETDATE() AND X.VLRVENDA > 0
        ORDER BY T.DTVIGOR DESC, T.NUTAB DESC
      ) V
      WHERE P.ATIVO = 'S' AND P.USOPROD = 'R' AND ${condition}
      ORDER BY P.CODPROD`
  }
}
