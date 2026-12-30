import { useState } from 'react'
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
}

export function ProductsScreen(props: ProductsScreenProps) {
  const { priceTables, orderPriceTableCode, hideOutOfStock } = props
  const [selectedTable, setSelectedTable] = useState('')
  const catalog = useCatalog({ onlyInStock: hideOutOfStock, priceTable: selectedTable })

  return (
    <>
      <h1>Produtos e preços</h1>
      <div className={priceTables.length > 1 ? 'catalogTools' : undefined}>
        <ProductSearch search={catalog.search} onChange={catalog.changeSearch} />
        {priceTables.length > 1 && (
          <label className="selectField">
            <span>Tabela de preço</span>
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
      </div>
      <CategoryFilter
        categories={catalog.categories}
        selectedCategory={catalog.category}
        onChange={catalog.changeCategory}
      />
      {!catalog.isLoading && !catalog.errorMessage && (
        <p className="productCount">
          {catalog.totalProducts === 1 ? '1 produto' : `${countFormatter.format(catalog.totalProducts)} produtos`}
        </p>
      )}
      <ProductList
        catalog={catalog}
        renderProduct={(product) => <ProductInfoCard key={product.code} product={product} />}
      />
    </>
  )
}
