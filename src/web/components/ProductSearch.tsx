interface ProductSearchProps {
  search: string
  onChange: (search: string) => void
}

export function ProductSearch({ search, onChange }: ProductSearchProps) {
  return (
    <input
      type="search"
      aria-label="Buscar produto por nome ou código"
      placeholder="Nome ou código do produto"
      maxLength={80}
      value={search}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}
