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
  STAY_STATUSES,
  STAR_RATINGS,
  type StayOptionRef,
} from '@/pages/supply/stay-data'
import {
  countActiveStayFilters,
  type StayFilterState,
} from '@/pages/supply/stay-filter-state'

interface MultiSelectFilterProps {
  label: string
  options: readonly StayOptionRef[]
  selected: string[]
  onChange: (next: string[]) => void
}

function MultiSelectFilter({ label, options, selected, onChange }: MultiSelectFilterProps) {
  const handleCheckedChange = (optionId: string, checked: boolean | 'indeterminate') => {
    if (checked === true) {
      onChange([...selected, optionId])
    } else {
      onChange(selected.filter((value) => value !== optionId))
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
            key={option.id}
            checked={selected.includes(option.id)}
            onCheckedChange={(checked) => handleCheckedChange(option.id, checked)}
            onSelect={(event) => event.preventDefault()}
          >
            {option.name}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface StayFiltersProps {
  filters: StayFilterState
  destinations: string[]
  locations: string[]
  types: StayOptionRef[]
  hotelCategories: StayOptionRef[]
  roomOptions: StayOptionRef[]
  amenities: StayOptionRef[]
  onChange: (next: StayFilterState) => void
  onReset: () => void
}

export function StayFilters({
  filters,
  destinations,
  locations,
  types,
  hotelCategories,
  roomOptions,
  amenities,
  onChange,
  onReset,
}: StayFiltersProps) {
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
              {destinations.map((destination) => (
                <SelectItem key={destination} value={destination}>
                  {destination}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Location</Label>
          <Select
            value={filters.location}
            onValueChange={(value) => update('location', value)}
          >
            <SelectTrigger className="w-full" aria-label="Location">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All locations</SelectItem>
              {locations.map((location) => (
                <SelectItem key={location} value={location}>
                  {location}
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
              {types.map((type) => (
                <SelectItem key={type.id} value={type.id}>
                  {type.name}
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
              {hotelCategories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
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
            options={roomOptions}
            selected={filters.roomOptions}
            onChange={(value) => update('roomOptions', value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Amenities</Label>
          <MultiSelectFilter
            label="All amenities"
            options={amenities}
            selected={filters.amenities}
            onChange={(value) => update('amenities', value)}
          />
        </div>
      </div>
    </section>
  )
}
