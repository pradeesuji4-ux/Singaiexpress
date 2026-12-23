import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { createUserAddress } from '../actions/userActions'
import { CREATE_USER_ADDRESS_RESET } from '../constants/index'
import { MapPin, User, Phone, Home, Briefcase, Navigation, CheckCircle2, ArrowLeft } from 'lucide-react'

function CreateAddressComponent({ toggleCreateAddress }) {
  const dispatch = useDispatch()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const { success, loading, error } = useSelector(state => state.createUserAddressReducer || {})

  const readDraft = () => {
    try {
      const raw = sessionStorage.getItem('sv_gps_address_draft')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }

  const initialDraft = readDraft()

  const [name, setName] = useState(userInfo?.username || '')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [pinCode, setPinCode] = useState(initialDraft?.pinCode ? String(initialDraft.pinCode) : '630502')
  const [houseNumber, setHouseNumber] = useState('')
  const [landmark, setLandmark] = useState(initialDraft?.landmark || '')
  const [city, setCity] = useState(initialDraft?.city || 'Singampunari')
  const [state, setState] = useState(initialDraft?.state || 'Tamil Nadu')
  const [addrLabel, setAddrLabel] = useState('Home')
  const [isDefault, setIsDefault] = useState(true)
  const [pinnedCoords, setPinnedCoords] = useState(
    initialDraft?.lat && initialDraft?.lng ? { lat: initialDraft.lat, lng: initialDraft.lng } : null
  )

  useEffect(() => {
    if (initialDraft) {
      sessionStorage.removeItem('sv_gps_address_draft')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (success) {
      const fullTitle = `${houseNumber ? `${houseNumber}, ` : ''}${landmark || city}`
      const fullSub = [houseNumber, landmark, city, state, pinCode].filter(Boolean).join(', ')
      localStorage.setItem('sv_delivery_area', fullSub)
      localStorage.setItem('sv_selected_loc_v1', JSON.stringify({
        id: 'saved-new',
        tag: addrLabel.toUpperCase(),
        title: fullTitle,
        subtitle: fullSub,
        lat: pinnedCoords?.lat,
        lng: pinnedCoords?.lng,
        deliverable: true,
      }))
      if (pinnedCoords?.lat && pinnedCoords?.lng) {
        localStorage.setItem('sv_last_exact_gps', JSON.stringify({
          lat: pinnedCoords.lat,
          lng: pinnedCoords.lng,
          label: fullSub,
        }))
      }
      dispatch({ type: CREATE_USER_ADDRESS_RESET })
      if (typeof toggleCreateAddress === 'function') {
        toggleCreateAddress()
      }
    }
  }, [success, dispatch, toggleCreateAddress, houseNumber, landmark, city, state, pinCode, addrLabel, pinnedCoords])

  const handleSubmit = (e) => {
    e.preventDefault()
    const cleanPhone = phoneNumber.replace(/\D/g, '').slice(-10)
    const landmarkWithTag = `[${addrLabel}] ${landmark || city}`.trim()

    dispatch(createUserAddress({
      name: name.trim(),
      phone_number: cleanPhone,
      pin_code: pinCode.trim(),
      house_no: houseNumber.trim(),
      landmark: landmarkWithTag,
      city: city.trim(),
      state: state.trim(),
      is_default: isDefault,
    }))
  }

  const labelStyle = { fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 4, display: 'block' }
  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 10,
    border: '1.5px solid #cbd5e1',
    fontSize: 14,
    color: '#0f172a',
    background: '#ffffff',
    outline: 'none',
  }

  return (
    <div style={{
      background: '#ffffff',
      borderRadius: 18,
      border: '1px solid #e2e8f0',
      padding: '18px 16px',
      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
      marginBottom: 20,
    }}>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            onClick={toggleCreateAddress}
            style={{ width: 32, height: 32, borderRadius: 9, border: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h5 className="fw-bold mb-0 text-dark" style={{ fontSize: 16.5 }}>Add Delivery Address</h5>
            <small className="text-muted">Complete your doorstep details below</small>
          </div>
        </div>
      </div>

      {/* Auto-Detected Location Banner */}
      {landmark && (
        <div style={{
          background: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: 12,
          padding: '10px 12px',
          marginBottom: 14,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}>
          <Navigation size={18} color="#2874f0" style={{ flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1d4ed8' }}>
              Pinned Location: {landmark} ({pinCode})
            </div>
            <div style={{ fontSize: 11, color: '#475569' }}>
              {city}, {state} · Exact Google Maps delivery pin attached
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-danger py-2 px-3 rounded-3 small fw-bold mb-3">
          {typeof error === 'string' ? error : 'Please check all fields and enter a valid 10-digit mobile number.'}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Contact Details */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label style={labelStyle}><User size={13} className="me-1 text-primary" />Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter receiver name"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}><Phone size={13} className="me-1 text-primary" />Mobile Number *</label>
            <input
              type="tel"
              required
              maxLength={10}
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="10-digit mobile"
              style={inputStyle}
            />
          </div>
        </div>

        {/* House No + Pincode */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 10 }}>
          <div>
            <label style={labelStyle}><Home size={13} className="me-1 text-primary" />House / Door No. *</label>
            <input
              type="text"
              required
              value={houseNumber}
              onChange={(e) => setHouseNumber(e.target.value)}
              placeholder="e.g. No. 12, North Street"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>PIN Code *</label>
            <input
              type="text"
              required
              maxLength={6}
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
              placeholder="630502"
              style={inputStyle}
            />
          </div>
        </div>

        {/* Auto-Filled Street / Village / Landmark */}
        <div>
          <label style={labelStyle}><MapPin size={13} className="me-1 text-primary" />Village / Street / Landmark *</label>
          <input
            type="text"
            required
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            placeholder="e.g. Kannamangalapatti, A. Kalappur, Bus Stand"
            style={inputStyle}
          />
        </div>

        {/* Auto-Filled City & State */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label style={labelStyle}>Town / City *</label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Singampunari"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>State *</label>
            <input
              type="text"
              required
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="Tamil Nadu"
              style={inputStyle}
            />
          </div>
        </div>

        {/* Address Type Chips (Home / Work / Other) */}
        <div>
          <label style={labelStyle}>Save Address As</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { id: 'Home', icon: Home },
              { id: 'Work', icon: Briefcase },
              { id: 'Other', icon: MapPin },
            ].map(t => {
              const Icon = t.icon
              const active = addrLabel === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAddrLabel(t.id)}
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    borderRadius: 10,
                    border: active ? '1.5px solid #2874f0' : '1px solid #cbd5e1',
                    background: active ? '#eff6ff' : '#f8fafc',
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
                  <Icon size={14} />
                  <span>{t.id}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Default checkbox */}
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#334155', cursor: 'pointer', margin: '2px 0' }}>
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            style={{ width: 16, height: 16, accentColor: '#2874f0' }}
          />
          <span>Make this my default delivery address</span>
        </label>

        {/* Save & Cancel */}
        <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
          <button
            type="submit"
            disabled={loading}
            className="btn fw-bold text-white flex-fill d-flex align-items-center justify-content-center gap-2"
            style={{
              background: 'linear-gradient(135deg, #2874f0, #1d4ed8)',
              borderRadius: 11,
              padding: '11px',
              fontSize: 14.5,
              boxShadow: '0 6px 16px rgba(40, 116, 240, 0.3)',
            }}
          >
            <CheckCircle2 size={17} />
            <span>{loading ? 'Saving Address...' : 'Save Address & Continue'}</span>
          </button>

          <button
            type="button"
            onClick={toggleCreateAddress}
            className="btn btn-light border fw-bold px-3"
            style={{ borderRadius: 11 }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

export default CreateAddressComponent
