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
      <div style="width:38px;height:38px;border-radius:50% 50% 50% 0;background:#ea4335;transform:rotate(-45deg);border:3px solid #ffffff;box-shadow:0 6px 16px rgba(234,67,53,0.45);display:flex;align-items:center;justify-content:center;margin-bottom:6px;">
        <div style="width:11px;height:11px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div>
      </div>
      <div style="background:#ffffff;color:#0f172a;border:1.5px solid #1a73e8;font-size:11.5px;font-weight:800;padding:4px 11px;border-radius:999px;white-space:nowrap;box-shadow:0 4px 14px rgba(15,23,42,0.2);">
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

  const [step, setStep] = useState('map')
  const [houseNo, setHouseNo] = useState('')
  const [landmark, setLandmark] = useState(startHint ? startHint.name : '')
  const [receiverName, setReceiverName] = useState('')
  const [receiverPhone, setReceiverPhone] = useState('')
  const [addressTag, setAddressTag] = useState('Home')
  const [formError, setFormError] = useState('')

  const radiusKm = getDeliveryRadiusKm()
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
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`)
      const geo = await res.json()
      const a = geo.address || {}
      const shortName = a.village || a.suburb || a.neighbourhood || a.hamlet || a.road || a.town
      if (hint && hint.name === 'A. Kalappur') {
        title = 'A. Kalappur'
        pin = '630501'
        cityVal = 'A. Kalappur'
      } else if (shortName) {
        title = shortName
      }
      cityVal = a.town || a.city || a.village || cityVal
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
      setGpsError('Please turn on your device Location (GPS) and tap again.')
      return
    }
    setLocating(true)

    let settled = false
    const finishSuccess = (lat, lng) => {
      if (settled) return
      settled = true
      placePinAt(lat, lng, 17)
      setLocating(false)
      setGpsError('')
    }

    const handleFailure = (err) => {
      if (settled) return
      settled = true
      setLocating(false)
      if (err && err.code === 1) {
        setGpsError('Please allow Location permission in your browser to detect your location.')
      } else {
        setGpsError('Please turn on your device Location (GPS) and tap again.')
      }
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => finishSuccess(pos.coords.latitude, pos.coords.longitude),
      (err) => {
        if (err && err.code === 1) {
          handleFailure(err)
          return
        }
        navigator.geolocation.getCurrentPosition(
          (pos2) => finishSuccess(pos2.coords.latitude, pos2.coords.longitude),
          (err2) => handleFailure(err2),
          { enableHighAccuracy: false, timeout: 3500, maximumAge: 0 }
        )
      },
      { enableHighAccuracy: true, timeout: 3500, maximumAge: 0 }
    )
  }}

  useEffect(() => {
    const q = searchText.trim()
    if (!q || q.length < 2) {
      setSearchResults([])
      return
    }

    const degDelta = (radiusKm + 2) / 111.0
    const minLon = (SINGAMPUNARI_CENTER.lng - degDelta).toFixed(4)
    const maxLon = (SINGAMPUNARI_CENTER.lng + degDelta).toFixed(4)
    const minLat = (SINGAMPUNARI_CENTER.lat - degDelta).toFixed(4)
    const maxLat = (SINGAMPUNARI_CENTER.lat + degDelta).toFixed(4)

    const localMatches = LOCAL_PLACES.filter(p => {
      const dist = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, p.lat, p.lng)
      return dist <= radiusKm && (p.name.toLowerCase().includes(q.toLowerCase()) || p.full.toLowerCase().includes(q.toLowerCase()))
    })
    setSearchResults(localMatches)

    const timer = setTimeout(async () => {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&viewbox=${minLon},${maxLat},${maxLon},${minLat}&bounded=1&limit=15&accept-language=en`
        const res = await fetch(url)
        const list = await res.json()
        if (Array.isArray(list) && list.length > 0) {
          const mapped = list
            .map(item => ({
              name: item.display_name.split(',')[0],
              full: item.display_name.split(',').slice(0, 4).join(', '),
              city: 'Singampunari',
              pin: '630502',
              lat: Number(item.lat),
              lng: Number(item.lon),
            }))
            .filter(item => calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, item.lat, item.lng) <= radiusKm)

          const merged = [...localMatches]
          mapped.forEach(rm => {
            if (!merged.some(m => m.name.toLowerCase() === rm.name.toLowerCase())) {
              merged.push(rm)
            }
          })
          setSearchResults(merged.slice(0, 12))
        }
      } catch {}
    }, 300)

    return () => clearTimeout(timer)
  }, [searchText, radiusKm])

  useEffect(() => {
    if (!mapBoxRef.current || mapObjRef.current) return

    const map = L.map(mapBoxRef.current, {
      center: [startLat, startLng],
      zoom: 16,
      zoomControl: false,
    })

    const googleStreet = L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      attribution: '&copy; Google Maps',
    }).addTo(map)
    tileLayerRef.current = googleStreet

    L.circle([SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng], {
      radius: radiusKm * 1000,
      color: '#1a73e8',
      weight: 2,
      fillColor: '#1a73e8',
      fillOpacity: 0.08,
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

    const t1 = setTimeout(() => { try { map.invalidateSize() } catch {} }, 120)
    const t2 = setTimeout(() => { try { map.invalidateSize() } catch {} }, 400)
    const t3 = setTimeout(() => { try { map.invalidateSize() } catch {} }, 900)

    if (typeof initialLat !== 'number') {
      setTimeout(() => { handleUseCurrentLocation() }, 350)
    }

    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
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
    const newLayer = L.tileLayer(`https://mt1.google.com/vt/lyrs=${lyrs}&x={x}&y={y}&z={z}`, {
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
              {step === 'map' ? `Google Maps • ${radiusKm} km delivery zone` : `${placeTitle}, ${pinCode}`}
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
            height: 320,
            borderRadius: 16,
            overflow: 'hidden',
            border: '1.5px solid #cbd5e1',
            background: '#e5e3df',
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
                <Search size={17} color="#1a73e8" />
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
              <Layers size={14} color="#1a73e8" />
              <span>{mapStyle === 'street' ? 'Satellite' : 'Map'}</span>
            </button>

            <div ref={mapBoxRef} style={{ width: '100%', height: '320px', minHeight: '320px', zIndex: 1 }} />

            {gpsError && (
              <div style={{
                position: 'absolute',
                bottom: 54,
                left: 12,
                right: 12,
                zIndex: 820,
                background: '#fef2f2',
                border: '1px solid #fca5a5',
                color: '#991b1b',
                borderRadius: 10,
                padding: '7px 12px',
                fontSize: 12,
                fontWeight: 700,
                textAlign: 'center',
                boxShadow: '0 4px 12px rgba(15,23,42,0.14)',
              }}>
                {gpsError}
              </div>
            )}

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
                color: '#1a73e8',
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
                <MapPin size={17} color="#1a73e8" style={{ flexShrink: 0 }} />
                <strong style={{ fontSize: 15, color: '#0f172a' }} className="text-truncate">{placeTitle}</strong>
              </div>
              <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.4 }}>{placeFull}</div>
              {!serviceCheck.deliverable && (
                <div style={{ marginTop: 8, fontSize: 11.5, fontWeight: 700, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <AlertTriangle size={14} />
                  <span>Sorry, delivery is available only within {radiusKm} km of Singampunari.</span>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={!serviceCheck.deliverable}
              onClick={() => setStep('details')}
              style={{
                width: '100%',
                border: 'none',
                borderRadius: 12,
                padding: '13px 16px',
                fontSize: 14.5,
                fontWeight: 800,
                background: serviceCheck.deliverable ? '#1a73e8' : '#94a3b8',
                color: '#ffffff',
                cursor: serviceCheck.deliverable ? 'pointer' : 'not-allowed',
              }}
            >
              Confirm Pin & Add Address Details
            </button>
          </div>
        </>
      ) : (
        <form onSubmit={handleFinalSave} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {formError && (
            <div className="alert alert-danger py-2 px-3 rounded-3 small fw-bold mb-0">{formError}</div>
          )}

          <div>
            <label className="small fw-bold text-dark mb-1">House / Flat / Door No. & Street *</label>
            <input
              type="text"
              className="form-control"
              value={houseNo}
              onChange={(e) => setHouseNo(e.target.value)}
              placeholder="e.g. No 12, Amman Kovil Street"
              required
            />
          </div>

          <div>
            <label className="small fw-bold text-dark mb-1">Landmark / Area</label>
            <input
              type="text"
              className="form-control"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="Near Bus Stand / Temple"
            />
          </div>

          <div className="row g-2">
            <div className="col-6">
              <label className="small fw-bold text-dark mb-1">Receiver Name</label>
              <input
                type="text"
                className="form-control"
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                placeholder="Full Name"
              />
            </div>
            <div className="col-6">
              <label className="small fw-bold text-dark mb-1">Mobile Number</label>
              <input
                type="tel"
                className="form-control"
                value={receiverPhone}
                onChange={(e) => setReceiverPhone(e.target.value)}
                placeholder="10-digit number"
              />
            </div>
          </div>

          <div>
            <label className="small fw-bold text-dark mb-1">Save Address As</label>
            <div className="d-flex gap-2">
              {['Home', 'Work', 'Other'].map(tag => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setAddressTag(tag)}
                  style={{
                    flex: 1,
                    border: addressTag === tag ? '1.5px solid #1a73e8' : '1px solid #cbd5e1',
                    background: addressTag === tag ? '#eff6ff' : '#ffffff',
                    color: addressTag === tag ? '#1a73e8' : '#334155',
                    borderRadius: 10,
                    padding: '7px 10px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    cursor: 'pointer',
                  }}
                >
                  {tag === 'Home' ? <Home size={14} /> : tag === 'Work' ? <Briefcase size={14} /> : <Navigation size={14} />}
                  <span>{tag}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            style={{
              marginTop: 6,
              width: '100%',
              border: 'none',
              borderRadius: 12,
              padding: '13px 16px',
              fontSize: 14.5,
              fontWeight: 800,
              background: '#1a73e8',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <CheckCircle2 size={18} />
            <span>Save & Deliver Here</span>
          </button>
        </form>
      )}
    </div>
  )
}

export default InteractiveMapPicker
