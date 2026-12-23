import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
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
  const mapBoxRef = useRef(null)
  const mapObjRef = useRef(null)
  const pinObjRef = useRef(null)

  const startLat = typeof initialLat === 'number' ? initialLat : SINGAMPUNARI_CENTER.lat
  const startLng = typeof initialLng === 'number' ? initialLng : SINGAMPUNARI_CENTER.lng
  const initialHint = resolveVillageHint(startLat, startLng)

  const [coords, setCoords] = useState({ lat: startLat, lng: startLng })
  const [placeTitle, setPlaceTitle] = useState(initialHint ? initialHint.name : 'Singampunari')
  const [placeSub, setPlaceSub] = useState(`${initialHint ? initialHint.name : 'Singampunari'}, Sivaganga, Tamil Nadu - ${initialHint?.pin || '630502'}`)
  const [pinCode, setPinCode] = useState(initialHint?.pin || '630502')
  const [city, setCity] = useState(initialHint?.city || 'Singampunari')
  const [stateName, setStateName] = useState('Tamil Nadu')
  const [locating, setLocating] = useState(false)
  const [statusMsg, setStatusMsg] = useState('Tap on map or drag the purple pin to your exact doorstep')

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

  useEffect(() => {
    if (!mapBoxRef.current || mapObjRef.current) return

    const map = L.map(mapBoxRef.current, {
      center: [startLat, startLng],
      zoom: 16,
      zoomControl: true,
    })

    const tileHost = ['https://tile', 'openstreetmap', 'org'].join('.')
    L.tileLayer(`${tileHost}/{z}/{x}/{y}.png`, {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map)

    const customPin = L.divIcon({
      className: 'sv-purple-pin',
      html: `<div style="width:36px;height:36px;border-radius:50% 50% 50% 0;background:#6d28d9;transform:rotate(-45deg);border:3px solid #ffffff;box-shadow:0 8px 18px rgba(109,40,217,0.45);display:flex;align-items:center;justify-content:center;"><div style="width:11px;height:11px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div></div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 36],
    })

    const marker = L.marker([startLat, startLng], { draggable: true, icon: customPin }).addTo(map)

    const moveTo = (lat, lng) => {
      setCoords({ lat, lng })
      lookupAddress(lat, lng)
    }

    marker.on('dragend', () => {
      const p = marker.getLatLng()
      moveTo(p.lat, p.lng)
    })

    map.on('click', (e) => {
      marker.setLatLng(e.latlng)
      moveTo(e.latlng.lat, e.latlng.lng)
    })

    mapObjRef.current = map
    pinObjRef.current = marker
    lookupAddress(startLat, startLng)

    setTimeout(() => {
      try { map.invalidateSize() } catch {}
    }, 180)

    return () => {
      map.remove()
      mapObjRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const jumpToPoint = (lat, lng, zoom = 16) => {
    setCoords({ lat, lng })
    if (mapObjRef.current && pinObjRef.current) {
      mapObjRef.current.setView([lat, lng], zoom)
      pinObjRef.current.setLatLng([lat, lng])
    }
  }

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      setStatusMsg('GPS not available on browser. Tap your village chip below.')
      return
    }
    setLocating(true)
    setStatusMsg('Pinpointing your live GPS coordinates...')

    const onOk = (pos) => {
      const { latitude, longitude } = pos.coords
      jumpToPoint(latitude, longitude, 17)
      lookupAddress(latitude, longitude)
      setLocating(false)
      setStatusMsg('Live GPS location pinned! Drag pin if needed.')
    }

    navigator.geolocation.getCurrentPosition(
      onOk,
      () => {
        navigator.geolocation.getCurrentPosition(
          onOk,
          (err) => {
            setLocating(false)
            setStatusMsg(
              err.code === 1
                ? 'Browser blocked GPS permission. Allow Location in Chrome or tap your village below.'
                : 'Weak GPS indoors. Tap your village below to pin immediately!'
            )
          },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 30000 }
        )
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
    )
  }

  const handleHubChip = (hub) => {
    jumpToPoint(hub.lat, hub.lng, 16)
    setPlaceTitle(hub.name)
    setPlaceSub(`${hub.name}, ${hub.city}, Tamil Nadu - ${hub.pin}`)
    setPinCode(hub.pin)
    setCity(hub.city)
    setStateName('Tamil Nadu')
    setStatusMsg(`Pinned ${hub.name} — drag pin to exact street/house`)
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
        <span style={{ fontSize: 12, fontWeight: 800, color: '#6d28d9' }}>Live Map Pin Preview</span>
      </div>

      <div style={{
        position: 'relative',
        width: '100%',
        height: 255,
        borderRadius: 16,
        overflow: 'hidden',
        border: '2px solid #7c3aed',
        background: '#ede9fe',
        boxShadow: '0 8px 20px rgba(109, 40, 217, 0.14)',
      }}>
        <div ref={mapBoxRef} style={{ width: '100%', height: '100%' }} />

        <button
          type="button"
          onClick={handleDetectGps}
          disabled={locating}
          style={{
            position: 'absolute',
            bottom: 12,
            right: 12,
            zIndex: 800,
            background: '#ffffff',
            color: '#6d28d9',
            border: '1.5px solid #7c3aed',
            borderRadius: 999,
            padding: '7px 14px',
            fontSize: 12,
            fontWeight: 800,
            boxShadow: '0 4px 14px rgba(15,23,42,0.22)',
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

      <div className="d-flex align-items-center gap-1 px-1" style={{ fontSize: 11.5, color: '#5b21b6', fontWeight: 600 }}>
        <Navigation size={12} />
        <span>{statusMsg}</span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {LOCAL_LANDMARKS.map(hub => {
          const active = placeTitle === hub.name
          return (
            <button
              key={hub.name}
              type="button"
              onClick={() => handleHubChip(hub)}
              style={{
                border: active ? '1.5px solid #7c3aed' : '1px solid #cbd5e1',
                background: active ? '#f5f3ff' : '#ffffff',
                color: active ? '#6d28d9' : '#334155',
                fontSize: 11.5,
                fontWeight: 700,
                padding: '5px 11px',
                borderRadius: 999,
                cursor: 'pointer',
              }}
            >
              📍 {hub.name}
            </button>
          )
        })}
      </div>

      <div style={{
        background: serviceCheck.deliverable ? '#f5f3ff' : '#fef2f2',
        border: serviceCheck.deliverable ? '1.5px solid #c4b5fd' : '1.5px solid #fca5a5',
        borderRadius: 14,
        padding: '12px',
      }}>
        <div className="d-flex align-items-start gap-2 mb-2">
          <MapPin size={19} color={serviceCheck.deliverable ? '#6d28d9' : '#dc2626'} style={{ marginTop: 2, flexShrink: 0 }} />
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
            background: serviceCheck.deliverable ? 'linear-gradient(135deg, #7c3aed, #6d28d9)' : '#94a3b8',
            borderRadius: 11,
            padding: '11px',
            fontSize: 14,
            boxShadow: serviceCheck.deliverable ? '0 6px 16px rgba(109, 40, 217, 0.32)' : 'none',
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
