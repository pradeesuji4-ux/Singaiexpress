import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { createUserAddress, getAllAddress } from '../actions/userActions'
import { CREATE_USER_ADDRESS_RESET } from '../constants/index'
import { MapPin, User, Phone, Home, Briefcase, Hash, Building2, CheckCircle2, ArrowLeft } from 'lucide-react'

const PINCODE_DIRECTORY = {
  '630501': { city: 'Sivaganga', state: 'Tamil Nadu', area: 'A. Kalappur' },
  '630502': { city: 'Singampunari', state: 'Tamil Nadu', area: 'Singampunari' },
}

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
  const [pinLookupStatus, setPinLookupStatus] = useState('')
  const [houseNumber, setHouseNumber] = useState('')
  const [landmark, setLandmark] = useState(initialDraft?.landmark || '')
  const [city, setCity] = useState(initialDraft?.city || 'Singampunari')
  const [state, setState] = useState(initialDraft?.state || 'Tamil Nadu')
  const [addrTag, setAddrTag] = useState('Home')
  const [isDefault, setIsDefault] = useState(true)
  const [pinnedCoords] = useState(
    initialDraft?.lat && initialDraft?.lng ? { lat: initialDraft.lat, lng: initialDraft.lng } : null
  )

  useEffect(() => {
    if (initialDraft) {
      sessionStorage.removeItem('sv_gps_address_draft')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const cleanPin = pinCode.replace(/\D/g, '')
    if (cleanPin.length !== 6) {
      setPinLookupStatus('')
      return
    }
    if (PINCODE_DIRECTORY[cleanPin]) {
      setCity(PINCODE_DIRECTORY[cleanPin].city)
      setState(PINCODE_DIRECTORY[cleanPin].state)
      setPinLookupStatus(`✓ ${PINCODE_DIRECTORY[cleanPin].area}, ${PINCODE_DIRECTORY[cleanPin].state}`)
      return
    }
    setPinLookupStatus('Looking up PIN code...')
    const timer = setTimeout(async () => {
      try {
        const pinHost = ['https://api', 'postalpincode', 'in'].join('.')
        const res = await fetch(`${pinHost}/pincode/${cleanPin}`)
        const json = await res.json()
        const po = json?.[0]?.PostOffice?.[0]
        if (po) {
          setCity(po.District || po.Block || city)
          setState(po.State || 'Tamil Nadu')
          setPinLookupStatus(`✓ ${po.Name}, ${po.District}`)
        } else {
          setPinLookupStatus('')
        }
      } catch {
        setPinLookupStatus('')
      }
    }, 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinCode])

  useEffect(() => {
    if (success) {
      const fullTitle = `${houseNumber ? `${houseNumber}, ` : ''}${landmark || city}`
      const fullSub = [houseNumber, landmark, city, state, pinCode].filter(Boolean).join(', ')
      localStorage.setItem('sv_delivery_area', fullSub)
      localStorage.setItem('sv_selected_loc_v1', JSON.stringify({
        id: 'saved-latest',
        tag: addrTag.toUpperCase(),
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
      dispatch(getAllAddress())
      if (typeof toggleCreateAddress === 'function') {
        toggleCreateAddress()
      }
    }
  }, [success, dispatch, toggleCreateAddress, houseNumber, landmark, city, state, pinCode, addrTag, pinnedCoords])

  const handleSubmit = (e) => {
    e.preventDefault()
    const cleanPhone = phoneNumber.replace(/\D/g, '').slice(-10)
    dispatch(createUserAddress({
      name: name.trim(),
      phone_number: cleanPhone,
      pin_code: pinCode.trim(),
      house_no: houseNumber.trim(),
      landmark: `[${addrTag}] ${landmark || city}`.trim(),
      city: city.trim(),
      state: state.trim(),
      is_default: isDefault,
    }))
  }

  const sectionTitleStyle = { fontSize: 13.5, fontWeight: 800, color: '#1e1b4b', marginBottom: 10, marginTop: 4 }
  const labelStyle = { fontSize: 12.5, fontWeight: 700, color: '#334155', marginBottom: 6, display: 'block' }
  const fieldBoxStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    background: '#ffffff',
    border: '1.5px solid #e2e8f0',
    borderRadius: 12,
    padding: '11px 14px',
  }
  const rawInputStyle = {
    border: 'none',
    outline: 'none',
    width: '100%',
    fontSize: 14.5,
    fontWeight: 600,
    color: '#0f172a',
    background: 'transparent',
  }

  return (
    <div style={{
      background: '#ffffff',
      borderRadius: 20,
      border: '1px solid #e2e8f0',
      padding: '18px 16px 22px',
      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.05)',
      marginBottom: 18,
    }}>
      <div className="d-flex align-items-center gap-3 pb-3 mb-3 border-bottom">
        <button
          type="button"
          onClick={toggleCreateAddress}
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            border: 'none',
            background: '#f3e8ff',
            color: '#6d28d9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h4 className="fw-bold mb-0" style={{ fontSize: 19, color: '#0f172a' }}>Add delivery address</h4>
          <small style={{ color: '#64748b', fontSize: 12.5 }}>Save your doorstep details for fast delivery</small>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger py-2 px-3 rounded-3 small fw-bold mb-3">
          {typeof error === 'string' ? error : 'Please enter a valid 10-digit mobile number and complete all fields.'}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <div style={sectionTitleStyle}>Contact details</div>

          <div className="mb-3">
            <label style={labelStyle}>Full name</label>
            <div style={fieldBoxStyle}>
              <User size={18} color="#94a3b8" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter full name"
                style={rawInputStyle}
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Mobile number</label>
            <div style={fieldBoxStyle}>
              <Phone size={18} color="#94a3b8" />
              <span style={{ fontSize: 14, fontWeight: 700, color: '#64748b', borderRight: '1px solid #e2e8f0', paddingRight: 10 }}>
                +91
              </span>
              <input
                type="tel"
                required
                maxLength={10}
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="Enter 10-digit mobile number"
                style={rawInputStyle}
              />
            </div>
          </div>
        </div>

        <div>
          <div style={sectionTitleStyle}>Delivery address</div>

          <div className="mb-3">
            <label style={labelStyle}>PIN code</label>
            <div style={fieldBoxStyle}>
              <Hash size={18} color="#94a3b8" />
              <input
                type="text"
                required
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="630502"
                style={rawInputStyle}
              />
            </div>
            {pinLookupStatus && (
              <small style={{ color: '#6d28d9', fontSize: 11.5, fontWeight: 600, display: 'block', marginTop: 4 }}>
                {pinLookupStatus}
              </small>
            )}
          </div>

          <div className="mb-3">
            <label style={labelStyle}>House / Flat / Street</label>
            <div style={fieldBoxStyle}>
              <MapPin size={18} color="#94a3b8" />
              <input
                type="text"
                required
                value={houseNumber}
                onChange={(e) => setHouseNumber(e.target.value)}
                placeholder="e.g. Amman Kovil street, No. 12"
                style={rawInputStyle}
              />
            </div>
          </div>

          <div className="mb-3">
            <label style={labelStyle}>Village / Area / Landmark</label>
            <div style={fieldBoxStyle}>
              <Building2 size={18} color="#94a3b8" />
              <input
                type="text"
                required
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g. Kannamangalapatti, A. Kalappur"
                style={rawInputStyle}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={labelStyle}>City / District</label>
              <div style={fieldBoxStyle}>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Singampunari"
                  style={rawInputStyle}
                />
              </div>
            </div>
            <div>
              <label style={labelStyle}>State</label>
              <div style={fieldBoxStyle}>
                <input
                  type="text"
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="Tamil Nadu"
                  style={rawInputStyle}
                />
              </div>
            </div>
          </div>
        </div>

        <div>
          <label style={labelStyle}>Address type</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { id: 'Home', icon: Home },
              { id: 'Work', icon: Briefcase },
              { id: 'Other', icon: MapPin },
            ].map(item => {
              const Icon = item.icon
              const active = addrTag === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAddrTag(item.id)}
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    borderRadius: 12,
                    border: active ? '1.5px solid #7c3aed' : '1.5px solid #e2e8f0',
                    background: active ? '#f5f3ff' : '#ffffff',
                    color: active ? '#6d28d9' : '#475569',
                    fontSize: 13,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={15} />
                  <span>{item.id}</span>
                </button>
              )
            })}
          </div>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            style={{ width: 17, height: 17, accentColor: '#7c3aed' }}
          />
          <span>Set as default delivery address</span>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="btn w-100 fw-bold text-white d-flex align-items-center justify-content-center gap-2"
          style={{
            background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
            borderRadius: 14,
            padding: '13px',
            fontSize: 15,
            boxShadow: '0 8px 20px rgba(109, 40, 217, 0.28)',
          }}
        >
          <CheckCircle2 size={18} />
          <span>{loading ? 'Saving address...' : 'Save address'}</span>
        </button>
      </form>
    </div>
  )
}

export default CreateAddressComponent
