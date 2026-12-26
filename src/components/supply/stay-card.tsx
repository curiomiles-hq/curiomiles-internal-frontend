import { ExternalLink, MapPin, Phone, Star, UserRound } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import type { Stay } from '@/pages/supply/stay-data'

export function StayCard({ stay }: { stay: Stay }) {
  const coverPhoto = stay.photos[0]
  const morePhotos = stay.photos.slice(1)

  return (
    <Card className="flex h-full flex-col gap-0 overflow-hidden py-0">
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        {coverPhoto ? (
          <img
            src={coverPhoto.url}
            alt={coverPhoto.alt}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : null}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          {coverPhoto ? <Badge variant="secondary">{coverPhoto.tag}</Badge> : <span />}
          <Badge variant={stay.status === 'Active' ? 'default' : 'secondary'}>
            {stay.status}
          </Badge>
        </div>
        <Badge variant="secondary" className="absolute right-3 bottom-3">
          {stay.photos.length} {stay.photos.length === 1 ? 'photo' : 'photos'}
        </Badge>
      </div>

      <CardHeader className="gap-2 px-4 pt-4">
        <CardTitle className="text-base leading-snug sm:text-lg">{stay.name}</CardTitle>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" />
            {stay.destination}
          </span>
          <span aria-hidden="true">·</span>
          <Badge variant="outline">{stay.type}</Badge>
          <Badge variant="outline">{stay.hotelCategory}</Badge>
        </div>
        <div
          className="flex items-center gap-0.5"
          aria-label={`${stay.starRating} out of 5 stars`}
        >
          {Array.from({ length: 5 }, (_, index) => (
            <Star
              key={index}
              className={
                index < stay.starRating
                  ? 'size-3.5 fill-amber-400 text-amber-400'
                  : 'size-3.5 text-muted-foreground/40'
              }
            />
          ))}
          <span className="ml-1 text-xs text-muted-foreground">{stay.starRating}/5</span>
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-4">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Room options</p>
          <div className="flex flex-wrap gap-1.5">
            {stay.roomOptions.map((option) => (
              <Badge key={option} variant="secondary">
                {option}
              </Badge>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Amenities</p>
          <div className="flex flex-wrap gap-1.5">
            {stay.amenities.map((amenity) => (
              <Badge key={amenity} variant="outline">
                {amenity}
              </Badge>
            ))}
          </div>
        </div>

        {morePhotos.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">More photos</p>
            <div className="flex flex-wrap gap-2">
              {morePhotos.map((photo) => (
                <div key={photo.id} className="w-20">
                  <img
                    src={photo.url}
                    alt={photo.alt}
                    loading="lazy"
                    className="aspect-square w-full rounded-md object-cover"
                  />
                  <p className="mt-1 truncate text-[11px] text-muted-foreground">{photo.tag}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <Separator />

        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Vendor POC</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="inline-flex items-center gap-1.5">
              <UserRound className="size-3.5 text-muted-foreground" />
              {stay.vendorPocName}
            </span>
            <a
              href={`tel:${stay.vendorPocNumber.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <Phone className="size-3.5" />
              {stay.vendorPocNumber}
            </a>
          </div>
        </div>

        <div className="mt-auto pt-1">
          <Button variant="outline" size="sm" asChild>
            <a href={stay.mapPinUrl} target="_blank" rel="noreferrer">
              <MapPin />
              Map pin
              <ExternalLink className="size-3.5" />
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
