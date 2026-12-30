import { Icon } from './Icon.tsx'

interface ProductSearchProps {
  search: string
  onChange: (search: string) => void
}

export function ProductSearch({ search, onChange }: ProductSearchProps) {
  return (
    <div className="productSearch">
      <label>
        <Icon name="search" />
        <input
          type="search"
          aria-label="Buscar produto por nome ou código"
          placeholder="Nome ou código do produto"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={80}
          value={search}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            // A busca já acontece ao digitar; Enter só recolhe o teclado do celular.
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
        />
      </label>
    </div>
  )
}
