import { Search } from 'lucide-react'
import type { InputHTMLAttributes } from 'react'

interface SearchInputProps extends InputHTMLAttributes<HTMLInputElement> {
  className?: string
}

export function SearchInput({ className = '', ...props }: SearchInputProps) {
  return (
    <div className={`search-input ${className}`.trim()}>
      <Search size={16} aria-hidden="true" />
      <input type="search" {...props} />
    </div>
  )
}
