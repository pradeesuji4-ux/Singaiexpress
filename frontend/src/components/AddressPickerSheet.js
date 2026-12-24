import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { X, Search, Crosshair, Home, MapPin, Plus, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react'
import { getAllAddress } from '../actions/userActions'
import { SINGAMPUNARI_CENTER, getDeliveryRadiusKm, calculateDistanceKm, checkSingampunariServiceability } from '../utils/singampunariRadius'
import InteractiveMapPicker from './InteractiveMapPicker'

const LOCAL_HUBS = [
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
  { name: 'Tirupattur', sub: 'Sivaganga District, Tamil Nadu 630211', pin: '630211', lat: 10.1050, lng: 78.5980 },
  { name: 'Melur', sub: 'Madurai District, Tamil Nadu 625106', pin: '625106', lat: 10.0315, lng: 78.3385 },
]

function AddressPickerSheet({ open, onClose, selectedLocation, onSelectLocation }) {
  const dispatch = useDispatch()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const { addresses } = useSelector(state => state.getAllAddressesOfUserReducer || {})

  const [radiusKm, setRadiusKm] = useState(getDeliveryRadiusKm())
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

  const activeHubs = LOCAL_HUBS.map(h => {
    const dist = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, h.lat, h.lng)
    return { ...h, distanceKm: Number(dist.toFixed(1)), deliverable: dist <= radiusKm }
  }).filter(h => h.deliverable)

  useEffect(() => {
    const q = searchQuery.trim()
    if (!q) {
      setLiveResults([])
      return
    }

    const localMatches = LOCAL_HUBS.filter(p =>
      `${p.name} ${p.sub} ${p.pin || ''}`.toLowerCase().includes(q.toLowerCase())
    ).map(p => {
      const dist = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, p.lat, p.lng)
      return { ...p, distanceKm: Number(dist.toFixed(1)), deliverable: dist <= radiusKm }
    }).sort((a, b) => Number(b.deliverable) - Number(a.deliverable))

    setLiveResults(localMatches)

    const timer = setTimeout(async () => {
      if (q.length < 2) return
      setSearchLoading(true)
      try {
        const res = await fetch(`https://openstreetmap.org{encodeURIComponent(q + ', Singampunari, Tamil Nadu')}&limit=6&accept-language=en`)
        const rows = await res.json()
        if (Array.isArray(rows) && rows.length > 0) {
          const remoteMapped = rows.map(r => {
            const lat = parseFloat(r.lat)
            const lng = parseFloat(r.lon)
            const dist = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, lat, lng)
            const shortName = (r.display_name || '').split(',')[0]
            return {
              name: shortName,
              sub: r.display_name,
              lat,
              lng,
              distanceKm: Number(dist.toFixed(1)),
              deliverable: dist <= radiusKm,
            }
          })
          const merged = [...localMatches]
          remoteMapped.forEach(rm => {
            if (!merged.some(m => m.name.toLowerCase() === rm.name.toLowerCase())) {
              merged.push(rm)
            }
          })
          merged.sort((a, b) => Number(b.deliverable) - Number(a.deliverable))
          setLiveResults(merged.slice(0, 7))
        }
      } catch {}
      setSearchLoading(false)
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery, radiusKm])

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
      { enableHighAccuracy: true, timeout: 4500, maximumAge: 30000 }
    )
  }

  const handleQuickSelectHub = (hub) => {
    const dist = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, hub.lat, hub.lng)
    const isOk = dist <= radiusKm

    if (!isOk) {
      setStatusError(`Sorry, we only deliver within ${radiusKm} km of Singampunari. "${hub.name}" (${dist.toFixed(1)} km) is outside our delivery area.`)
      return
    }

    localStorage.setItem('sv_last_exact_gps', JSON.stringify({
      lat: hub.lat,
      lng: hub.lng,
      label: hub.name,
    }))

    const locObj = {
      id: `hub-${hub.name}`,
      tag: 'HOME',
      title: hub.name,
      subtitle: hub.sub,
      lat: hub.lat,
      lng: hub.lng,
      deliverable: true,
      warning: '',
    }

    onSelectLocation(locObj)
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
      warning: check.deliverable ? '' : `Only available within ${radiusKm} km of Singampunari.`,
    }

    onSelectLocation(nextLoc)
    if (!check.deliverable) {
      setStatusError(`Only available within ${radiusKm} km of Singampunari.`)
    } else {
      setStatusError('')
      onClose()
    }
  }

  const deliverableMatches = liveResults.filter(p => p.deliverable)
  const outsideMatches = liveResults.filter(p => !p.deliverable)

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
            <small className="text-success fw-semibold">Active Zone: Within {radiusKm} km of Singampunari</small>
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
              border: searchQuery.trim()
                ? (deliverableMatches.length > 0 ? '2px solid #16a34a' : '2px solid #f59e0b')
                : '1.5px solid #cbd5e1',
              borderRadius: 12,
              padding: '9px 12px',
              background: searchQuery.trim() && deliverableMatches.length > 0 ? '#f0fdf4' : '#ffffff',
              marginBottom: 12,
              transition: 'all 0.2s ease',
            }}>
              <Search size={16} color={searchQuery.trim() && deliverableMatches.length > 0 ? '#16a34a' : '#64748b'} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setStatusError('') }}
                placeholder="Search village, street name, or pin code"
                style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', fontSize: 13.5, fontWeight: 600, color: '#0f172a' }}
              />
              {searchQuery && (
                <button type="button" onClick={() => { setSearchQuery(''); setStatusError('') }} style={{ border: 'none', background: 'transparent', color: '#64748b', padding: 0, cursor: 'pointer' }}>
                  <X size={16} />
                </button>
              )}
            </div>

            {searchQuery.trim().length > 0 && (
              <div className="mb-3">
                {searchLoading && <div className="small text-muted mb-2">Checking serviceable areas...</div>}

                {deliverableMatches.length > 0 && (
                  <div className="d-flex flex-column gap-2 mb-2">
                    {deliverableMatches.map((place, idx) => (
                      <button
                        key={`ok-${place.name}-${idx}`}
                        type="button"
                        onClick={() => handleQuickSelectHub(place)}
                        style={{
                          width: '100%',
                          border: '1.5px solid #22c55e',
                          borderRadius: 12,
                          background: '#f0fdf4',
                          padding: '10px 12px',
                          textAlign: 'left',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10,
                          cursor: 'pointer',
                        }}
                      >
                        <MapPin size={18} color="#16a34a" style={{ marginTop: 2, flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="d-flex align-items-center justify-content-between gap-2">
                            <strong style={{ fontSize: 14, color: '#14532d' }}>{place.name}</strong>
                            <span style={{ fontSize: 10.5, fontWeight: 800, padding: '2px 8px', borderRadius: 999, background: '#dcfce7', color: '#15803d', whiteSpace: 'nowrap' }}>
                              ✓ Deliverable ({place.distanceKm} km)
                            </span>
                          </div>
                          <div style={{ fontSize: 12, color: '#166534', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {place.sub}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {outsideMatches.length > 0 && (
                  <div className="d-flex flex-column gap-1 mb-2">
                    {outsideMatches.map((place, idx) => (
                      <div
                        key={`out-${place.name}-${idx}`}
                        onClick={() => handleQuickSelectHub(place)}
                        style={{
                          width: '100%',
                          border: '1px solid #fecaca',
                          borderRadius: 10,
                          background: '#fef2f2',
                          padding: '8px 10px',
                          textAlign: 'left',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 8,
                          opacity: 0.78,
                          cursor: 'not-allowed',
                        }}
                      >
                        <MapPin size={16} color="#dc2626" style={{ marginTop: 2, flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="d-flex align-items-center justify-content-between gap-2">
                            <strong style={{ fontSize: 13, color: '#7f1d1d' }}>{place.name}</strong>
                            <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 999, background: '#fee2e2', color: '#dc2626' }}>
                              Outside {radiusKm} km
                            </span>
                          </div>
                          <div style={{ fontSize: 11.5, color: '#991b1b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {place.sub}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Bottom Only Available For This Location Banner + Active Areas */}
                <div style={{
                  marginTop: 10,
                  background: '#ecfdf5',
                  border: '1.5px solid #6ee7b7',
                  borderRadius: 12,
                  padding: '10px 12px',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800, color: '#065f46', marginBottom: 6 }}>
                    <ShieldCheck size={16} color="#059669" />
                    <span>Only available for these locations ({radiusKm} km radius):</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {activeHubs.map(hub => (
                      <button
                        key={hub.name}
                        type="button"
                        onClick={() => handleQuickSelectHub(hub)}
                        style={{
                          border: '1px solid #10b981',
                          background: '#ffffff',
                          color: '#047857',
                          borderRadius: 999,
                          padding: '3px 10px',
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {hub.name}
                      </button>
                    ))}
                  </div>
                </div>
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
                    Tap <strong>Use my current location (Pin on Map)</strong>, search an area above, or tap <strong>+ Add New</strong>.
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
                              {!check.deliverable && (
                                <span style={{ fontSize: 10, fontWeight: 800, background: '#fee2e2', color: '#dc2626', padding: '1px 7px', borderRadius: 4 }}>
                                  Not deliverable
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

                <div style={{
                  marginTop: 14,
                  background: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  borderRadius: 12,
                  padding: '9px 12px',
                  fontSize: 12,
                  color: '#065f46',
                  fontWeight: 700,
                }}>
                  Only available for locations within {radiusKm} km of Singampunari ({activeHubs.map(h => h.name).join(', ')})
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default AddressPickerSheet
