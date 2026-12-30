import { useState, type ReactNode } from 'react'
import type { PriceTable } from '../../shared/contracts.ts'
import { CategoryFilter } from '../components/CategoryFilter.tsx'
import { ProductInfoCard } from '../components/ProductInfoCard.tsx'
import { ProductList } from '../components/ProductList.tsx'
import { ProductSearch } from '../components/ProductSearch.tsx'
import { useCatalog } from '../hooks/useCatalog.ts'

const countFormatter = new Intl.NumberFormat('pt-BR')

interface ProductsScreenProps {
  priceTables: PriceTable[]
  orderPriceTableCode: string
  hideOutOfStock: boolean
  renderHeader: (search: ReactNode) => ReactNode
}

export function ProductsScreen(props: ProductsScreenProps) {
  const { priceTables, orderPriceTableCode, hideOutOfStock, renderHeader } = props
  const [selectedTable, setSelectedTable] = useState('')
  const catalog = useCatalog({ onlyInStock: hideOutOfStock, priceTable: selectedTable })

  return (
    <>
      {renderHeader(<ProductSearch search={catalog.search} onChange={catalog.changeSearch} />)}
      <main>
        <h1 className="screenTitle">Produtos e preços</h1>
        {priceTables.length > 0 && (
          <label className="priceTableField">
            Tabela de preço
            <select
              value={selectedTable || orderPriceTableCode}
              onChange={(event) => {
                setSelectedTable(event.target.value)
                catalog.changeCategory('')
              }}
            >
              {priceTables.map(({ code, name }) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        <CategoryFilter
          categories={catalog.categories}
          selectedCategory={catalog.category}
          onChange={catalog.changeCategory}
        />
        {!catalog.isLoading && !catalog.errorMessage && (
          <p className="productCount">{countFormatter.format(catalog.totalProducts)} produtos</p>
        )}
        <ProductList
          catalog={catalog}
          renderProduct={(product) => <ProductInfoCard key={product.code} product={product} />}
        />
      </main>
    </>
  )
}
