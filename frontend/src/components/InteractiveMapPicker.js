import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, CheckCircle2, AlertTriangle, ArrowLeft, MapPin } from 'lucide-react'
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
  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const markerRef = useRef(null)

  const startLat = typeof initialLat === 'number' ? initialLat : SINGAMPUNARI_CENTER.lat
  const startLng = typeof initialLng === 'number' ? initialLng : SINGAMPUNARI_CENTER.lng

  const [coords, setCoords] = useState({ lat: startLat, lng: startLng })
  const [placeTitle, setPlaceTitle] = useState('Detecting street & village...')
  const [placeSub, setPlaceSub] = useState('Tap on map or drag pin to exact doorstep')
  const [pinCode, setPinCode] = useState('630502')
  const [city, setCity] = useState('Singampunari')
  const [stateName, setStateName] = useState('Tamil Nadu')
  const [locating, setLocating] = useState(false)

  const serviceCheck = checkSingampunariServiceability({ lat: coords.lat, lng: coords.lng })

  const reverseLookup = async (lat, lng) => {
    const hint = resolveVillageHint(lat, lng)
    let title = hint ? hint.name : 'Singampunari'
    let sub = `${hint ? hint.name : 'Singampunari'}, Tamil Nadu`
    let pin = hint?.pin || '630502'
    let cityVal = hint?.city || 'Singampunari'
    let stateVal = 'Tamil Nadu'

    try {
      const res = await fetch(`https://openstreetmap.org{lat}&lon=${lng}&zoom=18&addressdetails=1`)
      const geo = await res.json()
      const a = geo.address || {}
      const street = [a.road, a.hamlet || a.village || a.suburb || a.neighbourhood].filter(Boolean).join(', ')
      if (street) {
        title = street
      } else if (hint) {
        title = hint.name
      }
      cityVal = a.town || a.city || cityVal
      stateVal = a.state || 'Tamil Nadu'
      if (a.postcode && !(hint?.pin === '630501' && a.postcode === '630502')) {
        pin = a.postcode
      }
      sub = [street || title, cityVal, stateVal, pin].filter(Boolean).join(', ')
    } catch {}

    setPlaceTitle(title)
    setPlaceSub(sub)
    setPinCode(pin)
    setCity(cityVal)
    setStateName(stateVal)
  }

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: [startLat, startLng],
      zoom: 15,
      zoomControl: false,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)

    const pinIcon = L.divIcon({
      className: 'sv-custom-pin',
      html: `<div style="width:34px;height:34px;border-radius:50% 50% 50% 0;background:#2874f0;transform:rotate(-45deg);border:3px solid #ffffff;box-shadow:0 6px 16px rgba(15,23,42,0.4);display:flex;align-items:center;justify-content:center;"><div style="width:10px;height:10px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div></div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 34],
    })

    const marker = L.marker([startLat, startLng], { draggable: true, icon: pinIcon }).addTo(map)

    const updatePosition = (lat, lng) => {
      setCoords({ lat, lng })
      reverseLookup(lat, lng)
    }

    marker.on('dragend', () => {
      const pos = marker.getLatLng()
      updatePosition(pos.lat, pos.lng)
    })

    map.on('click', (e) => {
      marker.setLatLng(e.latlng)
      updatePosition(e.latlng.lat, e.latlng.lng)
    })

    mapInstanceRef.current = map
    markerRef.current = marker
    reverseLookup(startLat, startLng)

    return () => {
      map.remove()
      mapInstanceRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleLocateMe = () => {
    if (!navigator.geolocation) return
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords
        setCoords({ lat: latitude, lng: longitude })
        if (mapInstanceRef.current && markerRef.current) {
          mapInstanceRef.current.setView([latitude, longitude], 16)
          markerRef.current.setLatLng([latitude, longitude])
        }
        reverseLookup(latitude, longitude)
        setLocating(false)
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    )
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
        <span className="small fw-bold text-primary">Tap or drag pin to exact doorstep</span>
      </div>

      <div style={{ position: 'relative', width: '100%', height: 270, borderRadius: 16, overflow: 'hidden', border: '1.5px solid #cbd5e1' }}>
        <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

        <button
          type="button"
          onClick={handleLocateMe}
          disabled={locating}
          style={{
            position: 'absolute',
            bottom: 12,
            right: 12,
            zIndex: 800,
            background: '#ffffff',
            color: '#2874f0',
            border: '1px solid #cbd5e1',
            borderRadius: 999,
            padding: '7px 13px',
            fontSize: 12,
            fontWeight: 800,
            boxShadow: '0 4px 12px rgba(15,23,42,0.18)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            cursor: 'pointer',
          }}
        >
          <Crosshair size={14} />
          <span>{locating ? 'Locating...' : 'Locate Me'}</span>
        </button>
      </div>

      <div style={{
        background: serviceCheck.deliverable ? '#f8fafc' : '#fef2f2',
        border: serviceCheck.deliverable ? '1px solid #cbd5e1' : '1.5px solid #f87171',
        borderRadius: 14,
        padding: '12px',
      }}>
        <div className="d-flex align-items-start gap-2 mb-2">
          <MapPin size={18} color={serviceCheck.deliverable ? '#2874f0' : '#dc2626'} style={{ marginTop: 2, flexShrink: 0 }} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <strong className="d-block text-dark" style={{ fontSize: 14 }}>{placeTitle}</strong>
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
            background: serviceCheck.deliverable ? '#2874f0' : '#94a3b8',
            borderRadius: 10,
            padding: '10px',
            fontSize: 13.5,
          }}
        >
          <CheckCircle2 size={16} />
          <span>{serviceCheck.deliverable ? 'Confirm Pin & Auto-Fill Address' : 'Move Pin Inside Delivery Area'}</span>
        </button>
      </div>
    </div>
  )
}

export default InteractiveMapPicker
