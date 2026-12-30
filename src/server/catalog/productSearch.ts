import type { Product, ProductPage } from '../../shared/contracts.ts'
import type { ProductSearch } from './catalogRepository.ts'

function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

export function searchInProducts(products: Product[], search: ProductSearch): ProductPage {
  const searchWords = normalizeText(search.searchText).split(/\s+/)
  const matchingProducts = products.filter((product) => {
    if (search.category && product.category !== search.category) return false
    if (search.onlyInStock && product.stockQuantity <= 0) return false
    const productText = normalizeText(`${product.code} ${product.name}`)
    return searchWords.every((word) => productText.includes(word))
  })
  const firstIndex = (search.page - 1) * search.pageSize
  const lastIndex = firstIndex + search.pageSize

  return {
    products: matchingProducts.slice(firstIndex, lastIndex),
    totalProducts: matchingProducts.length,
    hasNextPage: lastIndex < matchingProducts.length,
  }
}
