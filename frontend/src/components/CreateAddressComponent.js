import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { createUserAddress, getAllAddress } from '../actions/userActions'
import { CREATE_USER_ADDRESS_RESET } from '../constants/index'
import { Home, Briefcase, MapPin, CheckCircle2, ArrowLeft } from 'lucide-react'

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
  const [pinHint, setPinHint] = useState('')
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
      setPinHint('')
      return
    }
    if (PINCODE_DIRECTORY[cleanPin]) {
      setCity(PINCODE_DIRECTORY[cleanPin].city)
      setState(PINCODE_DIRECTORY[cleanPin].state)
      setPinHint(`${PINCODE_DIRECTORY[cleanPin].area}, ${PINCODE_DIRECTORY[cleanPin].state}`)
      return
    }
    const timer = setTimeout(async () => {
      try {
        const pinHost = ['https://api', 'postalpincode', 'in'].join('.')
        const res = await fetch(`${pinHost}/pincode/${cleanPin}`)
        const json = await res.json()
        const po = json?.[0]?.PostOffice?.[0]
        if (po) {
          setCity(po.District || po.Block || city)
          setState(po.State || 'Tamil Nadu')
          setPinHint(`${po.Name}, ${po.District}`)
        } else {
          setPinHint('')
        }
      } catch {
        setPinHint('')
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

  const labelStyle = { fontSize: 12, fontWeight: 700, color: '#475569', marginBottom: 4, display: 'block' }
  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: 10,
    border: '1.5px solid #cbd5e1',
    fontSize: 14,
    fontWeight: 600,
    color: '#0f172a',
    background: '#ffffff',
    outline: 'none',
  }

  return (
    <div style={{
      background: '#ffffff',
      borderRadius: 18,
      border: '1px solid #e2e8f0',
      padding: '16px',
      boxShadow: '0 6px 20px rgba(15, 23, 42, 0.05)',
      marginBottom: 16,
    }}>
      <div className="d-flex align-items-center gap-2 pb-2 mb-3 border-bottom">
        <button
          type="button"
          onClick={toggleCreateAddress}
          style={{
            width: 34, height: 34, borderRadius: 10, border: '1px solid #e2e8f0',
            background: '#f8fafc', color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
          }}
        >
          <ArrowLeft size={17} />
        </button>
        <div>
          <h5 className="fw-bold mb-0" style={{ fontSize: 16.5, color: '#0f172a' }}>Add Delivery Address</h5>
          <small className="text-muted" style={{ fontSize: 11.5 }}>Fill contact & doorstep details</small>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger py-2 px-3 rounded-3 small fw-bold mb-3">
          {typeof error === 'string' ? error : 'Please enter a valid 10-digit mobile number and complete all fields.'}
        </div>
      )}

      {/* COMPACT SIDE-BY-SIDE 2-COLUMN GRID FORM */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label style={labelStyle}>Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Receiver name"
              style={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>Mobile (+91) *</label>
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

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 10 }}>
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
            {pinHint && <small style={{ fontSize: 10.5, color: '#059669', fontWeight: 700 }}>{pinHint}</small>}
          </div>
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
        </div>

        <div>
          <label style={labelStyle}>House No., Building, Street Name *</label>
          <input
            type="text"
            required
            value={houseNumber}
            onChange={(e) => setHouseNumber(e.target.value)}
            placeholder="e.g. No. 12, Amman Kovil Street"
            style={inputStyle}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 10 }}>
          <div>
            <label style={labelStyle}>Village / Area / Landmark *</label>
            <input
              type="text"
              required
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="Kannamangalapatti / Kalappur"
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

        <div>
          <label style={labelStyle}>Address Type</label>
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
                  <span>{item.id}</span>
                </button>
              )
            })}
          </div>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: '#334155', cursor: 'pointer', margin: '2px 0' }}>
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            style={{ width: 16, height: 16, accentColor: '#2874f0' }}
          />
          <span>Set as default delivery address</span>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="btn w-100 fw-bold text-white d-flex align-items-center justify-content-center gap-2"
          style={{
            background: '#2874f0',
            borderRadius: 11,
            padding: '11px',
            fontSize: 14.5,
          }}
        >
          <CheckCircle2 size={17} />
          <span>{loading ? 'Saving...' : 'Save Address'}</span>
        </button>
      </form>
    </div>
  )
}

export default CreateAddressComponent
