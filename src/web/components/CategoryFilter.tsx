interface CategoryFilterProps {
  categories: string[]
  selectedCategory: string
  onChange: (category: string) => void
}

export function CategoryFilter({ categories, selectedCategory, onChange }: CategoryFilterProps) {
  return (
    <nav className="categories" aria-label="Categorias">
      {['', ...categories].map((category) => (
        <button
          key={category}
          type="button"
          aria-pressed={selectedCategory === category}
          onClick={() => onChange(category)}
        >
          {category || 'Todos'}
        </button>
      ))}
    </nav>
  )
}
