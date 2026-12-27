import type { NamedRef } from '@/pages/access/access-data'

export interface User {
  id: string
  firstName: string
  lastName: string
  phoneCountryCode: string
  phoneNumber: string
  email: string
  designation: NamedRef
  department: NamedRef
}
