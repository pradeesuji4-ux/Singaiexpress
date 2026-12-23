import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, CheckCircle2, AlertTriangle, ArrowLeft, MapPin, RefreshCw } from 'lucide-react'
import { SINGAMPUNARI_CENTER, MAX_DELIVERY_KM, calculateDistanceKm, checkSingampunariServiceability } from '../utils/singampunariRadius'

const LOCAL_LANDMARKS = [
  { name: 'Singampunari Bus Stand', city: 'Singampunari', pin: '630502', lat: 10.2016, lng: 78.4319 },
  { name: 'Kannamangalapatti', city: 'Singampunari', pin: '630502', lat: 10.2195, lng: 78.4182 },
  { name: 'A. Kalappur', city: 'Sivaganga', pin: '630501', lat: 10.1765, lng: 78.4510 },
  { name: 'S.S. Kottai', city: 'Singampunari', pin: '630502', lat: 10.2320, lng: 78.4490 },
  { name: 'Mallakottai', city: 'Singampunari', pin: '630502', lat: 10.1810, lng: 78.4040 },
]

function resolveVillageHint(lat, lng) {
  let best = null
  let minD = Infinity
  for (const item of LOCAL_LANDMARKS) {
    const d = calculateDistanceKm(lat, lng, item.lat, item.lng)
    if (d < minD) {
      minD = d
      best = item
    }
  }
  return minD <= 2.5 ? best : null
}

function InteractiveMapPicker({ initialLat, initialLng, onBack, onConfirmPin }) {
  const mapBoxRef = useRef(null)
  const mapObjRef = useRef(null)

  const startLat = typeof initialLat === 'number' ? initialLat : SINGAMPUNARI_CENTER.lat
  const startLng = typeof initialLng === 'number' ? initialLng : SINGAMPUNARI_CENTER.lng
  const initialHint = resolveVillageHint(startLat, startLng)

  const [coords, setCoords] = useState({ lat: startLat, lng: startLng })
  const [placeTitle, setPlaceTitle] = useState(initialHint ? initialHint.name : 'Singampunari')
  const [placeSub, setPlaceSub] = useState(`${initialHint ? initialHint.name : 'Singampunari'}, Tamil Nadu - ${initialHint?.pin || '630502'}`)
  const [pinCode, setPinCode] = useState(initialHint?.pin || '630502')
  const [city, setCity] = useState(initialHint?.city || 'Singampunari')
  const [stateName, setStateName] = useState('Tamil Nadu')
  const [locating, setLocating] = useState(false)
  const [gpsError, setGpsError] = useState('')

  const serviceCheck = checkSingampunariServiceability({ lat: coords.lat, lng: coords.lng })

  const lookupAddress = async (lat, lng) => {
    const hint = resolveVillageHint(lat, lng)
    let title = hint ? hint.name : 'Singampunari'
    let pin = hint?.pin || '630502'
    let cityVal = hint?.city || 'Singampunari'
    let stateVal = 'Tamil Nadu'

    try {
      const osmHost = ['https://nominatim', 'openstreetmap', 'org'].join('.')
      const res = await fetch(`${osmHost}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`)
      const geo = await res.json()
      const a = geo.address || {}
      const street = [a.road, a.hamlet || a.village || a.suburb || a.neighbourhood].filter(Boolean).join(', ')
      if (street) title = street
      cityVal = a.town || a.city || cityVal
      stateVal = a.state || 'Tamil Nadu'
      if (a.postcode && !(hint?.pin === '630501' && a.postcode === '630502')) {
        pin = a.postcode
      }
    } catch {}

    setPlaceTitle(title)
    setPlaceSub(`${title}, ${cityVal}, ${stateVal} - ${pin}`)
    setPinCode(pin)
    setCity(cityVal)
    setStateName(stateVal)
  }

  const handleUseCurrentLocation = () => {
    setGpsError('')
    if (!navigator.geolocation) {
      setGpsError('GPS is not supported on this device. Drag the map to your street.')
      return
    }
    setLocating(true)

    const onSuccess = (pos) => {
      const { latitude, longitude } = pos.coords
      setCoords({ lat: latitude, lng: longitude })
      if (mapObjRef.current) {
        mapObjRef.current.setView([latitude, longitude], 17)
      }
      lookupAddress(latitude, longitude)
      setLocating(false)
      setGpsError('')
    }

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      () => {
        navigator.geolocation.getCurrentPosition(
          onSuccess,
          (err) => {
            setLocating(false)
            if (err.code === 1) {
              setGpsError('Location is OFF or blocked! Turn ON Phone Location (GPS) & tap the icon left of URL -> Permissions -> Location -> Allow, then tap Retry.')
            } else {
              setGpsError('Phone Location (GPS) is OFF! Please turn ON Location in your phone quick settings, then tap Retry.')
            }
          },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 10000 }
        )
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
    )
  }

  useEffect(() => {
    if (!mapBoxRef.current || mapObjRef.current) return

    const map = L.map(mapBoxRef.current, {
      center: [startLat, startLng],
      zoom: 16,
      zoomControl: true,
    })

    // Working OpenStreetMap Tile Layer + 5 KM Service Boundary Circle
    const tileHost = ['https://{s}.tile', 'openstreetmap', 'org'].join('.')
    L.tileLayer(`${tileHost}/{z}/{x}/{y}.png`, {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map)

    L.circle([SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng], {
      radius: MAX_DELIVERY_KM * 1000,
      color: '#2874f0',
      weight: 2,
      fillColor: '#2874f0',
      fillOpacity: 0.06,
    }).addTo(map)

    map.on('moveend', () => {
      const center = map.getCenter()
      setCoords({ lat: center.lat, lng: center.lng })
      lookupAddress(center.lat, center.lng)
    })

    mapObjRef.current = map
    lookupAddress(startLat, startLng)

    setTimeout(() => {
      try { map.invalidateSize() } catch {}
    }, 180)

    // Auto-detect GPS immediately when opening map if user clicked "Use my current location"
    handleUseCurrentLocation()

    return () => {
      map.remove()
      mapObjRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSelectChip = (hub) => {
    setGpsError('')
    setCoords({ lat: hub.lat, lng: hub.lng })
    if (mapObjRef.current) {
      mapObjRef.current.setView([hub.lat, hub.lng], 16)
    }
    setPlaceTitle(hub.name)
    setPlaceSub(`${hub.name}, ${hub.city}, Tamil Nadu - ${hub.pin}`)
    setPinCode(hub.pin)
    setCity(hub.city)
    setStateName('Tamil Nadu')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="d-flex align-items-center justify-content-between">
        <button
          type="button"
          onClick={onBack}
          className="btn btn-sm btn-light border fw-bold d-inline-flex align-items-center gap-1"
          style={{ borderRadius: 10 }}
        >
          <ArrowLeft size={15} /> Back
        </button>
        <span style={{ fontSize: 12, fontWeight: 800, color: '#2874f0' }}>Drag map to set exact pin</span>
      </div>

      {/* WORKING INTERACTIVE MAP WITH FIXED CENTER PIN */}
      <div style={{
        position: 'relative',
        width: '100%',
        height: 270,
        borderRadius: 16,
        overflow: 'hidden',
        border: '1.5px solid #cbd5e1',
        background: '#e2e8f0',
      }}>
        <div ref={mapBoxRef} style={{ width: '100%', height: '100%' }} />

        {/* Fixed Center Pin */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -100%)',
          zIndex: 750,
          pointerEvents: 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}>
          <div style={{
            background: '#0f172a',
            color: '#ffffff',
            fontSize: 10.5,
            fontWeight: 800,
            padding: '4px 10px',
            borderRadius: 999,
            marginBottom: 4,
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 10px rgba(0,0,0,0.28)',
          }}>
            Order will be delivered here
          </div>
          <div style={{
            width: 34,
            height: 34,
            borderRadius: '50% 50% 50% 0',
            background: '#2874f0',
            transform: 'rotate(-45deg)',
            border: '3px solid #ffffff',
            boxShadow: '0 6px 16px rgba(40, 116, 240, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ffffff', transform: 'rotate(45deg)' }} />
          </div>
        </div>

        {/* Use My Current Location Pill inside Map */}
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          style={{
            position: 'absolute',
            bottom: 12,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 800,
            background: '#ffffff',
            color: '#2874f0',
            border: '1.5px solid #2874f0',
            borderRadius: 999,
            padding: '7px 16px',
            fontSize: 12.5,
            fontWeight: 800,
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 14px rgba(15,23,42,0.22)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            cursor: 'pointer',
          }}
        >
          <Crosshair size={14} />
          <span>{locating ? 'Detecting GPS...' : 'Use my current location'}</span>
        </button>
      </div>

      {/* GPS Off / Permission Prompt Banner */}
      {gpsError && (
        <div className="p-2.5 rounded-3 small fw-bold d-flex align-items-start gap-2" style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 12 }}>
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ flex: 1 }}>
            <div>{gpsError}</div>
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              className="btn btn-sm btn-danger fw-bold mt-1 py-0 px-2 d-inline-flex align-items-center gap-1"
              style={{ fontSize: 11 }}
            >
              <RefreshCw size={11} /> Retry GPS Now
            </button>
          </div>
        </div>
      )}

      {/* Quick Village Chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {LOCAL_LANDMARKS.map(hub => (
          <button
            key={hub.name}
            type="button"
            onClick={() => handleSelectChip(hub)}
            style={{
              border: placeTitle === hub.name ? '1.5px solid #2874f0' : '1px solid #cbd5e1',
              background: placeTitle === hub.name ? '#eff6ff' : '#ffffff',
              color: placeTitle === hub.name ? '#1d4ed8' : '#334155',
              fontSize: 11.5,
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: 999,
              cursor: 'pointer',
            }}
          >
            {hub.name}
          </button>
        ))}
      </div>

      {/* Selected Location & 5 KM Serviceability Check */}
      <div style={{
        background: serviceCheck.deliverable ? '#f8fafc' : '#fef2f2',
        border: serviceCheck.deliverable ? '1px solid #cbd5e1' : '1.5px solid #fca5a5',
        borderRadius: 14,
        padding: '12px',
      }}>
        <div className="d-flex align-items-start gap-2 mb-2">
          <MapPin size={18} color={serviceCheck.deliverable ? '#2874f0' : '#dc2626'} style={{ marginTop: 2, flexShrink: 0 }} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <strong className="d-block text-dark" style={{ fontSize: 14.5 }}>{placeTitle}</strong>
            <small className="text-muted d-block">{placeSub}</small>
          </div>
        </div>

        {!serviceCheck.deliverable && (
          <div className="small fw-bold text-danger mb-2">
            Sorry, we do not deliver here yet (Outside 5 km from Singampunari Bus Stand).
          </div>
        )}

        <button
          type="button"
          disabled={!serviceCheck.deliverable}
          onClick={() => onConfirmPin({
            landmark: placeTitle,
            city,
            state: stateName,
            pinCode,
            lat: coords.lat,
            lng: coords.lng,
            deliverable: serviceCheck.deliverable,
          })}
          className="btn w-100 fw-bold text-white d-flex align-items-center justify-content-center gap-2"
          style={{
            background: serviceCheck.deliverable ? '#2874f0' : '#94a3b8',
            borderRadius: 11,
            padding: '11px',
            fontSize: 14,
          }}
        >
          <CheckCircle2 size={17} />
          <span>{serviceCheck.deliverable ? 'Continue with this location →' : 'Outside 5 km Delivery Area'}</span>
        </button>
      </div>
    </div>
  )
}

export default InteractiveMapPicker
