import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { createUserAddress, getAllAddress } from '../actions/userActions'
import { CREATE_USER_ADDRESS_RESET } from '../constants/index'
import { MapPin, User, Phone, Home, Briefcase, Hash, Building2, CheckCircle2, ArrowLeft, Crosshair, Sparkles } from 'lucide-react'
import { calculateDistanceKm } from '../utils/singampunariRadius'

const PINCODE_DIRECTORY = {
  '630501': { city: 'Sivaganga', state: 'Tamil Nadu', area: 'A. Kalappur' },
  '630502': { city: 'Singampunari', state: 'Tamil Nadu', area: 'Singampunari' },
}

const LOCAL_HUBS = [
  { name: 'Singampunari Bus Stand', city: 'Singampunari', pin: '630502', lat: 10.2016, lng: 78.4319 },
  { name: 'Kannamangalapatti', city: 'Singampunari', pin: '630502', lat: 10.2195, lng: 78.4182 },
  { name: 'A. Kalappur', city: 'Sivaganga', pin: '630501', lat: 10.1765, lng: 78.4510 },
  { name: 'S.S. Kottai', city: 'Singampunari', pin: '630502', lat: 10.2320, lng: 78.4490 },
  { name: 'Mallakottai', city: 'Singampunari', pin: '630502', lat: 10.1810, lng: 78.4040 },
]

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
  const [gpsDetecting, setGpsDetecting] = useState(false)
  const [gpsFeedback, setGpsFeedback] = useState(
    initialDraft?.landmark ? `✓ Pinned: ${initialDraft.landmark} (${initialDraft.pinCode || '630502'})` : ''
  )
  const [pinnedCoords, setPinnedCoords] = useState(
    initialDraft?.lat && initialDraft?.lng ? { lat: initialDraft.lat, lng: initialDraft.lng } : null
  )

  useEffect(() => {
    if (initialDraft) {
      sessionStorage.removeItem('sv_gps_address_draft')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleFillCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGpsFeedback('GPS is not supported on this browser.')
      return
    }
    setGpsDetecting(true)
    setGpsFeedback('Detecting your exact current location...')

    const processGps = async (pos) => {
      const { latitude, longitude } = pos.coords
      setPinnedCoords({ lat: latitude, lng: longitude })

      let bestHub = null
      let minD = Infinity
      for (const h of LOCAL_HUBS) {
        const d = calculateDistanceKm(latitude, longitude, h.lat, h.lng)
        if (d < minD) { minD = d; bestHub = h }
      }
      const nearHub = minD <= 3.5 ? bestHub : null

      let streetVal = nearHub ? nearHub.name : ''
      let areaVal = nearHub ? nearHub.name : 'Singampunari'
      let cityVal = nearHub ? nearHub.city : 'Singampunari'
      let stateVal = 'Tamil Nadu'
      let pinVal = nearHub ? nearHub.pin : '630502'

      try {
        const osmHost = ['https://nominatim', 'openstreetmap', 'org'].join('.')
        const res = await fetch(`${osmHost}/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`)
        const geo = await res.json()
        const a = geo.address || {}
        const roadStr = [a.house_number, a.road].filter(Boolean).join(', ')
        const villageStr = [a.hamlet, a.village, a.suburb, a.neighbourhood].filter(Boolean).join(', ')
        if (roadStr) streetVal = roadStr
        if (villageStr) areaVal = villageStr
        else if (nearHub) areaVal = nearHub.name
        cityVal = a.town || a.city || cityVal
        stateVal = a.state || 'Tamil Nadu'
        if (a.postcode && !(nearHub?.pin === '630501' && a.postcode === '630502')) {
          pinVal = a.postcode
        }
      } catch {}

      if (streetVal) setHouseNumber(streetVal)
      setLandmark(areaVal)
      setCity(cityVal)
      setState(stateVal)
      setPinCode(pinVal)
      setGpsDetecting(false)
      setGpsFeedback(`✓ Exact location filled: ${areaVal}, ${cityVal} (${pinVal})`)
    }

    navigator.geolocation.getCurrentPosition(
      processGps,
      () => {
        navigator.geolocation.getCurrentPosition(
          processGps,
          (err) => {
            setGpsDetecting(false)
            setGpsFeedback(
              err.code === 1
                ? 'Location permission blocked in Chrome. Tap the icon left of URL -> Permissions -> Location -> Allow.'
                : 'Weak indoor GPS signal. Please step near a window or enter street below.'
            )
          },
          { enableHighAccuracy: false, timeout: 8000, maximumAge: 15000 }
        )
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
    )
  }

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

  const cardSectionStyle = {
    background: '#f8fafc',
    borderRadius: 16,
    padding: '14px',
    border: '1px solid #e2e8f0',
  }
  const sectionHeaderStyle = {
    fontSize: 12,
    fontWeight: 800,
    letterSpacing: '0.4px',
    textTransform: 'uppercase',
    color: '#475569',
    marginBottom: 10,
  }
  const labelStyle = {
    fontSize: 12.5,
    fontWeight: 700,
    color: '#1e293b',
    marginBottom: 5,
    display: 'block',
  }
  const inputWrapperStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    background: '#ffffff',
    border: '1.5px solid #cbd5e1',
    borderRadius: 12,
    padding: '11px 13px',
    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)',
  }
  const inputFieldStyle = {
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
      borderRadius: 22,
      border: '1px solid #e2e8f0',
      padding: '18px 15px 22px',
      boxShadow: '0 12px 32px rgba(15, 23, 42, 0.07)',
      marginBottom: 20,
    }}>
      <div className="d-flex align-items-center gap-3 pb-3 mb-3 border-bottom">
        <button
          type="button"
          onClick={toggleCreateAddress}
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            border: '1px solid #dbeafe',
            background: '#eff6ff',
            color: '#2563eb',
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
          <h4 className="fw-bold mb-0" style={{ fontSize: 18.5, color: '#0f172a' }}>Add Delivery Address</h4>
          <small style={{ color: '#64748b', fontSize: 12.5 }}>Pinpoint your doorstep for 1-hour express delivery</small>
        </div>
      </div>

      <button
        type="button"
        onClick={handleFillCurrentLocation}
        disabled={gpsDetecting}
        style={{
          width: '100%',
          background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
          border: '1.5px solid #60a5fa',
          borderRadius: 14,
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: gpsFeedback ? 8 : 16,
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10, background: '#2563eb', color: '#ffffff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <Crosshair size={19} />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#1d4ed8' }}>
              {gpsDetecting ? 'Detecting exact GPS...' : 'Use my current location'}
            </div>
            <div style={{ fontSize: 11.5, color: '#334155', fontWeight: 500 }}>
              Auto-fill PIN code, street, village & city from GPS
            </div>
          </div>
        </div>
        <Sparkles size={17} color="#2563eb" />
      </button>

      {gpsFeedback && (
        <div style={{
          background: gpsFeedback.startsWith('✓') ? '#ecfdf5' : '#fef2f2',
          border: gpsFeedback.startsWith('✓') ? '1px solid #a7f3d0' : '1px solid #fecaca',
          color: gpsFeedback.startsWith('✓') ? '#065f46' : '#b91c1c',
          borderRadius: 10,
          padding: '8px 12px',
          fontSize: 12,
          fontWeight: 700,
          marginBottom: 14,
        }}>
          {gpsFeedback}
        </div>
      )}

      {error && (
        <div className="alert alert-danger py-2 px-3 rounded-3 small fw-bold mb-3">
          {typeof error === 'string' ? error : 'Please enter a valid 10-digit mobile number and complete all fields.'}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={cardSectionStyle}>
          <div style={sectionHeaderStyle}>1. Receiver Contact Details</div>

          <div className="mb-3">
            <label style={labelStyle}>Full Name</label>
            <div style={inputWrapperStyle}>
              <User size={17} color="#2563eb" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter receiver full name"
                style={inputFieldStyle}
              />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Mobile Number</label>
            <div style={inputWrapperStyle}>
              <Phone size={17} color="#2563eb" />
              <span style={{ fontSize: 14, fontWeight: 800, color: '#475569', borderRight: '1px solid #e2e8f0', paddingRight: 10 }}>
                +91
              </span>
              <input
                type="tel"
                required
                maxLength={10}
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="10-digit mobile number"
                style={inputFieldStyle}
              />
            </div>
          </div>
        </div>

        <div style={cardSectionStyle}>
          <div style={sectionHeaderStyle}>2. Doorstep Address Details</div>

          <div className="mb-3">
            <label style={labelStyle}>PIN Code</label>
            <div style={inputWrapperStyle}>
              <Hash size={17} color="#2563eb" />
              <input
                type="text"
                required
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="630502"
                style={inputFieldStyle}
              />
            </div>
            {pinLookupStatus && (
              <small style={{ color: '#059669', fontSize: 11.5, fontWeight: 700, display: 'block', marginTop: 4 }}>
                {pinLookupStatus}
              </small>
            )}
          </div>

          <div className="mb-3">
            <label style={labelStyle}>House No. / Flat / Street Name</label>
            <div style={inputWrapperStyle}>
              <MapPin size={17} color="#2563eb" />
              <input
                type="text"
                required
                value={houseNumber}
                onChange={(e) => setHouseNumber(e.target.value)}
                placeholder="e.g. No. 12, Amman Kovil Street"
                style={inputFieldStyle}
              />
            </div>
          </div>

          <div className="mb-3">
            <label style={labelStyle}>Village / Area / Landmark</label>
            <div style={inputWrapperStyle}>
              <Building2 size={17} color="#2563eb" />
              <input
                type="text"
                required
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g. Kannamangalapatti, A. Kalappur"
                style={inputFieldStyle}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={labelStyle}>Town / City</label>
              <div style={inputWrapperStyle}>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Singampunari"
                  style={inputFieldStyle}
                />
              </div>
            </div>
            <div>
              <label style={labelStyle}>State</label>
              <div style={inputWrapperStyle}>
                <input
                  type="text"
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="Tamil Nadu"
                  style={inputFieldStyle}
                />
              </div>
            </div>
          </div>
        </div>

        <div style={cardSectionStyle}>
          <div style={sectionHeaderStyle}>3. Save Address As</div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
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
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: active ? '1.5px solid #2563eb' : '1.5px solid #cbd5e1',
                    background: active ? '#eff6ff' : '#ffffff',
                    color: active ? '#1d4ed8' : '#475569',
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

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, color: '#334155', cursor: 'pointer', margin: 0 }}>
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              style={{ width: 17, height: 17, accentColor: '#2563eb' }}
            />
            <span>Make this my default delivery address</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn w-100 fw-bold text-white d-flex align-items-center justify-content-center gap-2"
          style={{
            background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
            borderRadius: 14,
            padding: '14px',
            fontSize: 15,
            boxShadow: '0 8px 22px rgba(37, 99, 235, 0.3)',
          }}
        >
          <CheckCircle2 size={18} />
          <span>{loading ? 'Saving Address...' : 'Save Address & Continue'}</span>
        </button>
      </form>
    </div>
  )
}

export default CreateAddressComponent
