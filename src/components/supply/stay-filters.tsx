import { ChevronDown, RotateCcw, Search, SlidersHorizontal } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ALL_AMENITIES,
  DESTINATIONS,
  HOTEL_CATEGORIES,
  ROOM_OPTIONS,
  STAY_STATUSES,
  STAY_TYPES,
  STAR_RATINGS,
} from '@/pages/supply/stay-data'
import {
  countActiveStayFilters,
  type StayFilterState,
} from '@/pages/supply/stay-filter-state'

interface MultiSelectFilterProps<T extends string> {
  label: string
  options: readonly T[]
  selected: T[]
  onChange: (next: T[]) => void
}

function MultiSelectFilter<T extends string>({
  label,
  options,
  selected,
  onChange,
}: MultiSelectFilterProps<T>) {
  const handleCheckedChange = (option: T, checked: boolean | 'indeterminate') => {
    if (checked === true) {
      onChange([...selected, option])
    } else {
      onChange(selected.filter((value) => value !== option))
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" className="w-full justify-between font-normal">
          <span className="truncate">
            {selected.length > 0 ? `${label} (${selected.length})` : label}
          </span>
          <ChevronDown className="size-4 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-72 w-64 overflow-y-auto">
        {options.map((option) => (
          <DropdownMenuCheckboxItem
            key={option}
            checked={selected.includes(option)}
            onCheckedChange={(checked) => handleCheckedChange(option, checked)}
            onSelect={(event) => event.preventDefault()}
          >
            {option}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface StayFiltersProps {
  filters: StayFilterState
  onChange: (next: StayFilterState) => void
  onReset: () => void
}

export function StayFilters({ filters, onChange, onReset }: StayFiltersProps) {
  const activeCount = countActiveStayFilters(filters)
  const update = <Key extends keyof StayFilterState>(
    key: Key,
    value: StayFilterState[Key],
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
          <Label htmlFor="stay-search" className="text-xs text-muted-foreground">
            Search by name
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="stay-search"
              type="search"
              placeholder="Search stays..."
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
              {DESTINATIONS.map((destination) => (
                <SelectItem key={destination} value={destination}>
                  {destination}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Type</Label>
          <Select value={filters.type} onValueChange={(value) => update('type', value)}>
            <SelectTrigger className="w-full" aria-label="Stay type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {STAY_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Hotel category</Label>
          <Select
            value={filters.category}
            onValueChange={(value) => update('category', value)}
          >
            <SelectTrigger className="w-full" aria-label="Hotel category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {HOTEL_CATEGORIES.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Star rating</Label>
          <Select
            value={filters.starRating}
            onValueChange={(value) => update('starRating', value)}
          >
            <SelectTrigger className="w-full" aria-label="Star rating">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any rating</SelectItem>
              {STAR_RATINGS.map((rating) => (
                <SelectItem key={rating} value={String(rating)}>
                  {rating} {rating === 1 ? 'star' : 'stars'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Status</Label>
          <Select value={filters.status} onValueChange={(value) => update('status', value)}>
            <SelectTrigger className="w-full" aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STAY_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {status}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Room options</Label>
          <MultiSelectFilter
            label="All room options"
            options={ROOM_OPTIONS}
            selected={filters.roomOptions}
            onChange={(value) => update('roomOptions', value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Amenities</Label>
          <MultiSelectFilter
            label="All amenities"
            options={ALL_AMENITIES}
            selected={filters.amenities}
            onChange={(value) => update('amenities', value)}
          />
        </div>
      </div>
    </section>
  )
}
