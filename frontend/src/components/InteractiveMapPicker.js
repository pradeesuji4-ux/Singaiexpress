import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, CheckCircle2, AlertTriangle, ArrowLeft, MapPin, Navigation, Layers } from 'lucide-react'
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
  const baseLayerRef = useRef(null)
  const labelLayerRef = useRef(null)

  const startLat = typeof initialLat === 'number' ? initialLat : SINGAMPUNARI_CENTER.lat
  const startLng = typeof initialLng === 'number' ? initialLng : SINGAMPUNARI_CENTER.lng
  const initialHint = resolveVillageHint(startLat, startLng)

  const [coords, setCoords] = useState({ lat: startLat, lng: startLng })
  const [viewMode, setViewMode] = useState('satellite')
  const [placeTitle, setPlaceTitle] = useState(initialHint ? initialHint.name : 'Singampunari')
  const [placeSub, setPlaceSub] = useState(`${initialHint ? initialHint.name : 'Singampunari'}, Sivaganga, Tamil Nadu - ${initialHint?.pin || '630502'}`)
  const [pinCode, setPinCode] = useState(initialHint?.pin || '630502')
  const [city, setCity] = useState(initialHint?.city || 'Singampunari')
  const [stateName, setStateName] = useState('Tamil Nadu')
  const [locating, setLocating] = useState(false)
  const [statusMsg, setStatusMsg] = useState('Zoom in & drag pin directly onto your house/street')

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

  const applyMapLayers = (map, mode) => {
    if (baseLayerRef.current) map.removeLayer(baseLayerRef.current)
    if (labelLayerRef.current) map.removeLayer(labelLayerRef.current)

    if (mode === 'satellite') {
      const esriHost = ['https://server', 'arcgisonline', 'com'].join('.')
      const sat = L.tileLayer(`${esriHost}/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`, {
        maxZoom: 19,
        attribution: 'Satellite',
      }).addTo(map)
      const labels = L.tileLayer(`${esriHost}/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`, {
        maxZoom: 19,
      }).addTo(map)
      baseLayerRef.current = sat
      labelLayerRef.current = labels
    } else {
      const cartoHost = ['https://a.basemaps', 'cartocdn', 'com'].join('.')
      const street = L.tileLayer(`${cartoHost}/rastertiles/voyager/{z}/{x}/{y}@2x.png`, {
        maxZoom: 19,
        attribution: 'Street Map',
      }).addTo(map)
      baseLayerRef.current = street
      labelLayerRef.current = null
    }
  }

  useEffect(() => {
    if (!mapBoxRef.current || mapObjRef.current) return

    const map = L.map(mapBoxRef.current, {
      center: [startLat, startLng],
      zoom: 17,
      zoomControl: true,
    })

    applyMapLayers(map, 'satellite')

    const customPin = L.divIcon({
      className: 'sv-3d-pin',
      html: `<div style="width:40px;height:40px;border-radius:50% 50% 50% 0;background:linear-gradient(135deg,#ef4444,#b91c1c);transform:rotate(-45deg);border:3px solid #ffffff;box-shadow:0 10px 22px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;"><div style="width:12px;height:12px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div></div>`,
      iconSize: [40, 40],
      iconAnchor: [20, 40],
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

  const toggleViewMode = () => {
    const next = viewMode === 'satellite' ? 'street' : 'satellite'
    setViewMode(next)
    if (mapObjRef.current) {
      applyMapLayers(mapObjRef.current, next)
    }
  }

  const jumpToPoint = (lat, lng, zoom = 18) => {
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
    setStatusMsg('Acquiring high-accuracy doorstep GPS...')

    const onOk = (pos) => {
      const { latitude, longitude } = pos.coords
      jumpToPoint(latitude, longitude, 18)
      lookupAddress(latitude, longitude)
      setLocating(false)
      setStatusMsg('Doorstep GPS pinned! Drag pin onto your exact roof if needed.')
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
                ? 'Location blocked in Chrome. Tap the icon left of URL -> Permissions -> Location -> Allow.'
                : 'Weak GPS indoors. Tap your village below to zoom right in!'
            )
          },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 30000 }
        )
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
    )
  }

  const handleHubChip = (hub) => {
    jumpToPoint(hub.lat, hub.lng, 18)
    setPlaceTitle(hub.name)
    setPlaceSub(`${hub.name}, ${hub.city}, Tamil Nadu - ${hub.pin}`)
    setPinCode(hub.pin)
    setCity(hub.city)
    setStateName('Tamil Nadu')
    setStatusMsg(`Zoomed to ${hub.name} — tap your house/street to place pin`)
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
        <span style={{ fontSize: 12, fontWeight: 800, color: '#2563eb' }}>HD Doorstep Pin Map</span>
      </div>

      <div style={{
        position: 'relative',
        width: '100%',
        height: 290,
        borderRadius: 18,
        overflow: 'hidden',
        border: '2px solid #2563eb',
        background: '#0f172a',
        boxShadow: '0 10px 26px rgba(37, 99, 235, 0.18)',
      }}>
        <div ref={mapBoxRef} style={{ width: '100%', height: '100%' }} />

        <button
          type="button"
          onClick={toggleViewMode}
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            zIndex: 800,
            background: 'rgba(15, 23, 42, 0.88)',
            color: '#ffffff',
            border: '1px solid rgba(255,255,255,0.28)',
            borderRadius: 999,
            padding: '6px 12px',
            fontSize: 11.5,
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            cursor: 'pointer',
          }}
        >
          <Layers size={13} />
          <span>{viewMode === 'satellite' ? 'Street View' : 'Satellite HD'}</span>
        </button>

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
            color: '#2563eb',
            border: '1.5px solid #2563eb',
            borderRadius: 999,
            padding: '8px 15px',
            fontSize: 12,
            fontWeight: 800,
            boxShadow: '0 6px 18px rgba(15,23,42,0.32)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            cursor: 'pointer',
          }}
        >
          <Crosshair size={14} />
          <span>{locating ? 'Pinpointing...' : 'Use My GPS'}</span>
        </button>
      </div>

      <div className="d-flex align-items-center gap-1 px-1" style={{ fontSize: 11.5, color: '#1d4ed8', fontWeight: 700 }}>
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
                border: active ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                background: active ? '#eff6ff' : '#ffffff',
                color: active ? '#1d4ed8' : '#334155',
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
        background: serviceCheck.deliverable ? '#eff6ff' : '#fef2f2',
        border: serviceCheck.deliverable ? '1.5px solid #93c5fd' : '1.5px solid #fca5a5',
        borderRadius: 16,
        padding: '12px',
      }}>
        <div className="d-flex align-items-start gap-2 mb-2">
          <MapPin size={19} color="#dc2626" style={{ marginTop: 2, flexShrink: 0 }} />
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
            background: serviceCheck.deliverable ? 'linear-gradient(135deg, #2563eb, #1d4ed8)' : '#94a3b8',
            borderRadius: 12,
            padding: '12px',
            fontSize: 14,
            boxShadow: serviceCheck.deliverable ? '0 8px 20px rgba(37, 99, 235, 0.32)' : 'none',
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
