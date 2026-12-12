import { BriefcaseBusiness } from 'lucide-react'

import {
  createDesignation,
  deactivateDesignation,
  listDesignations,
  updateDesignation,
} from '../api/endpoints'
import { PERMISSIONS } from '../auth/permissions'
import {
  CodedDirectoryPage,
  type DirectoryFormValues,
} from '../components/access/CodedDirectoryPage'

export function DesignationsPage() {
  return (
    <CodedDirectoryPage
      eyebrow="People"
      title="Designations"
      description="Job titles and roles used across the internal organization."
      singular="Designation"
      icon={BriefcaseBusiness}
      managePermission={PERMISSIONS.DESIGNATIONS_MANAGE}
      emptyTitle="No designations yet"
      emptyDescription="Create the first designation to describe team responsibilities."
      listItems={(params) => listDesignations(params)}
      createItem={(values: DirectoryFormValues) => createDesignation(values)}
      updateItem={(id, values: DirectoryFormValues) => updateDesignation(id, values)}
      deactivateItem={deactivateDesignation}
    />
  )
}
