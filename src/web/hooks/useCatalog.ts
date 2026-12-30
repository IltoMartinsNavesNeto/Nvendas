import { useEffect, useState } from 'react'
import type { Product, StoreInfo } from '../../shared/contracts.ts'
import { fetchStore, fetchProducts, getErrorMessage } from '../apiClient.ts'

const searchDelayMs = 250

export function useCatalog() {
  const [store, setStore] = useState<StoreInfo>({ categories: [], isSimulation: false })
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
    fetchStore().then(setStore, () => undefined)
  }, [reloadCount])

  useEffect(() => {
    const abortController = new AbortController()
    setIsLoading(true)
    setErrorMessage('')

    async function loadProducts() {
      try {
        const productPage = await fetchProducts(search, category, page, abortController.signal)
        if (abortController.signal.aborted) return
        setProducts((current) => (page === 1 ? productPage.products : [...current, ...productPage.products]))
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
  }, [search, category, page, reloadCount])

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
    store,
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
