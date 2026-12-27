import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet.markercluster'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'

import { cn } from '@/lib/utils'

export interface MapPlace {
  id: string
  name: string
  latitude: number
  longitude: number
  subtitle?: string
}

export interface MapCoordinates {
  latitude: number
  longitude: number
}

interface DestinationMapProps {
  places?: MapPlace[]
  selectedId?: string | null
  onSelect?: (id: string) => void
  onPick?: (coordinates: MapCoordinates) => void
  pickedPoint?: MapCoordinates | null
  center?: MapCoordinates | null
  zoom?: number
  className?: string
  emptyMessage?: string
}

const TILE_URL =
  (import.meta.env.VITE_MAP_TILE_URL as string | undefined)?.trim() ||
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILE_ATTRIBUTION =
  (import.meta.env.VITE_MAP_ATTRIBUTION as string | undefined)?.trim() ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

function markerIcon(selected: boolean): L.DivIcon {
  const size = selected ? 22 : 16
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:${
      selected ? '#dc2626' : '#2563eb'
    };border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);"></span>`,
  })
}

function pickIcon(): L.DivIcon {
  return L.divIcon({
    className: '',
    iconSize: [22, 22],
    iconAnchor: [11, 22],
    html: '<span style="display:block;width:22px;height:22px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#dc2626;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35);"></span>',
  })
}

function safePopupElement(place: MapPlace): HTMLElement {
  const container = document.createElement('div')
  container.style.minWidth = '140px'
  const title = document.createElement('strong')
  title.textContent = place.name
  container.appendChild(title)
  if (place.subtitle) {
    const subtitle = document.createElement('div')
    subtitle.style.fontSize = '12px'
    subtitle.style.opacity = '0.75'
    subtitle.textContent = place.subtitle
    container.appendChild(subtitle)
  }
  return container
}

export function DestinationMap({
  places = [],
  selectedId = null,
  onSelect,
  onPick,
  pickedPoint = null,
  center = null,
  zoom = 5,
  className,
  emptyMessage,
}: DestinationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const clusterRef = useRef<L.MarkerClusterGroup | null>(null)
  const pickMarkerRef = useRef<L.Marker | null>(null)
  const onSelectRef = useRef(onSelect)
  const onPickRef = useRef(onPick)

  useEffect(() => {
    onSelectRef.current = onSelect
    onPickRef.current = onPick
  }, [onSelect, onPick])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const initialCenter: [number, number] = center
      ? [center.latitude, center.longitude]
      : [22.9734, 78.6569]
    const map = L.map(containerRef.current, {
      zoomControl: true,
      attributionControl: true,
    }).setView(initialCenter, zoom)
    L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 }).addTo(
      map,
    )
    const clusters = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 48,
      spiderfyOnMaxZoom: true,
    })
    clusters.addTo(map)
    map.on('click', (event: L.LeafletMouseEvent) => {
      onPickRef.current?.({
        latitude: Number(event.latlng.lat.toFixed(6)),
        longitude: Number(event.latlng.lng.toFixed(6)),
      })
    })
    mapRef.current = map
    clusterRef.current = clusters
    return () => {
      map.remove()
      mapRef.current = null
      clusterRef.current = null
      pickMarkerRef.current = null
    }
    // Map instance is created once; follow-up updates are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const clusters = clusterRef.current
    if (!map || !clusters) return
    clusters.clearLayers()
    const markersById = new Map<string, L.Marker>()
    for (const place of places) {
      if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude))
        continue
      const selected = place.id === selectedId
      const marker = L.marker([place.latitude, place.longitude], {
        icon: markerIcon(selected),
        keyboard: true,
      })
      marker.bindPopup(safePopupElement(place))
      marker.on('click', () => onSelectRef.current?.(place.id))
      markersById.set(place.id, marker)
      clusters.addLayer(marker)
    }
    if (places.length === 0) return
    if (selectedId) {
      const selectedPlace = places.find((place) => place.id === selectedId)
      const marker = markersById.get(selectedId)
      if (selectedPlace && marker) {
        const targetZoom = Math.max(map.getZoom(), 9)
        clusters.zoomToShowLayer(marker, () => {
          marker.openPopup()
        })
        map.flyTo(
          [selectedPlace.latitude, selectedPlace.longitude],
          targetZoom,
          {
            duration: 0.6,
          },
        )
      }
      return
    }
    if (places.length > 1) {
      const bounds = L.latLngBounds(
        places.map((place) => [place.latitude, place.longitude]),
      )
      map.fitBounds(bounds.pad(0.2), { maxZoom: 8, animate: true })
    } else if (places.length === 1) {
      const only = places[0]!
      map.flyTo([only.latitude, only.longitude], Math.max(map.getZoom(), 8), {
        duration: 0.6,
      })
    }
  }, [places, selectedId])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (pickedPoint) {
      const position: [number, number] = [
        pickedPoint.latitude,
        pickedPoint.longitude,
      ]
      if (!pickMarkerRef.current) {
        pickMarkerRef.current = L.marker(position, {
          icon: pickIcon(),
          draggable: Boolean(onPick),
        }).addTo(map)
        pickMarkerRef.current.on('dragend', () => {
          const marker = pickMarkerRef.current
          if (!marker) return
          const latlng = marker.getLatLng()
          onPickRef.current?.({
            latitude: Number(latlng.lat.toFixed(6)),
            longitude: Number(latlng.lng.toFixed(6)),
          })
        })
      } else {
        pickMarkerRef.current.setLatLng(position)
      }
      map.flyTo(position, Math.max(map.getZoom(), 9), { duration: 0.5 })
    } else if (pickMarkerRef.current) {
      pickMarkerRef.current.remove()
      pickMarkerRef.current = null
    }
  }, [pickedPoint, onPick])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !center) return
    map.flyTo(
      [center.latitude, center.longitude],
      Math.max(map.getZoom(), zoom),
      {
        duration: 0.5,
      },
    )
  }, [center, zoom])

  const showEmpty = !onPick && places.length === 0 && Boolean(emptyMessage)

  return (
    <div
      className={cn(
        'relative isolate z-0 overflow-hidden rounded-xl border bg-muted',
        className ?? 'h-80 w-full',
      )}
    >
      <div ref={containerRef} className="h-full w-full" />
      {showEmpty ? (
        <div className="absolute inset-0 z-[500] grid place-items-center bg-background/70 p-4 text-center text-sm text-muted-foreground backdrop-blur-[1px]">
          {emptyMessage}
        </div>
      ) : null}
    </div>
  )
}
