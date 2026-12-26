import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { SupplyOptionRef } from '@/pages/supply/supply-option-data'
import {
  countActiveTransportFilters,
  type TransportFilterState,
} from '@/pages/supply/transport-filter-state'

interface TransportFiltersProps {
  filters: TransportFilterState
  kinds: SupplyOptionRef[]
  drivenByOptions: SupplyOptionRef[]
  onChange: (next: TransportFilterState) => void
  onReset: () => void
}

export function TransportFilters({
  filters,
  kinds,
  drivenByOptions,
  onChange,
  onReset,
}: TransportFiltersProps) {
  const activeCount = countActiveTransportFilters(filters)
  const update = <Key extends keyof TransportFilterState>(
    key: Key,
    value: TransportFilterState[Key],
  ) => {
    onChange({ ...filters, [key]: value })
  }

  return (
    <section className="rounded-xl border bg-card p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <SlidersHorizontal className="size-4 text-muted-foreground" />
          Filters
        </div>
        {activeCount > 0 ? (
          <Button type="button" variant="ghost" size="sm" onClick={onReset}>
            <RotateCcw className="size-3.5" />
            Clear ({activeCount})
          </Button>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="transport-search" className="text-xs text-muted-foreground">
            Search by name
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="transport-search"
              type="search"
              placeholder="Search transport..."
              value={filters.query}
              onChange={(event) => update('query', event.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Kind</Label>
          <Select value={filters.kindId} onValueChange={(value) => update('kindId', value)}>
            <SelectTrigger className="w-full" aria-label="Transport kind">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All kinds</SelectItem>
              {kinds.map((kind) => (
                <SelectItem key={kind.id} value={kind.id}>
                  {kind.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Driven by</Label>
          <Select
            value={filters.drivenById}
            onValueChange={(value) => update('drivenById', value)}
          >
            <SelectTrigger className="w-full" aria-label="Driven by">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any</SelectItem>
              {drivenByOptions.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </section>
  )
}
