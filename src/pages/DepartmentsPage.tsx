import { Building2 } from 'lucide-react'

import {
  createDepartment,
  deactivateDepartment,
  listDepartments,
  updateDepartment,
} from '../api/endpoints'
import { PERMISSIONS } from '../auth/permissions'
import {
  CodedDirectoryPage,
  type DirectoryFormValues,
} from '../components/access/CodedDirectoryPage'

export function DepartmentsPage() {
  return (
    <CodedDirectoryPage
      eyebrow="People"
      title="Departments"
      description="The organization units internal users belong to."
      singular="Department"
      icon={Building2}
      managePermission={PERMISSIONS.DEPARTMENTS_MANAGE}
      emptyTitle="No departments yet"
      emptyDescription="Create the first department to organize your internal team."
      listItems={(params) => listDepartments(params)}
      createItem={(values: DirectoryFormValues) => createDepartment(values)}
      updateItem={(id, values: DirectoryFormValues) => updateDepartment(id, values)}
      deactivateItem={deactivateDepartment}
    />
  )
}
