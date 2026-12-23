import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import { X, Search, Crosshair, Home, MapPin, Plus, CheckCircle2, AlertTriangle, Navigation } from 'lucide-react'
import { getAllAddress } from '../actions/userActions'
import { SINGAMPUNARI_CENTER, calculateDistanceKm, checkSingampunariServiceability } from '../utils/singampunariRadius'

const KNOWN_PLACES = [
  { name: 'Singampunari Bus Stand', sub: 'Main Road, Singampunari, Tamil Nadu 630502', pin: '630502', lat: 10.2016, lng: 78.4319 },
  { name: 'Singampunari Town', sub: 'Singampunari, Sivaganga District, Tamil Nadu 630502', pin: '630502', lat: 10.2022, lng: 78.4328 },
  { name: 'Amman Kovil Theru, Singampunari', sub: 'Singampunari, Tamil Nadu 630502', pin: '630502', lat: 10.2008, lng: 78.4305 },
  { name: 'Kannamangalapatti', sub: 'Singampunari Taluk, Tamil Nadu 630502', pin: '630502', lat: 10.2195, lng: 78.4182 },
  { name: 'A. Kalappur', sub: 'Singampunari Taluk, Tamil Nadu 630501', pin: '630501', lat: 10.1765, lng: 78.4510 },
  { name: 'S.S. Kottai', sub: 'Singampunari Taluk, Tamil Nadu 630502', pin: '630502', lat: 10.2320, lng: 78.4490 },
  { name: 'Mallakottai', sub: 'Singampunari Taluk, Tamil Nadu 630502', pin: '630502', lat: 10.1810, lng: 78.4040 },
  { name: 'Piranmalai', sub: 'Singampunari Taluk, Tamil Nadu 630501', pin: '630501', lat: 10.2440, lng: 78.4380 },
  { name: 'Tirupattur', sub: 'Sivaganga District, Tamil Nadu 630211', pin: '630211', lat: 10.1050, lng: 78.5980 },
  { name: 'Melur', sub: 'Madurai District, Tamil Nadu 625106', pin: '625106', lat: 10.0315, lng: 78.3385 },
  { name: 'Karaikudi', sub: 'Sivaganga District, Tamil Nadu 630001', pin: '630001', lat: 10.0735, lng: 78.7732 },
]

function detectNearestLocalVillage(lat, lng) {
  let closest = null
  let minKm = Infinity
  for (const place of KNOWN_PLACES) {
    const d = calculateDistanceKm(lat, lng, place.lat, place.lng)
    if (d < minKm) {
      minKm = d
      closest = place
    }
  }
  return minKm <= 3.5 ? closest : null
}

function AddressPickerSheet({ open, onClose, selectedLocation, onSelectLocation }) {
  const dispatch = useDispatch()
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const { addresses } = useSelector(state => state.getAllAddressesOfUserReducer || {})

  const [searchQuery, setSearchQuery] = useState('')
  const [liveResults, setLiveResults] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [statusError, setStatusError] = useState('')
  const [gpsInfoBanner, setGpsInfoBanner] = useState('')

  useEffect(() => {
    if (open && userInfo?.token) {
      dispatch(getAllAddress())
    }
  }, [open, dispatch, userInfo])

  useEffect(() => {
    const q = searchQuery.trim()
    if (!q) {
      setLiveResults([])
      return
    }

    const localMatches = KNOWN_PLACES.filter(p =>
      `${p.name} ${p.sub}`.toLowerCase().includes(q.toLowerCase())
    ).map(p => {
      const dist = calculateDistanceKm(SINGAMPUNARI_CENTER.lat, SINGAMPUNARI_CENTER.lng, p.lat, p.lng)
      return {
        ...p,
        deliverable: dist <= SINGAMPUNARI_CENTER.maxRadiusKm,
      }
    })

    setLiveResults(localMatches)

    const timer = setTimeout(async () => {
      if (q.length < 3) return
      setSearchLoading(true)
      try {
        const res = await fetch(`https://openstreetmap.org{encodeURIComponent(q + ' Tamil Nadu')}`)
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
              deliverable: dist <= SINGAMPUNARI_CENTER.maxRadiusKm,
            }
          })
          const merged = [...localMatches]
          remoteMapped.forEach(rm => {
            if (!merged.some(m => m.name.toLowerCase() === rm.name.toLowerCase())) {
              merged.push(rm)
            }
          })
          setLiveResults(merged.slice(0, 7))
        }
      } catch {}
      setSearchLoading(false)
    }, 350)

    return () => clearTimeout(timer)
  }, [searchQuery])

  if (!open) return null

  const savedList = Array.isArray(addresses) ? addresses : []
  const filteredAddresses = savedList.filter(a => {
    if (!searchQuery.trim()) return true
    const text = `${a.name} ${a.house_no} ${a.landmark} ${a.city} ${a.pin_code}`.toLowerCase()
    return text.includes(searchQuery.toLowerCase())
  })

  const processCoordinates = async (latitude, longitude) => {
    const serviceCheck = checkSingampunariServiceability({ lat: latitude, lng: longitude })
    const nearestLocal = detectNearestLocalVillage(latitude, longitude)

    let roadOrVillage = nearestLocal ? nearestLocal.name : ''
    let cityVal = 'Singampunari'
    let stateVal = 'Tamil Nadu'
    let pinVal = nearestLocal?.pin || '630502'

    try {
      const res = await fetch(`https://openstreetmap.org{latitude}&lon=${longitude}&zoom=18&addressdetails=1`)
      const geo = await res.json()
      const a = geo.address || {}
      const displayFirst = (geo.display_name || '').split(',')[0]?.trim()
      const detectedGranular = [a.road, a.hamlet, a.village, a.suburb, a.neighbourhood].filter(Boolean).join(', ')

      if (detectedGranular) {
        roadOrVillage = detectedGranular
      } else if (displayFirst && displayFirst.toLowerCase() !== 'singampunari') {
        roadOrVillage = displayFirst
      } else if (nearestLocal) {
        roadOrVillage = nearestLocal.name
      }

      cityVal = a.town || a.city || (nearestLocal ? nearestLocal.name : 'Singampunari')
      stateVal = a.state || 'Tamil Nadu'
      if (a.postcode && !(nearestLocal?.pin === '630501' && a.postcode === '630502')) {
        pinVal = a.postcode
      }
    } catch {}

    const draftAddress = {
      landmark: roadOrVillage || (nearestLocal ? nearestLocal.name : 'Singampunari'),
      city: cityVal,
      state: stateVal,
      pinCode: pinVal,
      lat: latitude,
      lng: longitude,
      deliverable: serviceCheck.deliverable,
      warning: serviceCheck.deliverable ? '' : serviceCheck.message,
    }

    sessionStorage.setItem('sv_gps_address_draft', JSON.stringify(draftAddress))
    setGpsInfoBanner('')
    setStatusError('')
    onClose()
    history.push('/all-addresses/?autoGps=1')
  }

  const fallbackNetworkLocation = async () => {
    try {
      const ipRes = await fetch('https://ipapi.co')
      const ipData = await ipRes.json()
      const lat = parseFloat(ipData.latitude)
      const lng = parseFloat(ipData.longitude)
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
        await processCoordinates(lat, lng)
        return true
      }
    } catch {}
    // Default to Singampunari / Kannamangalapatti area draft so user can confirm & save smoothly
    const draftAddress = {
      landmark: 'Kannamangalapatti / Singampunari',
      city: 'Singampunari',
      state: 'Tamil Nadu',
      pinCode: '630502',
      deliverable: true,
      warning: '',
    }
    sessionStorage.setItem('sv_gps_address_draft', JSON.stringify(draftAddress))
    setGpsInfoBanner('')
    setStatusError('')
    onClose()
    history.push('/all-addresses/?autoGps=1')
    return true
  }

  const handleUseCurrentLocation = () => {
    setGpsLoading(true)
    setStatusError('')
    setGpsInfoBanner('Requesting location access...')

    if (!navigator.geolocation) {
      fallbackNetworkLocation().finally(() => setGpsLoading(false))
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await processCoordinates(pos.coords.latitude, pos.coords.longitude)
        setGpsLoading(false)
      },
      async () => {
        navigator.geolocation.getCurrentPosition(
          async (pos2) => {
            await processCoordinates(pos2.coords.latitude, pos2.coords.longitude)
            setGpsLoading(false)
          },
          async () => {
            await fallbackNetworkLocation()
            setGpsLoading(false)
          },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
        )
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 15000 }
    )
  }

  const handleSelectSearchPlace = (place) => {
    const nextLoc = {
      id: `place-${place.name}`,
      tag: place.deliverable ? 'HOME' : 'UNAVAILABLE',
      title: place.name,
      subtitle: place.sub,
      lat: place.lat,
      lng: place.lng,
      deliverable: place.deliverable,
      warning: place.deliverable ? '' : 'Sorry, we do not deliver to this location yet.',
    }

    onSelectLocation(nextLoc)
    if (!place.deliverable) {
      setStatusError(nextLoc.warning)
    } else {
      setStatusError('')
      setSearchQuery('')
      onClose()
    }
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
      warning: check.deliverable ? '' : check.message,
    }

    onSelectLocation(nextLoc)
    if (!check.deliverable) {
      setStatusError(check.message)
    } else {
      setStatusError('')
      onClose()
    }
  }

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(15, 23, 42, 0.6)',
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
          maxHeight: '88vh',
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
            <h5 className="fw-bold mb-0 text-dark">Select delivery address</h5>
            <small className="text-muted">Singampunari & surrounding areas</small>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ border: 'none', background: '#f1f5f9', width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Search input */}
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
            placeholder="Search by area, street name, pin code"
            style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', fontSize: 13.5 }}
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')} style={{ border: 'none', background: 'transparent', color: '#64748b', padding: 0, cursor: 'pointer' }}>
              <X size={16} />
            </button>
          )}
        </div>

        {/* Autocomplete Suggestions (No KM text displayed) */}
        {searchQuery.trim().length > 0 && (
          <div className="mb-3">
            {searchLoading && <div className="small text-muted mb-2">Searching locations...</div>}
            {liveResults.length === 0 && !searchLoading ? (
              <div className="p-3 rounded-3 bg-light border small text-muted text-center">
                No matching places found for "{searchQuery}".
              </div>
            ) : (
              <div className="d-flex flex-column gap-1">
                {liveResults.map((place, idx) => (
                  <button
                    key={`${place.name}-${idx}`}
                    type="button"
                    onClick={() => handleSelectSearchPlace(place)}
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
                    <MapPin size={18} color={place.deliverable ? '#2874f0' : '#dc2626'} style={{ marginTop: 2, flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        <strong style={{ fontSize: 14, color: '#0f172a' }}>{place.name}</strong>
                        {!place.deliverable && (
                          <span style={{
                            fontSize: 10,
                            fontWeight: 800,
                            padding: '2px 7px',
                            borderRadius: 999,
                            background: '#fee2e2',
                            color: '#dc2626',
                            flexShrink: 0,
                          }}>
                            Not deliverable
                          </span>
                        )}
                      </div>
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

        {/* Use my current location */}
        {!searchQuery.trim() && (
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={gpsLoading}
            style={{
              width: '100%',
              border: '1.5px solid #93c5fd',
              background: '#eff6ff',
              borderRadius: 12,
              padding: '12px 14px',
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
                {gpsLoading ? 'Requesting location permission...' : 'Use my current location'}
              </div>
              <div style={{ fontSize: 11.5, color: '#334155' }}>
                Allow access to location
              </div>
            </div>
          </button>
        )}

        {gpsInfoBanner && (
          <div className="alert alert-info py-2 px-3 rounded-3 small fw-bold d-flex align-items-center gap-2 mb-2">
            <Navigation size={15} />
            <span>{gpsInfoBanner}</span>
          </div>
        )}

        {statusError && (
          <div className="alert alert-danger py-2 px-3 rounded-3 small fw-bold d-flex align-items-start gap-2 mb-3">
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{statusError}</span>
          </div>
        )}

        {/* Saved addresses */}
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

            {filteredAddresses.length === 0 ? (
              <div className="p-3 rounded-3 border bg-light text-center small text-muted">
                No saved addresses yet. Tap <strong>Use my current location</strong> or <strong>+ Add New</strong>.
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {filteredAddresses.map(addr => {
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
          </>
        )}
      </div>
    </div>
  )
}

export default AddressPickerSheet
