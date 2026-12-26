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
import { ACTIVITY_DURATION_OPTIONS } from '@/pages/supply/activity-data'
import type { SupplyOptionRef } from '@/pages/supply/supply-option-data'
import {
  countActiveActivityFilters,
  type ActivityFilterState,
} from '@/pages/supply/activity-filter-state'

interface ActivityFiltersProps {
  filters: ActivityFilterState
  destinations: string[]
  categories: SupplyOptionRef[]
  onChange: (next: ActivityFilterState) => void
  onReset: () => void
}

export function ActivityFilters({
  filters,
  destinations,
  categories,
  onChange,
  onReset,
}: ActivityFiltersProps) {
  const activeCount = countActiveActivityFilters(filters)
  const update = <Key extends keyof ActivityFilterState>(
    key: Key,
    value: ActivityFilterState[Key],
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
        <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
          <Label htmlFor="activity-search" className="text-xs text-muted-foreground">
            Search by name
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="activity-search"
              type="search"
              placeholder="Search activities..."
              value={filters.query}
              onChange={(event) => update('query', event.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Destination</Label>
          <Select
            value={filters.destination}
            onValueChange={(value) => update('destination', value)}
          >
            <SelectTrigger className="w-full" aria-label="Destination">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All destinations</SelectItem>
              {destinations.map((destination) => (
                <SelectItem key={destination} value={destination}>
                  {destination}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Category</Label>
          <Select
            value={filters.categoryId}
            onValueChange={(value) => update('categoryId', value)}
          >
            <SelectTrigger className="w-full" aria-label="Activity category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Duration</Label>
          <Select value={filters.duration} onValueChange={(value) => update('duration', value)}>
            <SelectTrigger className="w-full" aria-label="Duration">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any duration</SelectItem>
              {ACTIVITY_DURATION_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={String(option.value)}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </section>
  )
}
