import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, Search, X, ArrowLeft, MapPin, AlertTriangle, Layers, CheckCircle2, Home, Briefcase, Navigation } from 'lucide-react'
import { SINGAMPUNARI_CENTER, getDeliveryRadiusKm, calculateDistanceKm, checkSingampunariServiceability } from '../utils/singampunariRadius'

const LOCAL_PLACES = [
  { name: 'Singampunari Bus Stand', full: 'Singampunari Bus Stand, Singampunari, Sivaganga, Tamil Nadu, 630502', city: 'Singampunari', pin: '630502', lat: 10.2016, lng: 78.4319 },
  { name: 'NGO Colony', full: 'Dindigul - Natham - Singampunari Road, NGO Colony, Sivaganga, Tamil Nadu, 630502', city: 'Singampunari', pin: '630502', lat: 10.2045, lng: 78.4285 },
  { name: 'Kannamangalapatti', full: 'Kannamangalapatti Main Road, Singampunari, Sivaganga, Tamil Nadu, 630502', city: 'Singampunari', pin: '630502', lat: 10.2195, lng: 78.4182 },
  { name: 'A. Kalappur', full: 'A. Kalappur, Singampunari Taluk, Sivaganga, Tamil Nadu, 630501', city: 'A. Kalappur', pin: '630501', lat: 10.1695, lng: 78.4585 },
  { name: 'S.V. Mangalam', full: 'S.V. Mangalam, Singampunari Taluk, Sivaganga, Tamil Nadu, 630502', city: 'Singampunari', pin: '630502', lat: 10.1865, lng: 78.4465 },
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
      <div style="width:38px;height:38px;border-radius:50% 50% 50% 0;background:#1d4ed8;transform:rotate(-45deg);border:3px solid #ffffff;box-shadow:0 8px 20px rgba(29,78,216,0.45);display:flex;align-items:center;justify-content:center;margin-bottom:6px;">
        <div style="width:11px;height:11px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div>
      </div>
      <div style="background:#ffffff;color:#0f172a;border:1.5px solid #2563eb;font-size:11.5px;font-weight:800;padding:4px 11px;border-radius:999px;white-space:nowrap;box-shadow:0 4px 14px rgba(15,23,42,0.2);">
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
  const tileLayerRef = useRef(null)
  const markerRef = useRef(null)

  const startLat = typeof initialLat === 'number' ? initialLat : SINGAMPUNARI_CENTER.lat
  const startLng = typeof initialLng === 'number' ? initialLng : SINGAMPUNARI_CENTER.lng
  const startHint = resolveLocalHint(startLat, startLng)

  const [coords, setCoords] = useState({ lat: startLat, lng: startLng })
  const [mapStyle, setMapStyle] = useState('street')
  const [searchText, setSearchText] = useState(initialSearch || (startHint ? startHint.name : 'Singampunari'))
  const [searchResults, setSearchResults] = useState([])
  const [placeTitle, setPlaceTitle] = useState(startHint ? startHint.name : 'Singampunari')
  const [placeFull, setPlaceFull] = useState(startHint ? startHint.full : 'Singampunari, Sivaganga, Tamil Nadu, 630502')
  const [pinCode, setPinCode] = useState(startHint?.pin || '630502')
  const [city, setCity] = useState(startHint?.city || 'Singampunari')
  const [stateName, setStateName] = useState('Tamil Nadu')
  const [locating, setLocating] = useState(false)
  const [gpsError, setGpsError] = useState('')
  const [showLocationModal, setShowLocationModal] = useState(false)

  // Step 2 inline production address details
  const [step, setStep] = useState('map')
  const [houseNo, setHouseNo] = useState('')
  const [landmark, setLandmark] = useState(startHint ? startHint.name : '')
  const [receiverName, setReceiverName] = useState('')
  const [receiverPhone, setReceiverPhone] = useState('')
  const [addressTag, setAddressTag] = useState('Home')
  const [formError, setFormError] = useState('')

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
      const res = await fetch(`https://openstreetmap.org{lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`)
      const geo = await res.json()
      const a = geo.address || {}
      const shortName = a.village || a.suburb || a.neighbourhood || a.hamlet || a.road
      if (hint && hint.name === 'A. Kalappur') {
        title = 'A. Kalappur'
        pin = '630501'
        cityVal = 'A. Kalappur'
      } else if (shortName) {
        title = shortName
      }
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
    setLandmark(prev => prev || title)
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

  const handleUseCurrentLocation = () => {
    setGpsError('')
    if (!navigator.geolocation) {
      setGpsError('GPS_OFF')
      setShowLocationModal(true)
      return
    }
    setLocating(true)

    let settled = false
    const finishSuccess = (lat, lng) => {
      if (settled) return
      settled = true
      placePinAt(lat, lng, 18)
      setLocating(false)
      setGpsError('')
    }

    const handleFailure = (err) => {
      if (settled) return
      settled = true
      setLocating(false)
      setGpsError(err && err.code === 1 ? 'PERMISSION_DENIED' : 'GPS_OFF')
      setShowLocationModal(true)
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => finishSuccess(pos.coords.latitude, pos.coords.longitude),
      () => {
        navigator.geolocation.getCurrentPosition(
          (pos2) => finishSuccess(pos2.coords.latitude, pos2.coords.longitude),
          (err) => handleFailure(err),
          { enableHighAccuracy: false, timeout: 6000, maximumAge: 15000 }
        )
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
    )
  }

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
        const res = await fetch(`https://openstreetmap.org{encodeURIComponent(q + ', Singampunari, Tamil Nadu')}&limit=5&accept-language=en`)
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
          setSearchResults([...localMatches, ...mapped].slice(0, 6))
        }
      } catch {}
    }, 350)

    return () => clearTimeout(timer)
  }, [searchText])

  useEffect(() => {
    if (!mapBoxRef.current || mapObjRef.current) return

    const map = L.map(mapBoxRef.current, {
      center: [startLat, startLng],
      zoom: 17,
      zoomControl: false,
    })

    // Google Maps Streets layer (lyrs=m) with reliable CartoDB Voyager fallback
    const googleStreet = L.tileLayer('https://google.com{x}&y={y}&z={z}', {
      maxZoom: 20,
      attribution: '&copy; Google Maps',
    })

    googleStreet.on('tileerror', () => {
      if (tileLayerRef.current === googleStreet) {
        map.removeLayer(googleStreet)
        const cartoFallback = L.tileLayer('https://{s}about:sanitized{z}/{x}/{y}{r}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap &copy; CARTO',
        }).addTo(map)
        tileLayerRef.current = cartoFallback
      }
    })

    googleStreet.addTo(map)
    tileLayerRef.current = googleStreet

    const radiusKm = getDeliveryRadiusKm()
    L.circle([SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng], {
      radius: radiusKm * 1000,
      color: '#2563eb',
      weight: 2,
      fillColor: '#2563eb',
      fillOpacity: 0.06,
    }).addTo(map)

    const marker = L.marker([startLat, startLng], {
      draggable: true,
      icon: buildPinIcon(placeTitle),
    }).addTo(map)

    marker.on('dragend', () => {
      const p = marker.getLatLng()
      setCoords({ lat: p.lat, lng: p.lng })
      map.panTo(p)
      reverseLookup(p.lat, p.lng)
    })

    map.on('move', () => {
      const c = map.getCenter()
      marker.setLatLng(c)
    })

    map.on('moveend', () => {
      const c = map.getCenter()
      marker.setLatLng(c)
      setCoords({ lat: c.lat, lng: c.lng })
      reverseLookup(c.lat, c.lng)
    })

    map.on('click', (e) => {
      marker.setLatLng(e.latlng)
      map.panTo(e.latlng)
      setCoords({ lat: e.latlng.lat, lng: e.latlng.lng })
      reverseLookup(e.latlng.lat, e.latlng.lng)
    })

    mapObjRef.current = map
    markerRef.current = marker
    reverseLookup(startLat, startLng)

    const t1 = setTimeout(() => { try { map.invalidateSize() } catch {} }, 150)
    const t2 = setTimeout(() => { try { map.invalidateSize() } catch {} }, 450)

    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      map.remove()
      mapObjRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggleMapLayer = () => {
    if (!mapObjRef.current) return
    const nextStyle = mapStyle === 'street' ? 'hybrid' : 'street'
    setMapStyle(nextStyle)
    if (tileLayerRef.current) {
      mapObjRef.current.removeLayer(tileLayerRef.current)
    }
    const lyrs = nextStyle === 'hybrid' ? 'y' : 'm'
    const newLayer = L.tileLayer(`https://google.com{lyrs}&x={x}&y={y}&z={z}`, {
      maxZoom: 20,
      attribution: '&copy; Google Maps',
    }).addTo(mapObjRef.current)
    tileLayerRef.current = newLayer
  }

  const handleFinalSave = (e) => {
    e.preventDefault()
    if (!houseNo.trim()) {
      setFormError('Please enter House / Flat / Door No. & Street')
      return
    }
    if (receiverPhone.trim() && !/^[6-9]\d{9}$/.test(receiverPhone.trim())) {
      setFormError('Enter a valid 10-digit mobile number')
      return
    }
    setFormError('')
    onConfirmPin({
      lat: coords.lat,
      lng: coords.lng,
      house_no: houseNo.trim(),
      landmark: (landmark.trim() || placeTitle),
      city,
      state: stateName,
      pin_code: pinCode,
      full_address: placeFull,
      name: receiverName.trim() || addressTag,
      phone_number: receiverPhone.trim(),
      tag: addressTag,
    })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', background: '#ffffff' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => (step === 'details' ? setStep('map') : onBack())}
            style={{ border: 'none', background: '#f1f5f9', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h5 className="fw-bold mb-0" style={{ fontSize: 16.5, color: '#0f172a' }}>
              {step === 'map' ? 'Pin delivery location' : 'Complete address details'}
            </h5>
            <div style={{ fontSize: 11, color: '#64748b' }}>
              {step === 'map' ? 'Google Maps • Drag pin to exact doorstep' : `${placeTitle}, ${pinCode}`}
            </div>
          </div>
        </div>
        {step === 'map' && (
          <span style={{
            fontSize: 10.5,
            fontWeight: 800,
            padding: '3px 9px',
            borderRadius: 999,
            background: serviceCheck.deliverable ? '#dcfce7' : '#fee2e2',
            color: serviceCheck.deliverable ? '#15803d' : '#dc2626',
          }}>
            {serviceCheck.deliverable ? 'Deliverable' : 'Out of zone'}
          </span>
        )}
      </div>

      {step === 'map' ? (
        <>
          <div style={{
            position: 'relative',
            width: '100%',
            height: 315,
            borderRadius: 16,
            overflow: 'hidden',
            border: '1.5px solid #cbd5e1',
            background: '#e2e8f0',
          }}>
            {/* Search bar */}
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
                <Search size={17} color="#2563eb" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search street, village, landmark..."
                  style={{ border: 'none', outline: 'none', width: '100%', fontSize: 13.5, fontWeight: 600, color: '#0f172a', background: 'transparent' }}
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
                  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.22)',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden',
                  maxHeight: 195,
                  overflowY: 'auto',
                }}>
                  {searchResults.map((item, i) => (
                    <button
                      key={`${item.name}-${i}`}
                      type="button"
                      onMouseDown={() => {
                        setSearchText(item.name)
                        setSearchResults([])
                        placePinAt(item.lat, item.lng, 18)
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

            {/* Satellite / Street toggle */}
            <button
              type="button"
              onClick={toggleMapLayer}
              style={{
                position: 'absolute',
                top: 62,
                right: 10,
                zIndex: 800,
                background: '#ffffff',
                color: '#0f172a',
                border: '1px solid #cbd5e1',
                borderRadius: 10,
                padding: '6px 10px',
                fontSize: 11.5,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                boxShadow: '0 4px 12px rgba(15,23,42,0.16)',
                cursor: 'pointer',
              }}
            >
              <Layers size={14} color="#2563eb" />
              <span>{mapStyle === 'street' ? 'Satellite' : 'Map'}</span>
            </button>

            <div ref={mapBoxRef} style={{ width: '100%', height: '100%' }} />

            {/* Locate me button */}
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
                color: '#1d4ed8',
                border: '1.5px solid #93c5fd',
                borderRadius: 999,
                padding: '7px 16px',
                fontSize: 12.5,
                fontWeight: 800,
                whiteSpace: 'nowrap',
                boxShadow: '0 4px 14px rgba(15,23,42,0.2)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer',
              }}
            >
              <Crosshair size={15} />
              <span>{locating ? 'Detecting GPS...' : 'Use my current location'}</span>
            </button>
          </div>

          <div style={{ paddingTop: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a', marginBottom: 6 }}>Deliver To</div>

            <div style={{
              background: '#f8fafc',
              border: serviceCheck.deliverable ? '1.5px solid #cbd5e1' : '1.5px solid #fca5a5',
              borderRadius: 14,
              padding: '12px',
              marginBottom: 12,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, marginBottom: 4 }}>
                <MapPin size={17} color="#2563eb" style={{ flexShrink: 0 }} />
                <strong style={{ fontSize: 15, color: '#0f172a' }} className="text-truncate">{placeTitle}</strong>
              </div>
              <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.4 }}>{placeFull}</div>
              {!serviceCheck.deliverable && (
                <div style={{ marginTop: 8, fontSize: 11.5, fontWeight: 700, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <AlertTriangle size={14} />
                  <span>Sorry, delivery is currently available only around Singampunari.</span>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!serviceCheck.deliverable}
              onClick={() => setStep('details')}
              style={{
                width: '100%',
                height: 46,
                borderRadius: 12,
                border: 'none',
                background: serviceCheck.deliverable ? '#2563eb' : '#94a3b8',
                color: '#ffffff',
                fontSize: 14.5,
                fontWeight: 800,
                cursor: serviceCheck.deliverable ? 'pointer' : 'not-allowed',
                boxShadow: serviceCheck.deliverable ? '0 6px 18px rgba(37, 99, 235, 0.32)' : 'none',
              }}
            >
              Confirm Pin & Add Address Details
            </button>
          </div>
        </>
      ) : (
        <form onSubmit={handleFinalSave} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 12, padding: '10px 12px', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
            <CheckCircle2 size={17} color="#2563eb" style={{ marginTop: 2, flexShrink: 0 }} />
            <div style={{ fontSize: 12, color: '#1e3a8a', lineHeight: 1.4 }}>
              <strong>Pinned: {placeTitle}</strong> ({coords.lat.toFixed(5)}, {coords.lng.toFixed(5)})<br />
              <span>{placeFull}</span>
            </div>
          </div>

          {formError && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', fontSize: 12, fontWeight: 700, padding: '8px 10px', borderRadius: 10 }}>
              {formError}
            </div>
          )}

          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4, display: 'block' }}>
              House / Flat / Door No. & Street *
            </label>
            <input
              type="text"
              value={houseNo}
              onChange={(e) => setHouseNo(e.target.value)}
              placeholder="e.g. No 12, Amman Kovil Street"
              style={{ width: '100%', height: 42, borderRadius: 10, border: '1.5px solid #cbd5e1', padding: '0 12px', fontSize: 13.5 }}
            />
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4, display: 'block' }}>
              Area / Village / Landmark *
            </label>
            <input
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="e.g. Near Singampunari Bus Stand"
              style={{ width: '100%', height: 42, borderRadius: 10, border: '1.5px solid #cbd5e1', padding: '0 12px', fontSize: 13.5 }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4, display: 'block' }}>
                Receiver Name
              </label>
              <input
                type="text"
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                placeholder="Your Name"
                style={{ width: '100%', height: 42, borderRadius: 10, border: '1.5px solid #cbd5e1', padding: '0 12px', fontSize: 13.5 }}
              />
            </div>
            <div>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4, display: 'block' }}>
                Phone Number
              </label>
              <input
                type="tel"
                maxLength={10}
                value={receiverPhone}
                onChange={(e) => setReceiverPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="10-digit mobile"
                style={{ width: '100%', height: 42, borderRadius: 10, border: '1.5px solid #cbd5e1', padding: '0 12px', fontSize: 13.5 }}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }}>
              Save Address As
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              {[
                { label: 'Home', icon: <Home size={14} /> },
                { label: 'Work', icon: <Briefcase size={14} /> },
                { label: 'Other', icon: <Navigation size={14} /> },
              ].map((item) => {
                const active = addressTag === item.label
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setAddressTag(item.label)}
                    style={{
                      flex: 1,
                      height: 38,
                      borderRadius: 10,
                      border: active ? '1.5px solid #2563eb' : '1px solid #cbd5e1',
                      background: active ? '#eff6ff' : '#ffffff',
                      color: active ? '#1d4ed8' : '#475569',
                      fontSize: 12.5,
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 5,
                      cursor: 'pointer',
                    }}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <button
            type="submit"
            style={{
              width: '100%',
              height: 46,
              marginTop: 4,
              borderRadius: 12,
              border: 'none',
              background: '#16a34a',
              color: '#ffffff',
              fontSize: 14.5,
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 6px 18px rgba(22, 163, 74, 0.3)',
            }}
          >
            Save & Use Delivery Address
          </button>
        </form>
      )}

      {showLocationModal && (
        <div
          onClick={() => setShowLocationModal(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)', zIndex: 1300,
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%', maxWidth: 350,
              background: '#ffffff', borderRadius: 20, padding: '20px 18px',
              textAlign: 'center', boxShadow: '0 24px 48px rgba(15,23,42,0.32)',
            }}
          >
            <div style={{
              width: 48, height: 48, borderRadius: '50%', background: '#eff6ff', color: '#2563eb',
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10,
            }}>
              <Crosshair size={24} />
            </div>
            <h5 style={{ fontWeight: 900, fontSize: 16.5, color: '#0f172a', margin: '0 0 6px' }}>
              Enable Location / GPS
            </h5>
            <p style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.45, margin: '0 0 14px' }}>
              {gpsError === 'PERMISSION_DENIED'
                ? 'Browser location permission is blocked. Tap the lock/settings icon in the address bar → Permissions → Location → Allow, or drag the map pin directly.'
                : 'Turn ON your phone GPS location, then tap Retry GPS below or drag the pin on Google Maps.'}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 8 }}>
              <button
                type="button"
                onClick={() => setShowLocationModal(false)}
                style={{ height: 40, borderRadius: 10, border: '1px solid #cbd5e1', background: '#f8fafc', color: '#475569', fontSize: 13, fontWeight: 800, cursor: 'pointer' }}
              >
                Drag Pin
              </button>
              <button
                type="button"
                onClick={() => { setShowLocationModal(false); handleUseCurrentLocation() }}
                style={{ height: 40, borderRadius: 10, border: 'none', background: '#2563eb', color: '#ffffff', fontSize: 13, fontWeight: 800, cursor: 'pointer' }}
              >
                Retry GPS
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default InteractiveMapPicker
