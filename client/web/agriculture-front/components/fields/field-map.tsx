"use client"

import { useEffect, useState } from "react"
import type { Field } from "@/lib/api/fields"

interface FieldMapProps {
  field: Field
  className?: string
}

export function FieldMap({ field, className = "" }: FieldMapProps) {
  const [isClient, setIsClient] = useState(false)
  const [mapComponents, setMapComponents] = useState<any>(null)

  useEffect(() => {
    setIsClient(true)
    // Load Leaflet components dynamically
    const loadMap = async () => {
      try {
        const { MapContainer, TileLayer, Polygon, Popup } = await import('react-leaflet')
        setMapComponents({ MapContainer, TileLayer, Polygon, Popup })
      } catch (error) {
        console.error('Failed to load map components:', error)
      }
    }
    loadMap()
  }, [])

  // Convert field geometry to Leaflet format
  const getFieldBounds = (): [number, number][] => {
    if (!field.geom || !field.geom.coordinates || !field.geom.coordinates[0]) {
      return []
    }

    // Convert [lng, lat] to [lat, lng] for Leaflet
    return field.geom.coordinates[0].map((coord: number[]) => {
      const [lng, lat] = coord
      return [lat, lng] as [number, number]
    })
  }

  // Calculate center point from field bounds
  const getCenter = (): [number, number] => {
    const bounds = getFieldBounds()
    if (bounds.length === 0) {
      return [37.9755, 23.7348] // Default to Athens, Greece
    }

    const lats = bounds.map((coord) => coord[0])
    const lngs = bounds.map((coord) => coord[1])
    
    const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2
    const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2
    
    return [centerLat, centerLng]
  }

  // Calculate appropriate zoom level based on field size
  const getZoom = (): number => {
    const bounds = getFieldBounds()
    if (bounds.length === 0) return 10

    const lats = bounds.map((coord) => coord[0])
    const lngs = bounds.map((coord) => coord[1])
    
    const latDiff = Math.max(...lats) - Math.min(...lats)
    const lngDiff = Math.max(...lngs) - Math.min(...lngs)
    const maxDiff = Math.max(latDiff, lngDiff)
    
    // Estimate zoom level based on coordinate difference
    if (maxDiff > 0.1) return 10
    if (maxDiff > 0.01) return 13
    if (maxDiff > 0.001) return 16
    return 18
  }

  useEffect(() => {
    // Import leaflet CSS
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
    link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='
    link.crossOrigin = ''
    document.head.appendChild(link)

    return () => {
      if (document.head.contains(link)) {
        document.head.removeChild(link)
      }
    }
  }, [])

  const fieldBounds = getFieldBounds()
  const center = getCenter()
  const zoom = getZoom()

  if (!isClient || !mapComponents) {
    return (
      <div className={`bg-muted rounded-lg flex items-center justify-center h-96 ${className}`}>
        <div className="text-center">
          <p className="text-muted-foreground">Loading map...</p>
        </div>
      </div>
    )
  }

  const { MapContainer, TileLayer, Polygon, Popup } = mapComponents

  return (
    <div className={`relative h-96 rounded-lg overflow-hidden ${className}`}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {fieldBounds.length > 0 && (
          <Polygon
            positions={fieldBounds}
            pathOptions={{
              color: '#22c55e',
              fillColor: '#22c55e',
              fillOpacity: 0.3,
              weight: 3,
            }}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-semibold">{field.name}</h3>
                <p className="text-sm text-gray-600">Area: {field.areaHa} hectares</p>
                {field.soilType && (
                  <p className="text-sm text-gray-600">Soil: {field.soilType}</p>
                )}
              </div>
            </Popup>
          </Polygon>
        )}
      </MapContainer>
    </div>
  )
}
