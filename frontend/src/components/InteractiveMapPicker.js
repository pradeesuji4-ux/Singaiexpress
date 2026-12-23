import React, { useState } from 'react'
import { Crosshair, CheckCircle2, AlertTriangle, ArrowLeft, MapPin, Navigation } from 'lucide-react'
import { SINGAMPUNARI_CENTER, calculateDistanceKm, checkSingampunariServiceability } from '../utils/singampunariRadius'

const LOCAL_LANDMARKS = [
  { name: 'Singampunari Bus Stand', city: 'Singampunari', pin: '630502', lat: 10.2016, lng: 78.4319 },
  { name: 'Kannamangalapatti', city: 'Singampunari', pin: '630502', lat: 10.2195, lng: 78.4182 },
  { name: 'A. Kalappur', city: 'Singampunari', pin: '630501', lat: 10.1765, lng: 78.4510 },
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
  return minD <= 3.5 ? best : null
}

function InteractiveMapPicker({ initialLat, initialLng, onBack, onConfirmPin }) {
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
  const [gpsStatus, setGpsStatus] = useState('')

  const serviceCheck = checkSingampunariServiceability({ lat: coords.lat, lng: coords.lng })

  const lookupCoordinates = async (lat, lng) => {
    const hint = resolveVillageHint(lat, lng)
    let title = hint ? hint.name : 'Singampunari'
    let pin = hint?.pin || '630502'
    let cityVal = hint?.city || 'Singampunari'
    let stateVal = 'Tamil Nadu'

    try {
      const geoUrl = `https://openstreetmap.org{lat}&lon=${lng}&zoom=18&addressdetails=1`
      const res = await fetch(geoUrl)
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

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS not supported on this browser. Pick your village below.')
      return
    }
    setLocating(true)
    setGpsStatus('Detecting your exact GPS position...')

    const onSuccess = (pos) => {
      const { latitude, longitude } = pos.coords
      setCoords({ lat: latitude, lng: longitude })
      lookupCoordinates(latitude, longitude)
      setLocating(false)
      setGpsStatus('Exact GPS location pinned!')
    }

    navigator.geolocation.getCurrentPosition(
      onSuccess,
      () => {
        navigator.geolocation.getCurrentPosition(
          onSuccess,
          (err) => {
            setLocating(false)
            setGpsStatus(
              err.code === 1
                ? 'Browser blocked GPS permission. Allow Location in Chrome settings or pick your area chip below.'
                : 'Weak indoor GPS signal. Pick your area chip below to set exact map pin.'
            )
          },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 30000 }
        )
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
    )
  }

  const handleSelectAreaOnMap = (hub) => {
    setCoords({ lat: hub.lat, lng: hub.lng })
    setPlaceTitle(hub.name)
    setPlaceSub(`${hub.name}, ${hub.city}, Tamil Nadu - ${hub.pin}`)
    setPinCode(hub.pin)
    setCity(hub.city)
    setStateName('Tamil Nadu')
    setGpsStatus('')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="d-flex align-items-center justify-content-between">
        <button
          type="button"
          onClick={onBack}
          className="btn btn-sm btn-light border fw-bold d-inline-flex align-items-center gap-1"
        >
          <ArrowLeft size={15} /> Back
        </button>
        <span className="small fw-bold text-primary">Live Map Pin Preview</span>
      </div>

      {/* WORKING GOOGLE MAPS EMBED VIEWPORT (NEVER BLANK GRAY!) */}
      <div style={{ position: 'relative', width: '100%', height: 240, borderRadius: 16, overflow: 'hidden', border: '2px solid #2874f0', background: '#e2e8f0' }}>
        <iframe
          key={`${coords.lat.toFixed(5)},${coords.lng.toFixed(5)}`}
          title="Delivery Location Map"
          width="100%"
          height="100%"
          style={{ border: 0, display: 'block' }}
          loading="eager"
          src={`https://google.com{coords.lat},${coords.lng}&z=16&output=embed`}
        />

        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locating}
          style={{
            position: 'absolute',
            bottom: 12,
            right: 12,
            zIndex: 10,
            background: '#ffffff',
            color: '#2874f0',
            border: '1.5px solid #2874f0',
            borderRadius: 999,
            padding: '7px 14px',
            fontSize: 12,
            fontWeight: 800,
            boxShadow: '0 4px 14px rgba(15,23,42,0.28)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            cursor: 'pointer',
          }}
        >
          <Crosshair size={14} />
          <span>{locating ? 'Locating...' : 'Detect My GPS'}</span>
        </button>
      </div>

      {gpsStatus && (
        <div className="small fw-semibold text-primary d-flex align-items-center gap-1 px-1">
          <Navigation size={13} />
          <span>{gpsStatus}</span>
        </div>
      )}

      {/* Quick Village Pin Adjustment Chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {LOCAL_LANDMARKS.map(hub => (
          <button
            key={hub.name}
            type="button"
            onClick={() => handleSelectAreaOnMap(hub)}
            style={{
              border: placeTitle === hub.name ? '1.5px solid #2874f0' : '1px solid #cbd5e1',
              background: placeTitle === hub.name ? '#eff6ff' : '#ffffff',
              color: placeTitle === hub.name ? '#1d4ed8' : '#334155',
              fontSize: 11,
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: 999,
              cursor: 'pointer',
            }}
          >
            📍 {hub.name}
          </button>
        ))}
      </div>

      {/* Selected Pin Summary + Confirm Button */}
      <div style={{
        background: serviceCheck.deliverable ? '#eff6ff' : '#fef2f2',
        border: serviceCheck.deliverable ? '1.5px solid #93c5fd' : '1.5px solid #f87171',
        borderRadius: 14,
        padding: '12px',
      }}>
        <div className="d-flex align-items-start gap-2 mb-2">
          <MapPin size={19} color={serviceCheck.deliverable ? '#e11d48' : '#dc2626'} style={{ marginTop: 2, flexShrink: 0 }} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <strong className="d-block text-dark" style={{ fontSize: 14.5 }}>{placeTitle}</strong>
            <small className="text-muted d-block">{placeSub}</small>
          </div>
        </div>

        {!serviceCheck.deliverable && (
          <div className="small fw-bold text-danger d-flex align-items-center gap-1 mb-2">
            <AlertTriangle size={14} />
            <span>Sorry, we do not deliver to this location yet.</span>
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
            background: serviceCheck.deliverable ? 'linear-gradient(135deg, #2874f0, #1d4ed8)' : '#94a3b8',
            borderRadius: 11,
            padding: '11px',
            fontSize: 14,
            boxShadow: serviceCheck.deliverable ? '0 6px 16px rgba(40, 116, 240, 0.35)' : 'none',
          }}
        >
          <CheckCircle2 size={17} />
          <span>{serviceCheck.deliverable ? 'Confirm Pin & Auto-Fill Address →' : 'Outside Delivery Area'}</span>
        </button>
      </div>
    </div>
  )
}

export default InteractiveMapPicker
