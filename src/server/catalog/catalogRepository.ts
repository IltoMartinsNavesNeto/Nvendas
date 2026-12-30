import type { Product, ProductPage } from '../../shared/contracts.ts'

export interface ProductSearch {
  searchText: string
  category: string
  page: number
  pageSize: number
  priceTableCode: string
  onlyInStock: boolean
}

export interface CatalogRepository {
  listCategories(priceTableCode: string): Promise<string[]>
  searchProducts(search: ProductSearch): Promise<ProductPage>
  findProductsByCodes(productCodes: string[], priceTableCode: string): Promise<Product[]>
}
