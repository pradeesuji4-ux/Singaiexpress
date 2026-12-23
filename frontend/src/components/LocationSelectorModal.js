import React, { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { X, Search, Crosshair, Home, MapPin, Plus } from 'lucide-react'
import { getAllAddress } from '../actions/userActions'
import { SINGAMPUNARI_CENTER, checkSingampunariServiceability } from '../utils/singampunariRadius'
import InteractiveMapPicker from './InteractiveMapPicker'

function LocationSelectorModal({ open, onClose, onSelectLocation }) {
  const dispatch = useDispatch()
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const { addresses } = useSelector(state => state.getAllAddressesOfUserReducer || {})

  const [view, setView] = useState('list') // 'list' | 'map'
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedId, setSelectedId] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sv_selected_loc_v1') || '{}')?.id || '' } catch { return '' }
  })

  useEffect(() => {
    if (open) {
      setView('list')
      setSearchQuery('')
      if (userInfo) {
        dispatch(getAllAddress())
      }
    }
  }, [open, userInfo, dispatch])

  if (!open) return null

  const savedList = Array.isArray(addresses) ? addresses : []

  const handleChooseSaved = (addr) => {
    const fullSub = [addr.house_no, addr.landmark, addr.city, addr.state, addr.pin_code].filter(Boolean).join(', ')
    const payload = {
      id: addr.id,
      tag: 'HOME',
      title: addr.name || addr.city,
      subtitle: fullSub,
      deliverable: true,
    }
    setSelectedId(addr.id)
    localStorage.setItem('sv_delivery_area', fullSub)
    localStorage.setItem('sv_selected_loc_v1', JSON.stringify(payload))
    if (typeof onSelectLocation === 'function') onSelectLocation(payload)
    onClose()
  }

  const handleConfirmMapLocation = (pinData) => {
    const check = checkSingampunariServiceability({ lat: pinData.lat, lng: pinData.lng })
    if (!check.deliverable) return

    sessionStorage.setItem('sv_gps_address_draft', JSON.stringify({
      landmark: pinData.landmark,
      city: pinData.city,
      state: pinData.state,
      pinCode: pinData.pinCode,
      lat: pinData.lat,
      lng: pinData.lng,
    }))
    localStorage.setItem('sv_last_exact_gps', JSON.stringify({
      lat: pinData.lat,
      lng: pinData.lng,
      label: `${pinData.landmark}, ${pinData.city}`,
    }))
    onClose()
    history.push(userInfo ? '/all-addresses/?autoGps=1' : '/login')
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: 'rgba(15, 23, 42, 0.5)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 540,
          maxHeight: '92vh',
          overflowY: 'auto',
          background: '#ffffff',
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          padding: '14px 16px 24px',
          boxShadow: '0 -10px 30px rgba(15, 23, 42, 0.2)',
        }}
      >
        <div style={{ width: 38, height: 4, borderRadius: 999, background: '#cbd5e1', margin: '0 auto 12px' }} />

        {view === 'map' ? (
          <InteractiveMapPicker
            initialLat={SINGAMPUNARI_CENTER.lat}
            initialLng={SINGAMPUNARI_CENTER.lng}
            initialSearch={searchQuery}
            onBack={() => setView('list')}
            onConfirmPin={handleConfirmMapLocation}
          />
        ) : (
          <div>
            {/* Screen 1 Header: Select delivery address + X */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <h5 className="fw-bold mb-0" style={{ fontSize: 17.5, color: '#0f172a' }}>Select delivery address</h5>
              <button
                type="button"
                onClick={onClose}
                style={{ border: 'none', background: 'transparent', padding: 4, color: '#475569', cursor: 'pointer' }}
              >
                <X size={21} />
              </button>
            </div>

            {/* Search Input -> Opens Screen 2 Map Search */}
            <div
              onClick={() => setView('map')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                border: '1px solid #cbd5e1',
                borderRadius: 12,
                padding: '11px 14px',
                background: '#ffffff',
                marginBottom: 14,
                cursor: 'pointer',
              }}
            >
              <Search size={18} color="#64748b" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setView('map')
                }}
                placeholder="Search by area, street name, pin code"
                style={{ border: 'none', outline: 'none', width: '100%', fontSize: 14, color: '#0f172a', background: 'transparent' }}
              />
            </div>

            {/* Use my current location -> Opens Screen 2 Map */}
            <button
              type="button"
              onClick={() => setView('map')}
              style={{
                width: '100%',
                border: 'none',
                background: 'transparent',
                padding: '6px 2px 14px',
                borderBottom: '1px solid #f1f5f9',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                textAlign: 'left',
                cursor: 'pointer',
                marginBottom: 14,
              }}
            >
              <Crosshair size={21} color="#2874f0" />
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#2874f0' }}>Use my current location</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>Allow access to location (Within 5 km of Singampunari)</div>
              </div>
            </button>

            {/* Saved addresses + + Add New */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <strong style={{ fontSize: 14.5, color: '#0f172a' }}>Saved addresses</strong>
              <button
                type="button"
                onClick={() => setView('map')}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#2874f0',
                  fontSize: 14,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  cursor: 'pointer',
                }}
              >
                <Plus size={16} /> Add New
              </button>
            </div>

            {savedList.length === 0 ? (
              <div className="text-center py-4 text-muted small">
                No saved addresses yet. Tap <strong>Use my current location</strong> or <strong>+ Add New</strong> above.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {savedList.map(addr => {
                  const fullSub = [addr.house_no, addr.landmark, addr.city, addr.state, addr.pin_code].filter(Boolean).join(', ')
                  const isSel = selectedId === addr.id || addr.is_default
                  return (
                    <div
                      key={addr.id}
                      onClick={() => handleChooseSaved(addr)}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        padding: '8px 4px',
                        borderBottom: '1px solid #f1f5f9',
                        cursor: 'pointer',
                      }}
                    >
                      {addr.is_default ? <Home size={18} color="#334155" style={{ marginTop: 2, flexShrink: 0 }} /> : <MapPin size={18} color="#334155" style={{ marginTop: 2, flexShrink: 0 }} />}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: 14.5, color: '#0f172a' }}>{addr.name}</strong>
                          {isSel && (
                            <span style={{
                              background: '#eff6ff',
                              color: '#2874f0',
                              fontSize: 11,
                              fontWeight: 700,
                              padding: '1px 8px',
                              borderRadius: 6,
                            }}>
                              Selected
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }} className="text-truncate">
                          {fullSub}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default LocationSelectorModal
