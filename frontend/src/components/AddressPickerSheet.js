import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { X, Search, Crosshair, Home, Plus, CheckCircle2, AlertTriangle, Navigation } from 'lucide-react'
import { getAllAddress } from '../actions/userActions'
import { checkSingampunariServiceability } from '../utils/singampunariRadius'

function AddressPickerSheet({ open, onClose, selectedLocation, onSelectLocation }) {
  const dispatch = useDispatch()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const { addresses } = useSelector(state => state.getAllAddressesOfUserReducer || {})

  const [searchQuery, setSearchQuery] = useState('')
  const [gpsLoading, setGpsLoading] = useState(false)
  const [statusError, setStatusError] = useState('')
  const [gpsInfoBanner, setGpsInfoBanner] = useState('')

  useEffect(() => {
    if (open && userInfo?.token) {
      dispatch(getAllAddress())
    }
  }, [open, dispatch, userInfo])

  if (!open) return null

  const savedList = Array.isArray(addresses) ? addresses : []
  const filteredAddresses = savedList.filter(a => {
    if (!searchQuery.trim()) return true
    const text = `${a.name} ${a.house_no} ${a.landmark} ${a.city} ${a.pin_code}`.toLowerCase()
    return text.includes(searchQuery.toLowerCase())
  })

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setStatusError('GPS Location is not supported on this browser.')
      return
    }
    setGpsLoading(true)
    setStatusError('')
    setGpsInfoBanner('Please make sure your phone GPS / Location is turned ON...')

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords
          const serviceCheck = checkSingampunariServiceability({ lat: latitude, lng: longitude })

          let exactTitle = `GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`
          let exactSubtitle = `${serviceCheck.distanceKm} km from Singampunari Royal Mobiles`

          try {
            const res = await fetch(`https://openstreetmap.org{latitude}&lon=${longitude}&zoom=18&addressdetails=1`)
            const geo = await res.json()
            const a = geo.address || {}
            // Pick most granular village / hamlet / street name (e.g. A. Kalappur, Kannamangalapatti, Amman Kovil Theru)
            const localPlace = a.hamlet || a.village || a.suburb || a.neighbourhood || a.road || a.town || a.city || 'Singampunari'
            const parentTown = (a.town && a.town !== localPlace) ? a.town : (a.county || 'Singampunari')
            const pin = a.postcode || '630502'

            exactTitle = `${localPlace}, ${parentTown}`
            exactSubtitle = `${[a.road, localPlace, parentTown, pin].filter(Boolean).join(', ')} (${serviceCheck.distanceKm} km from Royal Mobiles)`
          } catch {}

          const nextLoc = {
            id: 'gps-live',
            tag: 'LIVE GPS',
            title: exactTitle,
            subtitle: exactSubtitle,
            lat: latitude,
            lng: longitude,
            deliverable: serviceCheck.deliverable,
            distanceKm: serviceCheck.distanceKm,
            warning: serviceCheck.deliverable ? '' : serviceCheck.message,
          }

          onSelectLocation(nextLoc)
          setGpsInfoBanner('')

          if (!serviceCheck.deliverable) {
            setStatusError(serviceCheck.message)
          } else {
            onClose()
          }
        } finally {
          setGpsLoading(false)
        }
      },
      (err) => {
        setGpsLoading(false)
        setGpsInfoBanner('')
        if (err.code === 1) {
          setStatusError('Location permission denied! Please turn ON Phone Location (GPS) and allow permission in browser settings.')
        } else {
          setStatusError('Unable to fetch GPS signal. Please turn ON your phone Location (GPS) and try again.')
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    )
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
      distanceKm: check.distanceKm,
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
          maxHeight: '86vh',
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
            <small className="text-muted">Delivery available within 5 km of Singampunari Royal Mobiles</small>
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
          border: '1px solid #cbd5e1',
          borderRadius: 12,
          padding: '9px 12px',
          background: '#f8fafc',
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
        </div>

        {/* Turn ON GPS & Use My Current Location */}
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
              {gpsLoading ? 'Fetching Exact GPS Location...' : 'Use my current location (Turn ON GPS)'}
            </div>
            <div style={{ fontSize: 11.5, color: '#334155' }}>
              Detects exact village/street & checks 5 km radius from Singampunari Royal Mobiles
            </div>
          </div>
        </button>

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
                          Outside 5 km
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
      </div>
    </div>
  )
}

export default AddressPickerSheet
