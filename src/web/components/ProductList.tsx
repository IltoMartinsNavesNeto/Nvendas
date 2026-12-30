import type { ReactNode } from 'react'
import type { Product } from '../../shared/contracts.ts'
import type { Catalog } from '../hooks/useCatalog.ts'

const placeholderKeys = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]

interface ProductListProps {
  catalog: Catalog
  renderProduct: (product: Product) => ReactNode
}

export function ProductList({ catalog, renderProduct }: ProductListProps) {
  const { products, isLoading, errorMessage } = catalog
  const isReady = !isLoading && !errorMessage
  return (
    <>
      <ul className="productList" aria-busy={isLoading}>
        {products.map(renderProduct)}
        {isLoading &&
          products.length === 0 &&
          placeholderKeys.map((key) => <li key={key} className="productCard isPlaceholder" aria-hidden="true" />)}
      </ul>
      <div className="listStatus" role="status">
        {isLoading && <p>Carregando produtos…</p>}
        {errorMessage && (
          <>
            <p>{errorMessage}</p>
            <button type="button" className="secondaryButton" onClick={catalog.reload}>
              Tentar de novo
            </button>
          </>
        )}
        {isReady && products.length === 0 && <p>Nenhum produto encontrado. Tente outro nome ou o código.</p>}
        {isReady && catalog.hasNextPage && (
          <button type="button" className="secondaryButton" onClick={catalog.loadNextPage}>
            Mostrar mais produtos
          </button>
        )}
      </div>
    </>
  )
}
