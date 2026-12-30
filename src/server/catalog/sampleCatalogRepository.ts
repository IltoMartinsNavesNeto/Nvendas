import type { Product, ProductPage } from '../../shared/contracts.ts'
import type { CatalogRepository, ProductSearch } from './catalogRepository.ts'
import { searchInProducts } from './productSearch.ts'
import { sampleProducts, type SampleProduct } from './sampleProducts.ts'

function toPricedProduct(product: SampleProduct, priceTableCode: string): Product[] {
  const { pricesByTable, ...details } = product
  const priceCents = pricesByTable[priceTableCode]
  return priceCents === undefined ? [] : [{ ...details, priceCents }]
}

function getPricedProducts(priceTableCode: string): Product[] {
  return sampleProducts.flatMap((product) => toPricedProduct(product, priceTableCode))
}

export class SampleCatalogRepository implements CatalogRepository {
  async listCategories(priceTableCode: string): Promise<string[]> {
    return [...new Set(getPricedProducts(priceTableCode).map((product) => product.category))]
  }

  async searchProducts(search: ProductSearch): Promise<ProductPage> {
    return searchInProducts(getPricedProducts(search.priceTableCode), search)
  }

  async findProductsByCodes(productCodes: string[], priceTableCode: string): Promise<Product[]> {
    const requestedCodes = new Set(productCodes)
    return getPricedProducts(priceTableCode).filter((product) => requestedCodes.has(product.code))
  }
}
