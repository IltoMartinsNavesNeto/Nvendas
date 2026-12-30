import type { ReactNode } from 'react'
import type { Product } from '../../shared/contracts.ts'
import type { Catalog } from '../hooks/useCatalog.ts'

interface ProductListProps {
  catalog: Catalog
  renderProduct: (product: Product) => ReactNode
}

export function ProductList({ catalog, renderProduct }: ProductListProps) {
  const isReady = !catalog.isLoading && !catalog.errorMessage
  return (
    <>
      <ul className="productList" aria-busy={catalog.isLoading}>
        {catalog.products.map(renderProduct)}
      </ul>
      <div className="listStatus" role="status">
        {catalog.isLoading && <p>Carregando produtos…</p>}
        {catalog.errorMessage && (
          <>
            <p>{catalog.errorMessage}</p>
            <button type="button" className="secondaryButton" onClick={catalog.reload}>
              Tentar de novo
            </button>
          </>
        )}
        {isReady && catalog.products.length === 0 && (
          <p>Nenhum produto encontrado. Tente outro nome ou o código.</p>
        )}
        {isReady && catalog.hasNextPage && (
          <button type="button" className="secondaryButton" onClick={catalog.loadNextPage}>
            Mostrar mais produtos
          </button>
        )}
      </div>
    </>
  )
}
