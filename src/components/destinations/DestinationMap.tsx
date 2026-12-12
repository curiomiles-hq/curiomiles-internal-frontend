import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'

import type { City } from '../../api/types'

interface DestinationMapProps {
  cities: City[]
  activeId: string | null
  onSelect: (cityId: string) => void
}

const WORLD_CENTER: L.LatLngExpression = [20, 10]
const WORLD_ZOOM = 2

function markerIcon(active: boolean): L.DivIcon {
  return L.divIcon({
    className: `destination-map-marker${active ? ' is-active' : ''}`,
    html: '<span class="destination-map-marker-ring"></span><span class="destination-map-marker-dot"></span>',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  })
}

export function DestinationMap({ cities, activeId, onSelect }: DestinationMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerLayerRef = useRef<L.LayerGroup | null>(null)
  const markersRef = useRef(new Map<string, L.Marker>())
  const onSelectRef = useRef(onSelect)

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      return
    }

    const map = L.map(container, {
      center: WORLD_CENTER,
      zoom: WORLD_ZOOM,
      scrollWheelZoom: false,
      zoomControl: false,
      worldCopyJump: true,
    })

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map)

    L.control.zoom({ position: 'topright' }).addTo(map)

    mapRef.current = map
    markerLayerRef.current = L.layerGroup().addTo(map)

    const resizeObserver = new ResizeObserver(() => map.invalidateSize())
    resizeObserver.observe(container)
    const resizeFrame = requestAnimationFrame(() => map.invalidateSize())

    return () => {
      cancelAnimationFrame(resizeFrame)
      resizeObserver.disconnect()
      map.remove()
      mapRef.current = null
      markerLayerRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    const markerLayer = markerLayerRef.current
    if (!map || !markerLayer) {
      return
    }

    markerLayer.clearLayers()
    markersRef.current.clear()

    const mappable = cities.filter(
      (city) => Number.isFinite(city.lat) && Number.isFinite(city.lng),
    )

    if (mappable.length === 0) {
      map.setView(WORLD_CENTER, WORLD_ZOOM)
      return
    }

    const bounds = L.latLngBounds([])

    mappable.forEach((city) => {
      const position = L.latLng(city.lat, city.lng)
      bounds.extend(position)

      const marker = L.marker(position, {
        icon: markerIcon(false),
        title: city.name,
        riseOnHover: true,
      })
      marker.on('click', () => onSelectRef.current(city.id))
      marker.addTo(markerLayer)
      markersRef.current.set(city.id, marker)
    })

    if (mappable.length === 1) {
      map.setView(bounds.getCenter(), 6)
    } else {
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 7 })
    }
  }, [cities])

  useEffect(() => {
    const map = mapRef.current
    if (!map) {
      return
    }

    markersRef.current.forEach((marker, id) => {
      const isActive = id === activeId
      marker.setIcon(markerIcon(isActive))
      marker.setZIndexOffset(isActive ? 1000 : 0)

      if (isActive && !map.getBounds().pad(-0.15).contains(marker.getLatLng())) {
        map.panTo(marker.getLatLng(), { animate: true })
      }
    })
  }, [activeId, cities])

  return (
    <div
      ref={containerRef}
      className="destination-map"
      role="region"
      aria-label="Map of matching destinations"
    />
  )
}
