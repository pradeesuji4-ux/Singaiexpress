import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, Search, X, ArrowLeft, MapPin, AlertTriangle } from 'lucide-react'
import { SINGAMPUNARI_CENTER, getDeliveryRadiusKm, calculateDistanceKm, checkSingampunariServiceability } from '../utils/singampunariRadius'

const LOCAL_PLACES = [
  { name: 'Singampunari Bus Stand', full: 'Singampunari Bus Stand, Singampunari, Sivaganga, Tamil Nadu, 630502', city: 'Singampunari', pin: '630502', lat: 10.2016, lng: 78.4319 },
  { name: 'NGO Colony', full: 'Dindigul - Natham - Singampunari Road, NGO Colony, Sivaganga, Tamil Nadu, 630502', city: 'Singampunari', pin: '630502', lat: 10.2045, lng: 78.4285 },
  { name: 'Kannamangalapatti', full: 'Kannamangalapatti Main Road, Singampunari, Sivaganga, Tamil Nadu, 630502', city: 'Singampunari', pin: '630502', lat: 10.2195, lng: 78.4182 },
  { name: 'A. Kalappur', full: 'A. Kalappur Village, Singampunari Taluk, Sivaganga, Tamil Nadu, 630501', city: 'Sivaganga', pin: '630501', lat: 10.1765, lng: 78.4510 },
  { name: 'S.S. Kottai', full: 'S.S. Kottai Road, Singampunari, Sivaganga, Tamil Nadu, 630502', city: 'Singampunari', pin: '630502', lat: 10.2320, lng: 78.4490 },
  { name: 'Mallakottai', full: 'Mallakottai, Singampunari, Sivaganga, Tamil Nadu, 630502', city: 'Singampunari', pin: '630502', lat: 10.1810, lng: 78.4040 },
]

function resolveLocalHint(lat, lng) {
  let best = null
  let minD = Infinity
  for (const item of LOCAL_PLACES) {
    const d = calculateDistanceKm(lat, lng, item.lat, item.lng)
    if (d < minD) {
      minD = d
      best = item
    }
  }
  return minD <= 1.8 ? best : null
}

function buildPinIcon(label) {
  const safeLabel = String(label || 'Selected Location').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return L.divIcon({
    className: 'fk-tap-pin',
    html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
      <div style="width:36px;height:36px;border-radius:50% 50% 50% 0;background:#0f172a;transform:rotate(-45deg);border:3px solid #ffffff;box-shadow:0 6px 16px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;margin-bottom:5px;">
        <div style="width:10px;height:10px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div>
      </div>
      <div style="background:#ffffff;color:#1d4ed8;border:1.5px solid #93c5fd;font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:8px;white-space:nowrap;box-shadow:0 4px 12px rgba(15,23,42,0.18);">
        ${safeLabel}
      </div>
    </div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

function InteractiveMapPicker({ initialLat, initialLng, initialSearch = '', onBack, onConfirmPin }) {
  const mapBoxRef = useRef(null)
  const mapObjRef = useRef(null)
  const markerRef = useRef(null)

  const startLat = typeof initialLat === 'number' ? initialLat : SINGAMPUNARI_CENTER.lat
  const startLng = typeof initialLng === 'number' ? initialLng : SINGAMPUNARI_CENTER.lng
  const startHint = resolveLocalHint(startLat, startLng)

  const [coords, setCoords] = useState({ lat: startLat, lng: startLng })
  const [searchText, setSearchText] = useState(initialSearch || (startHint ? startHint.name : 'Singampunari'))
  const [searchResults, setSearchResults] = useState([])
  const [placeTitle, setPlaceTitle] = useState(startHint ? startHint.name : 'Singampunari')
  const [placeFull, setPlaceFull] = useState(startHint ? startHint.full : 'Singampunari, Sivaganga, Tamil Nadu, 630502')
  const [pinCode, setPinCode] = useState(startHint?.pin || '630502')
  const [city, setCity] = useState(startHint?.city || 'Singampunari')
  const [stateName, setStateName] = useState('Tamil Nadu')
  const [locating, setLocating] = useState(false)
  const [gpsError, setGpsError] = useState('')
  const [showPermPrompt, setShowPermPrompt] = useState(false)

  const serviceCheck = checkSingampunariServiceability({ lat: coords.lat, lng: coords.lng })

  const updateMarkerLabel = (title) => {
    if (markerRef.current) {
      markerRef.current.setIcon(buildPinIcon(title))
    }
  }

  const reverseLookup = async (lat, lng) => {
    const hint = resolveLocalHint(lat, lng)
    let title = hint ? hint.name : 'Singampunari'
    let full = hint ? hint.full : 'Singampunari, Sivaganga, Tamil Nadu, 630502'
    let pin = hint?.pin || '630502'
    let cityVal = hint?.city || 'Singampunari'
    let stateVal = 'Tamil Nadu'

    updateMarkerLabel(title)

    try {
      const osmHost = ['https://nominatim', 'openstreetmap', 'org'].join('.')
      const res = await fetch(`${osmHost}/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`)
      const geo = await res.json()
      const a = geo.address || {}
      const shortName = a.neighbourhood || a.suburb || a.hamlet || a.village || a.road
      if (shortName) title = shortName
      cityVal = a.town || a.city || cityVal
      stateVal = a.state || 'Tamil Nadu'
      if (a.postcode && !(hint?.pin === '630501' && a.postcode === '630502')) {
        pin = a.postcode
      }
      if (geo.display_name) {
        full = geo.display_name.split(',').slice(0, 5).join(', ')
      }
    } catch {}

    setPlaceTitle(title)
    setPlaceFull(full)
    setPinCode(pin)
    setCity(cityVal)
    setStateName(stateVal)
    updateMarkerLabel(title)
  }

  const placePinAt = (lat, lng, panZoom = null) => {
    setCoords({ lat, lng })
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng])
    }
    if (mapObjRef.current && panZoom) {
      mapObjRef.current.setView([lat, lng], panZoom)
    }
    reverseLookup(lat, lng)
  }

  const requestNativeGps = () => {
    setShowPermPrompt(false)
    setGpsError('')
    if (!navigator.geolocation) {
      setGpsError('GPS_OFF')
      return
    }
    setLocating(true)

    let settled = false
    const onOk = (pos) => {
      settled = true
      const { latitude, longitude } = pos.coords
      placePinAt(latitude, longitude, 17)
      setLocating(false)
      setGpsError('')
    }

    navigator.geolocation.getCurrentPosition(
      onOk,
      () => {
        navigator.geolocation.getCurrentPosition(
          onOk,
          (err) => {
            if (settled) return
            setLocating(false)
            setGpsError(err.code === 1 ? 'PERMISSION_DENIED' : 'GPS_OFF')
          },
          { enableHighAccuracy: false, timeout: 9000, maximumAge: 15000 }
        )
      },
      { enableHighAccuracy: true, timeout: 5500, maximumAge: 0 }
    )
  }

  const handleUseCurrentLocation = async () => {
    setGpsError('')
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const st = await navigator.permissions.query({ name: 'geolocation' })
        if (st.state === 'granted') {
          requestNativeGps()
          return
        }
      }
    } catch {}
    setShowPermPrompt(true)
  }

  useEffect(() => {
    let permStatus = null
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'geolocation' }).then((status) => {
        permStatus = status
        if (status.state === 'granted') {
          requestNativeGps()
        }
        status.onchange = () => {
          if (status.state === 'granted') {
            setGpsError('')
            requestNativeGps()
          }
        }
      }).catch(() => {})
    }
    return () => {
      if (permStatus) permStatus.onchange = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const q = searchText.trim()
    if (!q || q.length < 2) {
      setSearchResults([])
      return
    }
    const localMatches = LOCAL_PLACES.filter(
      p => p.name.toLowerCase().includes(q.toLowerCase()) || p.full.toLowerCase().includes(q.toLowerCase())
    )
    setSearchResults(localMatches)

    const timer = setTimeout(async () => {
      try {
        const osmHost = ['https://nominatim', 'openstreetmap', 'org'].join('.')
        const res = await fetch(`${osmHost}/search?format=jsonv2&q=${encodeURIComponent(q + ', Singampunari, Tamil Nadu')}&limit=4`)
        const list = await res.json()
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list.map(item => ({
            name: item.display_name.split(',')[0],
            full: item.display_name.split(',').slice(0, 4).join(', '),
            city: 'Singampunari',
            pin: '630502',
            lat: Number(item.lat),
            lng: Number(item.lon),
          }))
          setSearchResults([...localMatches, ...mapped].slice(0, 5))
        }
      } catch {}
    }, 350)

    return () => clearTimeout(timer)
  }, [searchText])

  useEffect(() => {
    if (!mapBoxRef.current || mapObjRef.current) return

    const map = L.map(mapBoxRef.current, {
      center: [startLat, startLng],
      zoom: 16,
      zoomControl: false,
    })

    const tileHost = ['https://{s}.tile', 'openstreetmap', 'org'].join('.')
    L.tileLayer(`${tileHost}/{z}/{x}/{y}.png`, {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(map)

    const radiusKm = getDeliveryRadiusKm()
    L.circle([SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng], {
      radius: radiusKm * 1000,
      color: '#2874f0',
      weight: 2,
      fillColor: '#2874f0',
      fillOpacity: 0.06,
    }).addTo(map)

    // Draggable + Tap-to-Move Marker
    const marker = L.marker([startLat, startLng], {
      draggable: true,
      icon: buildPinIcon(placeTitle),
    }).addTo(map)

    marker.on('dragend', () => {
      const p = marker.getLatLng()
      setCoords({ lat: p.lat, lng: p.lng })
      reverseLookup(p.lat, p.lng)
    })

    // TAPPING ANYWHERE ON MAP IMMEDIATELY MOVES PIN THERE!
    map.on('click', (e) => {
      marker.setLatLng(e.latlng)
      setCoords({ lat: e.latlng.lat, lng: e.latlng.lng })
      reverseLookup(e.latlng.lat, e.latlng.lng)
    })

    mapObjRef.current = map
    markerRef.current = marker
    reverseLookup(startLat, startLng)

    setTimeout(() => {
      try { map.invalidateSize() } catch {}
    }, 180)

    return () => {
      map.remove()
      mapObjRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', background: '#ffffff' }}>
      {showPermPrompt && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)',
          zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        }} onClick={() => setShowPermPrompt(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{
            width: '100%', maxWidth: 340, background: '#ffffff', borderRadius: 20,
            padding: '20px 18px', textAlign: 'center', boxShadow: '0 20px 44px rgba(15,23,42,0.28)',
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: '50%', background: '#eff6ff', color: '#2874f0',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10,
            }}>
              <Crosshair size={24} />
            </div>
            <h6 style={{ fontWeight: 900, fontSize: 16, color: '#0f172a', margin: '0 0 6px' }}>
              Allow Location Access?
            </h6>
            <p style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.45, margin: '0 0 16px' }}>
              We need your GPS location to pin your exact doorstep on the map for fast delivery in Singampunari.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                onClick={() => setShowPermPrompt(false)}
                style={{
                  height: 40, borderRadius: 10, border: '1px solid #cbd5e1',
                  background: '#f8fafc', color: '#475569', fontSize: 13, fontWeight: 800, cursor: 'pointer',
                }}
              >
                Not Now
              </button>
              <button
                type="button"
                onClick={requestNativeGps}
                style={{
                  height: 40, borderRadius: 10, border: 'none',
                  background: '#2874f0', color: '#ffffff', fontSize: 13, fontWeight: 800, cursor: 'pointer',
                }}
              >
                Allow Location
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={onBack}
            style={{ border: 'none', background: 'transparent', padding: 4, cursor: 'pointer', color: '#0f172a', display: 'flex', alignItems: 'center' }}
          >
            <ArrowLeft size={21} />
          </button>
          <h5 className="fw-bold mb-0" style={{ fontSize: 17, color: '#0f172a' }}>Add new address</h5>
        </div>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#2874f0' }}>Tap or drag pin on map</span>
      </div>

      <div style={{
        position: 'relative',
        width: '100%',
        height: 310,
        borderRadius: 14,
        overflow: 'hidden',
        border: '1px solid #cbd5e1',
        background: '#e2e8f0',
      }}>
        <div style={{ position: 'absolute', top: 10, left: 10, right: 10, zIndex: 850 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: '#ffffff',
            borderRadius: 12,
            padding: '9px 12px',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.16)',
            border: '1px solid #e2e8f0',
          }}>
            <Search size={17} color="#64748b" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search area, street, village..."
              style={{ border: 'none', outline: 'none', width: '100%', fontSize: 14, fontWeight: 600, color: '#0f172a', background: 'transparent' }}
            />
            {searchText && (
              <button
                type="button"
                onClick={() => { setSearchText(''); setSearchResults([]) }}
                style={{ border: 'none', background: 'transparent', padding: 0, color: '#64748b', cursor: 'pointer', display: 'flex' }}
              >
                <X size={17} />
              </button>
            )}
          </div>

          {searchResults.length > 0 && document.activeElement?.tagName === 'INPUT' && (
            <div style={{
              background: '#ffffff',
              borderRadius: 12,
              marginTop: 4,
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.2)',
              border: '1px solid #e2e8f0',
              overflow: 'hidden',
            }}>
              {searchResults.map((item, i) => (
                <button
                  key={`${item.name}-${i}`}
                  type="button"
                  onMouseDown={() => {
                    setSearchText(item.name)
                    setSearchResults([])
                    placePinAt(item.lat, item.lng, 17)
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '9px 12px',
                    border: 'none',
                    borderBottom: '1px solid #f1f5f9',
                    background: '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{item.name}</div>
                  <div style={{ fontSize: 11, color: '#64748b' }} className="text-truncate">{item.full}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div ref={mapBoxRef} style={{ width: '100%', height: '100%' }} />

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
            border: '1px solid #cbd5e1',
            borderRadius: 999,
            padding: '7px 16px',
            fontSize: 12.5,
            fontWeight: 700,
            whiteSpace: 'nowrap',
            boxShadow: '0 4px 14px rgba(15,23,42,0.2)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            cursor: 'pointer',
          }}
        >
          <Crosshair size={15} />
          <span>{locating ? 'Locating...' : 'Use my current location'}</span>
        </button>
      </div>

      {gpsError && (
        <div className="mt-2 p-3 rounded-3" style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e', fontSize: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, color: '#b45309' }}>
              <AlertTriangle size={15} />
              <span>{gpsError === 'PERMISSION_DENIED' ? 'Enable Browser Location' : 'Turn ON Phone GPS'}</span>
            </strong>
            <button
              type="button"
              onClick={requestNativeGps}
              style={{
                border: 'none', background: '#d97706', color: '#ffffff',
                fontSize: 11, fontWeight: 800, padding: '4px 10px', borderRadius: 8, cursor: 'pointer',
              }}
            >
              Retry GPS
            </button>
          </div>
          <div style={{ fontSize: 11.5, lineHeight: 1.45, color: '#78350f' }}>
            {gpsError === 'PERMISSION_DENIED'
              ? 'Please allow Location permission in your browser (Tap 🔒 icon in top address bar → Permissions → Location → Allow) and tap Retry GPS.'
              : 'Swipe down your phone status bar → Turn ON Location (GPS) → Tap "Retry GPS", or drag the pin directly to your house.'}
          </div>
        </div>
      )}

      <div style={{ paddingTop: 12 }}>
        <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>Deliver To</div>

        <div style={{
          background: '#ffffff',
          border: serviceCheck.deliverable ? '1px solid #e2e8f0' : '1.5px solid #fca5a5',
          borderRadius: 14,
          padding: '12px',
          marginBottom: 12,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <MapPin size={17} color="#0f172a" style={{ flexShrink: 0 }} />
              <strong style={{ fontSize: 15, color: '#0f172a' }} className="text-truncate">{placeTitle}</strong>
            </div>
            
          </div>

          <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.4 }}>
            {placeFull}
          </div>

          {!serviceCheck.deliverable && (
            <div className="small fw-bold text-danger mt-2">
              Sorry, we do not deliver here yet (Outside {serviceCheck.maxKm} km from Singampunari Bus Stand).
            </div>
          )}
        </div>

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
          className="btn w-100 fw-bold text-white"
          style={{
            height: 46,
            background: serviceCheck.deliverable ? '#2874f0' : '#94a3b8',
            borderRadius: 10,
            fontSize: 15,
          }}
        >
          {serviceCheck.deliverable ? 'Add address Details' : `Outside ${serviceCheck.maxKm} km Delivery Area`}
        </button>
      </div>
    </div>
  )
}

export default InteractiveMapPicker
