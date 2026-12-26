export const TRANSPORT_KINDS = ['Group Vehicle', 'Car', 'Bike'] as const
export type TransportKind = (typeof TRANSPORT_KINDS)[number]

export const TRANSPORT_DRIVEN_BY = ['Driver', 'Self'] as const
export type TransportDrivenBy = (typeof TRANSPORT_DRIVEN_BY)[number]

export interface Transport {
  id: string
  name: string
  kind: TransportKind
  drivenBy: TransportDrivenBy
  capacity: number
  description: string
  photoUrl: string
}
