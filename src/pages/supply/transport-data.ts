import type { SupplyOptionRef } from './supply-option-data'

export type { SupplyOptionRef }

export interface Transport {
  id: string
  name: string
  kind: SupplyOptionRef
  drivenBy: SupplyOptionRef
  capacity: number
  description: string
  photoUrl: string
}
