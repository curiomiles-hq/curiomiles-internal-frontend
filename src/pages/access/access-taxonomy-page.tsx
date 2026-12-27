import { TaxonomyManager } from '@/components/access/taxonomy-manager'

export function DepartmentsPage() {
  return <TaxonomyManager kind="department" />
}

export function DesignationsPage() {
  return <TaxonomyManager kind="designation" />
}
