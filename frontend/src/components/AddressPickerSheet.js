import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { X, Search, Crosshair, Home, MapPin, Plus, CheckCircle2, AlertTriangle } from 'lucide-react'
import { getAllAddress } from '../actions/userActions'
import { SINGAMPUNARI_CENTER, getDeliveryRadiusKm, calculateDistanceKm, checkSingampunariServiceability } from '../utils/singampunariRadius'
import InteractiveMapPicker from './InteractiveMapPicker'

const BASE_HUBS = [
  { name: 'Singampunari Bus Stand', sub: 'Main Road, Singampunari, Tamil Nadu 630502', pin: '630502', lat: 10.2016, lng: 78.4319 },
  { name: 'Singampunari Town', sub: 'Singampunari, Sivaganga District, Tamil Nadu 630502', pin: '630502', lat: 10.2022, lng: 78.4328 },
  { name: 'Amman Kovil Theru, Singampunari', sub: 'Singampunari, Tamil Nadu 630502', pin: '630502', lat: 10.2008, lng: 78.4305 },
  { name: 'NGO Colony', sub: 'Dindigul - Natham - Singampunari Rd, Singampunari 630502', pin: '630502', lat: 10.2045, lng: 78.4285 },
  { name: 'Kannamangalapatti', sub: 'Singampunari Taluk, Tamil Nadu 630502', pin: '630502', lat: 10.2195, lng: 78.4182 },
  { name: 'S.V. Mangalam', sub: 'Singampunari Taluk, Tamil Nadu 630502', pin: '630502', lat: 10.1865, lng: 78.4465 },
  { name: 'A. Kalappur', sub: 'Singampunari Taluk, Tamil Nadu 630501', pin: '630501', lat: 10.1765, lng: 78.4510 },
  { name: 'S.S. Kottai', sub: 'Singampunari Taluk, Tamil Nadu 630502', pin: '630502', lat: 10.2320, lng: 78.4490 },
  { name: 'Mallakottai', sub: 'Singampunari Taluk, Tamil Nadu 630502', pin: '630502', lat: 10.1810, lng: 78.4040 },
  { name: 'Piranmalai', sub: 'Singampunari Taluk, Tamil Nadu 630501', pin: '630501', lat: 10.2440, lng: 78.4380 },
  { name: 'Eriyur', sub: 'Singampunari Taluk, Sivaganga, Tamil Nadu 630502', pin: '630502', lat: 10.2580, lng: 78.4120 },
  { name: 'Kottampatti', sub: 'Melur Taluk, Madurai District, Tamil Nadu 625103', pin: '625103', lat: 10.1815, lng: 78.3485 },
  { name: 'Keelavalavu', sub: 'Melur Taluk, Madurai District, Tamil Nadu 625102', pin: '625102', lat: 10.1235, lng: 78.4190 },
  { name: 'Tirupattur', sub: 'Sivaganga District, Tamil Nadu 630211', pin: '630211', lat: 10.1050, lng: 78.5980 },
  { name: 'Ponnamaravathi', sub: 'Pudukkottai District, Tamil Nadu 622407', pin: '622407', lat: 10.2775, lng: 78.5415 },
  { name: 'Natham', sub: 'Dindigul District, Tamil Nadu 624401', pin: '624401', lat: 10.2265, lng: 78.2315 },
  { name: 'Melur', sub: 'Madurai District, Tamil Nadu 625106', pin: '625106', lat: 10.0315, lng: 78.3385 },
  { name: 'Karaiyur', sub: 'Pudukkottai District, Tamil Nadu 622408', pin: '622408', lat: 10.3120, lng: 78.4980 },
  { name: 'Pattamangalam', sub: 'Tirupattur Taluk, Sivaganga, Tamil Nadu 630211', pin: '630211', lat: 10.0980, lng: 78.5720 },
]

function AddressPickerSheet({ open, onClose, selectedLocation, onSelectLocation }) {
  const dispatch = useDispatch()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const { addresses } = useSelector(state => state.getAllAddressesOfUserReducer || {})

  const [radiusKm, setRadiusKm] = useState(getDeliveryRadiusKm())
  const [zoneMapPlaces, setZoneMapPlaces] = useState(BASE_HUBS)
  const [searchQuery, setSearchQuery] = useState('')
  const [liveResults, setLiveResults] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [statusError, setStatusError] = useState('')
  const [mapMode, setMapMode] = useState(false)
  const [mapStartCoords, setMapStartCoords] = useState({ lat: SINGAMPUNARI_CENTER.lat, lng: SINGAMPUNARI_CENTER.lng })

  useEffect(() => {
    const syncRadius = () => setRadiusKm(getDeliveryRadiusKm())
    syncRadius()
    window.addEventListener('sv-radius-updated', syncRadius)
    return () => window.removeEventListener('sv-radius-updated', syncRadius)
  }, [open])

  useEffect(() => {
    if (open && userInfo?.token) {
      dispatch(getAllAddress())
    }
  }, [open, dispatch, userInfo])

  // Fetch ALL villages/towns/places on the map within the exact configured radiusKm (e.g., 20 km)
  useEffect(() => {
    if (!open) return
    const cacheKey = `sv_zone_places_${radiusKm}km`
    try {
      const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null')
      if (Array.isArray(cached) && cached.length > 0) {
        setZoneMapPlaces(cached)
        return
      }
    } catch {}

    const radiusMeters = Math.round(radiusKm * 1000)
    const overpassQuery = `[out:json][timeout:12];node["place"~"^(city|town|village|hamlet|suburb|locality)$"]["name"](around:${radiusMeters},${SINGAMPUNARI_CENTER.lat},${SINGAMPUNARI_CENTER.lng});out body;`

    fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: 'data=' + encodeURIComponent(overpassQuery),
    })
      .then(r => r.json())
      .then(data => {
        if (!data || !Array.isArray(data.elements)) return
        const fetched = data.elements
          .map(el => {
            const name = el.tags?.['name:en'] || el.tags?.name
            if (!name) return null
            const dist = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, el.lat, el.lon)
            if (dist > radiusKm) return null
            const district = el.tags?.['addr:district'] || 'Singampunari Region'
            const pin = el.tags?.['addr:postcode'] || '630502'
            return {
              name,
              sub: `${name}, ${district}, Tamil Nadu ${pin} (${dist.toFixed(1)} km)`,
              pin,
              lat: el.lat,
              lng: el.lon,
              dist,
            }
          })
          .filter(Boolean)

        const combined = [...BASE_HUBS]
        fetched.forEach(fp => {
          if (!combined.some(c => c.name.toLowerCase() === fp.name.toLowerCase())) {
            combined.push(fp)
          }
        })
        setZoneMapPlaces(combined)
        try { sessionStorage.setItem(cacheKey, JSON.stringify(combined)) } catch {}
      })
      .catch(() => {})
  }, [open, radiusKm])

  useEffect(() => {
    const q = searchQuery.trim()
    if (!q) {
      setLiveResults([])
      return
    }

    const localMatches = zoneMapPlaces
      .filter(p => {
        const dist = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, p.lat, p.lng)
        return dist <= radiusKm && `${p.name} ${p.sub} ${p.pin || ''}`.toLowerCase().includes(q.toLowerCase())
      })
      .sort((a, b) => {
        const dA = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, a.lat, a.lng)
        const dB = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, b.lat, b.lng)
        return dA - dB
      })

    setLiveResults(localMatches.slice(0, 15))

    const degDelta = (radiusKm + 2) / 111.0
    const minLon = (SINGAMPUNARI_CENTER.lng - degDelta).toFixed(4)
    const maxLon = (SINGAMPUNARI_CENTER.lng + degDelta).toFixed(4)
    const minLat = (SINGAMPUNARI_CENTER.lat - degDelta).toFixed(4)
    const maxLat = (SINGAMPUNARI_CENTER.lat + degDelta).toFixed(4)

    const timer = setTimeout(async () => {
      if (q.length < 2) return
      setSearchLoading(true)
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&viewbox=${minLon},${maxLat},${maxLon},${minLat}&bounded=1&limit=20&accept-language=en`
        const res = await fetch(url)
        const rows = await res.json()
        if (Array.isArray(rows) && rows.length > 0) {
          const remoteMapped = rows
            .map(r => {
              const lat = parseFloat(r.lat)
              const lng = parseFloat(r.lon)
              const dist = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, lat, lng)
              const shortName = (r.display_name || '').split(',')[0]
              return {
                name: shortName,
                sub: r.display_name,
                lat,
                lng,
                dist,
              }
            })
            .filter(item => item.dist <= radiusKm)
            .sort((a, b) => a.dist - b.dist)

          const merged = [...localMatches]
          remoteMapped.forEach(rm => {
            if (!merged.some(m => m.name.toLowerCase() === rm.name.toLowerCase())) {
              merged.push(rm)
            }
          })
          setLiveResults(merged.slice(0, 15))
        }
      } catch {}
      setSearchLoading(false)
    }, 280)

    return () => clearTimeout(timer)
  }, [searchQuery, radiusKm, zoneMapPlaces])

  if (!open) return null

  const savedList = Array.isArray(addresses) ? addresses : []

  const handleOpenInteractiveMap = () => {
    setStatusError('')
    setGpsLoading(true)
    if (!navigator.geolocation) {
      setGpsLoading(false)
      setMapMode(true)
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMapStartCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setGpsLoading(false)
        setMapMode(true)
      },
      () => {
        setGpsLoading(false)
        setMapMode(true)
      },
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 30000 }
    )
  }

  const handleQuickSelectHub = (hub) => {
    localStorage.setItem('sv_last_exact_gps', JSON.stringify({
      lat: hub.lat,
      lng: hub.lng,
      label: hub.name,
    }))

    onSelectLocation({
      id: `hub-${hub.name}`,
      tag: 'HOME',
      title: hub.name,
      subtitle: hub.sub,
      lat: hub.lat,
      lng: hub.lng,
      deliverable: true,
      warning: '',
    })
    setStatusError('')
    setSearchQuery('')
    onClose()
  }

  const handlePickSaved = (addr) => {
    const fullStr = [addr.house_no, addr.landmark, addr.city, addr.state].filter(Boolean).join(', ')
    const check = checkSingampunariServiceability({
      addressText: `${fullStr} ${addr.name}`,
      pinCode: String(addr.pin_code || ''),
    })

    const nextLoc = {
      id: addr.id,
      tag: 'HOME',
      title: `${addr.house_no}, ${addr.city}`,
      subtitle: `${fullStr} - ${addr.pin_code}`,
      deliverable: check.deliverable,
      warning: check.deliverable ? '' : 'Sorry, we do not deliver to this location yet.',
    }

    onSelectLocation(nextLoc)
    if (!check.deliverable) {
      setStatusError('Sorry, we do not deliver to this location yet.')
    } else {
      setStatusError('')
      onClose()
    }
  }

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 23, 42, 0.62)',
      backdropFilter: 'blur(3px)',
      zIndex: 1050,
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'center',
    }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 540,
          maxHeight: '90vh',
          background: '#ffffff',
          borderTopLeftRadius: 22,
          borderTopRightRadius: 22,
          padding: '16px 16px 24px',
          overflowY: 'auto',
          boxShadow: '0 -12px 36px rgba(0, 0, 0, 0.25)',
        }}
      >
        <div style={{ width: 38, height: 4, borderRadius: 999, background: '#cbd5e1', margin: '0 auto 12px' }} />

        <div className="d-flex align-items-center justify-content-between mb-3">
          <div>
            <h5 className="fw-bold mb-0 text-dark">Select delivery location</h5>
            <small className="text-muted">Singampunari & surrounding areas ({radiusKm} km)</small>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ border: 'none', background: '#f1f5f9', width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        {mapMode ? (
          <InteractiveMapPicker
            initialLat={mapStartCoords.lat}
            initialLng={mapStartCoords.lng}
            onBack={() => setMapMode(false)}
            onConfirmPin={(pinData) => {
              sessionStorage.setItem('sv_gps_address_draft', JSON.stringify(pinData))
              localStorage.setItem('sv_last_exact_gps', JSON.stringify({ lat: pinData.lat, lng: pinData.lng, label: pinData.landmark }))
              const fullText = [pinData.house_no, pinData.landmark, pinData.city, pinData.state].filter(Boolean).join(', ')
              onSelectLocation({
                id: 'pinned-' + Date.now(),
                tag: (pinData.tag || 'HOME').toUpperCase(),
                title: pinData.house_no + ', ' + pinData.landmark,
                subtitle: fullText + ' - ' + pinData.pin_code,
                lat: pinData.lat,
                lng: pinData.lng,
                deliverable: true,
                warning: '',
              })
              setMapMode(false)
              onClose()
            }}
          />
        ) : (
          <>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              border: '1.5px solid #cbd5e1',
              borderRadius: 12,
              padding: '9px 12px',
              background: '#ffffff',
              marginBottom: 12,
            }}>
              <Search size={16} color="#64748b" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search village, street, or pin within ${radiusKm} km`}
                style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', fontSize: 13.5 }}
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery('')} style={{ border: 'none', background: 'transparent', color: '#64748b', padding: 0, cursor: 'pointer' }}>
                  <X size={16} />
                </button>
              )}
            </div>

            {searchQuery.trim().length > 0 && (
              <div className="mb-3">
                {searchLoading && <div className="small text-muted mb-2">Searching map places within {radiusKm} km...</div>}
                {liveResults.length === 0 && !searchLoading ? (
                  <div className="p-3 rounded-3 bg-light border small text-muted text-center">
                    No places found within {radiusKm} km for "{searchQuery}".
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-1">
                    {liveResults.map((place, idx) => (
                      <button
                        key={`${place.name}-${idx}`}
                        type="button"
                        onClick={() => handleQuickSelectHub(place)}
                        style={{
                          width: '100%',
                          border: 'none',
                          borderBottom: '1px solid #f1f5f9',
                          background: '#ffffff',
                          padding: '10px 6px',
                          textAlign: 'left',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10,
                          cursor: 'pointer',
                        }}
                      >
                        <MapPin size={18} color="#2874f0" style={{ marginTop: 2, flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <strong style={{ fontSize: 14, color: '#0f172a', display: 'block' }}>{place.name}</strong>
                          <div style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {place.sub}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!searchQuery.trim() && (
              <button
                type="button"
                onClick={handleOpenInteractiveMap}
                disabled={gpsLoading}
                style={{
                  width: '100%',
                  border: '1.5px solid #93c5fd',
                  background: '#eff6ff',
                  borderRadius: 12,
                  padding: '11px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  textAlign: 'left',
                  cursor: 'pointer',
                  marginBottom: 12,
                }}
              >
                <Crosshair size={21} color="#2874f0" style={{ flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#2874f0' }}>
                    {gpsLoading ? 'Opening Live Map...' : 'Use my current location (Pin on Map)'}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#334155' }}>
                    Drag pin to your exact doorstep on map
                  </div>
                </div>
              </button>
            )}

            {statusError && (
              <div className="alert alert-danger py-2 px-3 rounded-3 small fw-bold d-flex align-items-start gap-2 mb-3">
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{statusError}</span>
              </div>
            )}

            {!searchQuery.trim() && (
              <>
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <strong style={{ fontSize: 13.5, color: '#0f172a' }}>Saved addresses</strong>
                  <Link
                    to="/all-addresses/"
                    onClick={onClose}
                    style={{ fontSize: 13, fontWeight: 800, color: '#2874f0', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                  >
                    <Plus size={15} /> Add New
                  </Link>
                </div>

                {savedList.length === 0 ? (
                  <div className="p-3 rounded-3 border bg-light text-center small text-muted">
                    Tap <strong>Use my current location (Pin on Map)</strong>, pick an area above, or tap <strong>+ Add New</strong>.
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {savedList.map(addr => {
                      const isSelected = String(selectedLocation?.id) === String(addr.id)
                      const fullStr = [addr.house_no, addr.landmark, addr.city, addr.state].filter(Boolean).join(', ')
                      const check = checkSingampunariServiceability({
                        addressText: `${fullStr} ${addr.name}`,
                        pinCode: String(addr.pin_code || ''),
                      })

                      return (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => handlePickSaved(addr)}
                          style={{
                            width: '100%',
                            border: isSelected ? '1.5px solid #2874f0' : '1px solid #e2e8f0',
                            background: isSelected ? '#f8faff' : '#ffffff',
                            borderRadius: 12,
                            padding: '11px 12px',
                            textAlign: 'left',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 10,
                          }}
                        >
                          <Home size={17} color={isSelected ? '#2874f0' : '#64748b'} style={{ marginTop: 2, flexShrink: 0 }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                              <strong style={{ fontSize: 13.5, color: '#0f172a' }}>{addr.name}</strong>
                              {isSelected && (
                                <span style={{ fontSize: 10, fontWeight: 800, background: '#dbeafe', color: '#1d4ed8', padding: '1px 7px', borderRadius: 4 }}>
                                  Selected
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {fullStr} - {addr.pin_code}
                            </div>
                          </div>
                          {isSelected && check.deliverable && <CheckCircle2 size={17} color="#2874f0" style={{ flexShrink: 0 }} />}
                        </button>
                      )
                    })}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default AddressPickerSheet
