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
import type { NamedRef } from '@/pages/access/access-data'
import {
  countActiveUserFilters,
  type UserFilterState,
} from '@/pages/users/user-filter-state'

interface UserFiltersProps {
  filters: UserFilterState
  departments: NamedRef[]
  designations: NamedRef[]
  onChange: (next: UserFilterState) => void
  onReset: () => void
}

export function UserFilters({
  filters,
  departments,
  designations,
  onChange,
  onReset,
}: UserFiltersProps) {
  const activeCount = countActiveUserFilters(filters)
  const update = <Key extends keyof UserFilterState>(
    key: Key,
    value: UserFilterState[Key],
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
          <Label htmlFor="user-search" className="text-xs text-muted-foreground">
            Search by name or email
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="user-search"
              type="search"
              placeholder="Search users..."
              value={filters.query}
              onChange={(event) => update('query', event.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Department</Label>
          <Select
            value={filters.departmentId}
            onValueChange={(value) => update('departmentId', value)}
          >
            <SelectTrigger className="w-full" aria-label="Department">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All departments</SelectItem>
              {departments.map((department) => (
                <SelectItem key={department.id} value={department.id}>
                  {department.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Designation</Label>
          <Select
            value={filters.designationId}
            onValueChange={(value) => update('designationId', value)}
          >
            <SelectTrigger className="w-full" aria-label="Designation">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All designations</SelectItem>
              {designations.map((designation) => (
                <SelectItem key={designation.id} value={designation.id}>
                  {designation.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </section>
  )
}
