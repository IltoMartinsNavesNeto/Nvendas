import { useEffect, useState } from 'react'
import type { Product } from '../../shared/contracts.ts'
import { fetchCategories, fetchProducts, getErrorMessage } from '../apiClient.ts'

const searchDelayMs = 250

export type Catalog = ReturnType<typeof useCatalog>

interface CatalogOptions {
  onlyInStock: boolean
  /** Sem este código, o servidor usa a tabela da venda. */
  priceTable?: string
}

export function useCatalog({ onlyInStock, priceTable = '' }: CatalogOptions) {
  const [categories, setCategories] = useState<string[]>([])
  const [totalProducts, setTotalProducts] = useState(0)
  const [products, setProducts] = useState<Product[]>([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)
  const [hasNextPage, setHasNextPage] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    // Sem as categorias a busca continua funcionando, então a falha não interrompe a tela.
    fetchCategories(priceTable).then(setCategories, () => undefined)
  }, [priceTable, reloadCount])

  useEffect(() => {
    const abortController = new AbortController()
    setIsLoading(true)
    setErrorMessage('')

    async function loadProducts() {
      try {
        const productPage = await fetchProducts({ search, category, priceTable, onlyInStock }, page, abortController.signal)
        if (abortController.signal.aborted) return
        setProducts((current) => (page === 1 ? productPage.products : [...current, ...productPage.products]))
        setTotalProducts(productPage.totalProducts)
        setHasNextPage(productPage.hasNextPage)
      } catch (error) {
        if (abortController.signal.aborted) return
        setErrorMessage(getErrorMessage(error))
      }
      setIsLoading(false)
    }

    const timer = setTimeout(loadProducts, search ? searchDelayMs : 0)
    return () => {
      clearTimeout(timer)
      abortController.abort()
    }
  }, [search, category, priceTable, onlyInStock, page, reloadCount])

  function changeSearch(nextSearch: string) {
    setSearch(nextSearch)
    setPage(1)
  }

  function changeCategory(nextCategory: string) {
    setCategory(nextCategory)
    setPage(1)
  }

  function reload() {
    setPage(1)
    setReloadCount((count) => count + 1)
  }

  return {
    categories,
    totalProducts,
    products,
    search,
    category,
    hasNextPage,
    isLoading,
    errorMessage,
    changeSearch,
    changeCategory,
    reload,
    loadNextPage: () => setPage((current) => current + 1),
  }
}
