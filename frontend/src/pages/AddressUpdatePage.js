import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useHistory, useParams } from 'react-router-dom'
import { getSingleAddress, updateUserAddress, checkTokenValidation, logout } from '../actions/userActions'
import { UPDATE_USER_ADDRESS_RESET } from '../constants/index'
import { Home, Briefcase, MapPin, CheckCircle2, ArrowLeft } from 'lucide-react'

function AddressUpdatePage() {
  const { id } = useParams()
  const history = useHistory()
  const dispatch = useDispatch()

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const { address } = useSelector(state => state.getSingleAddressReducer || {})
  const { success: addressUpdateSuccess, loading, error } = useSelector(state => state.updateUserAddressReducer || {})
  const { error: tokenError } = useSelector(state => state.checkTokenValidationReducer || {})

  const [name, setName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [pinCode, setPinCode] = useState('')
  const [houseNumber, setHouseNumber] = useState('')
  const [landmark, setLandmark] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [addrTag, setAddrTag] = useState('Home')
  const [isDefault, setIsDefault] = useState(false)

  useEffect(() => {
    if (!userInfo) {
      history.push('/login')
    } else {
      dispatch(checkTokenValidation())
      dispatch(getSingleAddress(id))
    }
  }, [dispatch, history, userInfo, id])

  useEffect(() => {
    if (tokenError === 'Request failed with status code 401') {
      dispatch(logout())
      history.push('/login')
    }
  }, [tokenError, dispatch, history])

  useEffect(() => {
    if (address && address.id) {
      setName(address.name || '')
      setPhoneNumber(String(address.phone_number || '').slice(-10))
      setPinCode(String(address.pin_code || ''))
      setHouseNumber(address.house_no || '')
      const rawLm = String(address.landmark || '')
      if (rawLm.startsWith('[Work]')) {
        setAddrTag('Work')
        setLandmark(rawLm.replace('[Work]', '').trim())
      } else if (rawLm.startsWith('[Other]')) {
        setAddrTag('Other')
        setLandmark(rawLm.replace('[Other]', '').trim())
      } else {
        setAddrTag('Home')
        setLandmark(rawLm.replace('[Home]', '').trim())
      }
      setCity(address.city || '')
      setState(address.state || '')
      setIsDefault(Boolean(address.is_default))
    }
  }, [address])

  useEffect(() => {
    if (addressUpdateSuccess) {
      const fullSub = [houseNumber, landmark, city, state, pinCode].filter(Boolean).join(', ')
      localStorage.setItem('sv_delivery_area', fullSub)
      dispatch({ type: UPDATE_USER_ADDRESS_RESET })
      history.push('/all-addresses/')
    }
  }, [addressUpdateSuccess, dispatch, history, houseNumber, landmark, city, state, pinCode])

  const handleSubmit = (e) => {
    e.preventDefault()
    const cleanPhone = phoneNumber.replace(/\D/g, '').slice(-10)
    dispatch(updateUserAddress(id, {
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

  const labelStyle = {
    fontSize: 12,
    fontWeight: 700,
    color: '#334155',
    marginBottom: 5,
    display: 'block',
    lineHeight: '16px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  }

  const inputStyle = {
    width: '100%',
    height: 44,
    boxSizing: 'border-box',
    padding: '0 12px',
    borderRadius: 11,
    border: '1.5px solid #cbd5e1',
    fontSize: 14,
    fontWeight: 600,
    color: '#0f172a',
    background: '#ffffff',
    outline: 'none', WebkitAppearance: 'none', appearance: 'none', boxShadow: 'none',
    display: 'block',
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', padding: '64px 14px 90px 14px', fontFamily: 'system-ui, -apple-system, sans-serif', boxSizing: 'border-box' }}>
      <div style={{ maxWidth: 640, margin: '0 auto', width: '100%' }}>
        <div style={{
          background: '#ffffff',
          borderRadius: 18,
          border: '1px solid #e2e8f0',
          padding: '68px 14px 90px 14px',
          boxShadow: '0 6px 20px rgba(15, 23, 42, 0.05)',
          boxSizing: 'border-box',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 12, marginBottom: 14, borderBottom: '1px solid #e2e8f0', paddingRight: 44 }}>
            <button
              type="button"
              onClick={() => history.goBack()}
              style={{
                width: 36, height: 36, borderRadius: 10, border: '1px solid #e2e8f0',
                background: '#f8fafc', color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0,
              }}
            >
              <ArrowLeft size={17} />
            </button>
            <div style={{ minWidth: 0 }}>
              <h5 className="fw-bold mb-0" style={{ fontSize: 16.5, color: '#0f172a', lineHeight: 1.2, whiteSpace: 'nowrap' }}>Edit Delivery Address</h5>
              <small className="text-muted d-block" style={{ fontSize: 11.5 }}>Update saved contact & doorstep details</small>
            </div>
          </div>

          {error && (
            <div className="alert alert-danger py-2 px-3 rounded-3 small fw-bold mb-3">
              {typeof error === 'string' ? error : 'Could not update address. Check mobile number & PIN.'}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              <div>
                <label style={labelStyle}>Full Name *</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Mobile (+91) *</label>
                <input type="tel" required maxLength={10} value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} style={inputStyle} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              <div>
                <label style={labelStyle}>PIN Code *</label>
                <input type="text" required maxLength={6} value={pinCode} onChange={(e) => setPinCode(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Town / City *</label>
                <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} style={inputStyle} />
              </div>
            </div>

            <div>
              <label style={labelStyle}>House No., Building, Street Name *</label>
              <input type="text" required value={houseNumber} onChange={(e) => setHouseNumber(e.target.value)} style={inputStyle} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              <div>
                <label style={labelStyle}>Village / Landmark *</label>
                <input type="text" required value={landmark} onChange={(e) => setLandmark(e.target.value)} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>State *</label>
                <input type="text" required value={state} onChange={(e) => setState(e.target.value)} style={inputStyle} />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Address Type</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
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
                        height: 40,
                        borderRadius: 10,
                        border: active ? '1.5px solid #2874f0' : '1.5px solid #cbd5e1',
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

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#334155', cursor: 'pointer', margin: '2px 0' }}>
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: '#2874f0', flexShrink: 0 }}
              />
              <span>Set as default delivery address</span>
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10, marginTop: 2 }}>
              <button
                type="submit"
                disabled={loading}
                className="btn fw-bold text-white d-flex align-items-center justify-content-center gap-2"
                style={{ height: 46, background: '#2874f0', borderRadius: 11, fontSize: 14.5 }}
              >
                <CheckCircle2 size={17} />
                <span>{loading ? 'Saving...' : 'Save Changes'}</span>
              </button>
              <button
                type="button"
                onClick={() => history.goBack()}
                className="btn btn-light border fw-bold"
                style={{ height: 46, borderRadius: 11, fontSize: 13.5 }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default AddressUpdatePage
