import type {
  TripCaptain,
  TripContent,
  TripDepartureMode,
  TripDestination,
  TripFaq,
  TripHeroMedia,
  TripItineraryDay,
  TripItineraryMode,
  TripLifecycle,
  TripOperatedBy,
  TripReview,
  TripType,
  TripVibeMeter,
  TripVisibility,
} from '../../api/types'

export interface TripFormState {
  operatedBy: TripOperatedBy
  title: string
  slug: string
  summary: string
  description: string
  visibility: TripVisibility
  lifecycle: TripLifecycle
  publishVersion: string
  tripCode: string
  tripType: TripType
  departureMode: TripDepartureMode
  destinations: TripDestination[]
  startDestinationId: string
  endDestinationId: string
  startPoint: string
  endPoint: string
  itineraryMode: TripItineraryMode
  durationDays: number
  days: TripItineraryDay[]
  inclusions: string[]
  exclusions: string[]
  heroMedia: TripHeroMedia
  vibeMeter: TripVibeMeter
  reviews: TripReview[]
  tripCaptain: TripCaptain
  faqs: TripFaq[]
  content: TripContent
}
