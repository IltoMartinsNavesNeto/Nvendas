import type { Product, ProductPage } from '../../shared/contracts.ts'
import type { CatalogRepository, ProductSearch } from './catalogRepository.ts'
import { sampleProducts, type SampleProduct } from './sampleProducts.ts'

function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

function matchesSearch(product: SampleProduct, searchText: string): boolean {
  const productText = normalizeText(`${product.code} ${product.name}`)
  return normalizeText(searchText)
    .split(/\s+/)
    .every((word) => productText.includes(word))
}

function toPricedProduct(product: SampleProduct, priceTableCode: string): Product[] {
  const { pricesByTable, ...details } = product
  const priceCents = pricesByTable[priceTableCode]
  return priceCents === undefined ? [] : [{ ...details, priceCents }]
}

export class SampleCatalogRepository implements CatalogRepository {
  async listCategories(): Promise<string[]> {
    return [...new Set(sampleProducts.map((product) => product.category))]
  }

  async searchProducts(search: ProductSearch): Promise<ProductPage> {
    const matchingProducts = sampleProducts
      .filter((product) => !search.category || product.category === search.category)
      .filter((product) => matchesSearch(product, search.searchText))
      .flatMap((product) => toPricedProduct(product, search.priceTableCode))
    const firstIndex = (search.page - 1) * search.pageSize
    const lastIndex = firstIndex + search.pageSize

    return {
      products: matchingProducts.slice(firstIndex, lastIndex),
      totalProducts: matchingProducts.length,
      hasNextPage: lastIndex < matchingProducts.length,
    }
  }

  async findProductsByCodes(productCodes: string[], priceTableCode: string): Promise<Product[]> {
    const requestedCodes = new Set(productCodes)
    return sampleProducts
      .filter((product) => requestedCodes.has(product.code))
      .flatMap((product) => toPricedProduct(product, priceTableCode))
  }
}
