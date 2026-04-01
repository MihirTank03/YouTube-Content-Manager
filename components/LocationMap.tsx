'use client'

import { useEffect, useState, useRef } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet'
import L from 'leaflet'

// Fix for default marker icons in Next.js
if (typeof window !== 'undefined') {
  delete (L.Icon.Default.prototype as any)._getIconUrl
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  })
}

interface LocationMapProps {
  latitude: number | null
  longitude: number | null
  onLocationChange: (lat: number, lng: number, address?: string) => void
}

interface GeocodeResult {
  display_name: string
  lat: string
  lon: string
}

function MapClickHandler({ onLocationChange }: { onLocationChange: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      const { lat, lng } = e.latlng
      onLocationChange(lat, lng)
    },
  })
  return null
}

function MapController({ lat, lng, zoom }: { lat: number; lng: number; zoom: number }) {
  const map = useMap()

  useEffect(() => {
    map.setView([lat, lng], zoom)
  }, [map, lat, lng, zoom])

  return null
}

function MapInstanceSetter({ onMapReady }: { onMapReady: (map: L.Map) => void }) {
  const map = useMap()

  useEffect(() => {
    onMapReady(map)
  }, [map, onMapReady])

  return null
}

export default function LocationMap({ latitude, longitude, onLocationChange }: LocationMapProps) {
  const [map, setMap] = useState<L.Map | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isSatellite, setIsSatellite] = useState(false)
  const [selectedAddress, setSelectedAddress] = useState<string>('')
  const [isSearching, setIsSearching] = useState(false)
  const searchTimeoutRef = useRef<NodeJS.Timeout>()
  const suggestionsRef = useRef<HTMLDivElement>(null)

  // Geocode address search using Nominatim (OpenStreetMap)
  const searchAddress = async (query: string) => {
    if (!query || query.length < 3) {
      setSuggestions([])
      return
    }

    setIsSearching(true)
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'YouTubeContentManager/1.0',
          },
        }
      )
      const data: GeocodeResult[] = await response.json()
      setSuggestions(data)
    } catch (error) {
      console.error('Geocoding error:', error)
      setSuggestions([])
    } finally {
      setIsSearching(false)
    }
  }

  // Handle search input with debounce
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    searchTimeoutRef.current = setTimeout(() => {
      if (searchQuery) {
        searchAddress(searchQuery)
      } else {
        setSuggestions([])
      }
    }, 500)

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [searchQuery])

  // Handle suggestion selection
  const handleSuggestionClick = (suggestion: GeocodeResult) => {
    const lat = parseFloat(suggestion.lat)
    const lng = parseFloat(suggestion.lon)
    
    setSelectedAddress(suggestion.display_name)
    setSearchQuery(suggestion.display_name)
    setShowSuggestions(false)
    onLocationChange(lat, lng, suggestion.display_name)
    
    // Update map view
    if (map) {
      map.setView([lat, lng], 15)
    }
  }

  // Handle reverse geocoding when location is clicked on map
  const handleMapLocationChange = async (lat: number, lng: number) => {
    // Reverse geocode to get address
    let address = ''
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'YouTubeContentManager/1.0',
          },
        }
      )
      const data: any = await response.json()
      if (data.display_name) {
        address = data.display_name
        setSelectedAddress(address)
        setSearchQuery(address)
      }
    } catch (error) {
      console.error('Reverse geocoding error:', error)
    }
    onLocationChange(lat, lng, address)
  }

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const lastGeocodedLocation = useRef<{ lat: number; lng: number } | null>(null)

  useEffect(() => {
    if (map && latitude && longitude) {
      map.setView([latitude, longitude], 15)
      // Reverse geocode if this is a new location and we don't have an address yet
      const locationKey = `${latitude.toFixed(4)}-${longitude.toFixed(4)}`
      const lastKey = lastGeocodedLocation.current 
        ? `${lastGeocodedLocation.current.lat.toFixed(4)}-${lastGeocodedLocation.current.lng.toFixed(4)}`
        : null
      
      if (locationKey !== lastKey && !searchQuery) {
        lastGeocodedLocation.current = { lat: latitude, lng: longitude }
        fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
          {
            headers: {
              'User-Agent': 'YouTubeContentManager/1.0',
            },
          }
        )
          .then((res) => res.json())
          .then((data: any) => {
            if (data.display_name) {
              setSelectedAddress(data.display_name)
              setSearchQuery(data.display_name)
            }
          })
          .catch(console.error)
      }
    }
  }, [map, latitude, longitude, searchQuery])

  const defaultCenter: [number, number] = [20, 0]
  const initialPosition: [number, number] = latitude && longitude ? [latitude, longitude] : defaultCenter

  return (
    <div className="w-full relative">
      {/* Address Search Input */}
      <div className="relative mb-3" ref={suggestionsRef}>
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setShowSuggestions(true)
            }}
            onFocus={() => setShowSuggestions(true)}
            placeholder="Search for an address or place..."
            className="w-full px-4 py-3.5 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white placeholder-gray-500 pr-12"
          />
          {isSearching && (
            <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
              <svg className="animate-spin h-5 w-5 text-purple-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </div>
          )}
          {!isSearching && searchQuery && (
            <button
              onClick={() => {
                setSearchQuery('')
                setSelectedAddress('')
                setSuggestions([])
              }}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
          <div className="absolute left-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        {/* Suggestions Dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute z-50 w-full mt-2 glass-effect rounded-xl shadow-2xl border border-white/10 overflow-hidden max-h-60 overflow-y-auto">
            {suggestions.map((suggestion, index) => (
              <button
                key={index}
                onClick={() => handleSuggestionClick(suggestion)}
                className="w-full px-4 py-3 text-left hover:bg-white/10 transition-colors border-b border-white/5 last:border-0"
              >
                <div className="flex items-start space-x-3">
                  <svg className="h-5 w-5 text-purple-400 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{suggestion.display_name}</p>
                    <p className="text-gray-400 text-xs mt-0.5">
                      {parseFloat(suggestion.lat).toFixed(4)}, {parseFloat(suggestion.lon).toFixed(4)}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Map with Satellite Toggle */}
      <div className="relative">
        <MapContainer
          center={initialPosition}
          zoom={latitude && longitude ? 15 : 2}
          style={{ height: '450px', width: '100%', borderRadius: '12px' }}
        >
          <MapInstanceSetter onMapReady={setMap} />
          {/* Toggle between Map and Satellite */}
          {isSatellite ? (
            <TileLayer
              attribution='&copy; <a href="https://www.esri.com/">Esri</a> &copy; <a href="https://www.mapbox.com/">Mapbox</a>'
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
          ) : (
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          )}
          
          <MapClickHandler onLocationChange={handleMapLocationChange} />
          
          {latitude && longitude && (
            <>
              <MapController lat={latitude} lng={longitude} zoom={15} />
              <Marker position={[latitude, longitude]} />
            </>
          )}
        </MapContainer>

        {/* Map/Satellite Toggle Button */}
        <div className="absolute top-4 right-4 z-[400] flex space-x-2">
          <button
            onClick={() => setIsSatellite(!isSatellite)}
            className="glass-effect px-4 py-2 rounded-lg border border-white/20 text-white text-sm font-semibold hover:bg-white/10 transition-all flex items-center space-x-2 shadow-lg"
          >
            {isSatellite ? (
              <>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                <span>Map View</span>
              </>
            ) : (
              <>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                </svg>
                <span>Satellite</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Info Text */}
      <div className="flex items-center justify-between mt-3 text-xs text-gray-400">
        <p className="flex items-center space-x-1">
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Search for address or click on map to set location</span>
        </p>
        {selectedAddress && (
          <p className="text-purple-400 font-medium truncate ml-4 max-w-xs">
            {selectedAddress}
          </p>
        )}
      </div>
    </div>
  )
}
