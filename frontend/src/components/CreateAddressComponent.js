import React, { useState, useEffect } from 'react'
import { Form, Button, Spinner } from 'react-bootstrap'
import { useDispatch, useSelector } from 'react-redux'
import { createUserAddress, getAllAddress } from '../actions/userActions'
import { CREATE_USER_ADDRESS_RESET } from '../constants'
import Message from './Message'
import {
    MapPin, UserRound, Phone, Hash,
    Building2, MapPinned, CheckCircle2, Navigation
} from 'lucide-react'
import './AddressForm.css'

const Field = ({ label, icon: Icon, children }) => (
    <Form.Group className="address-field">
        <Form.Label>{label}</Form.Label>
        <div className="address-input-wrap">
            {Icon && <Icon size={18} />}
            {children}
        </div>
    </Form.Group>
)

const CreateAddressComponent = ({ toggleCreateAddress }) => {
    const dispatch = useDispatch()

    const [name, setName] = useState('')
    const [phoneNumber, setPhoneNumber] = useState('')
    const [pinCode, setPinCode] = useState('')
    const [houseNumber, setHouseNumber] = useState('')
    const [landmark, setLandmark] = useState('')
        const [gpsDetecting, setGpsDetecting] = useState(false)
    const handleDetectCurrentLocation = () => {
        if (!navigator.geolocation) {
            alert('GPS is not supported on this device.')
            return
        }
        setGpsDetecting(true)
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                try {
                    const { latitude, longitude } = pos.coords
                    const res = await fetch(`https://openstreetmap.org{latitude}&lon=${longitude}`)
                    const data = await res.json()
                    const a = data.address || {}
                    const detectedCity = a.town || a.village || a.suburb || a.city || 'Singampunari'
                    const detectedState = a.state || 'Tamil Nadu'
                    const detectedPin = a.postcode || '630502'
                    const detectedStreet = a.road || a.neighbourhood || a.suburb || ''
                    setCity(detectedCity)
                    setState(detectedState)
                    setPinCode(String(detectedPin))
                    if (detectedStreet) {
                        setHouseNumber(detectedStreet)
                        setLandmark(detectedStreet)
                    }
                    alert(`Exact Location Detected: ${detectedCity}, ${detectedPin}`)
                } catch {
                    alert('Unable to detect address from GPS.')
                } finally {
                    setGpsDetecting(false)
                }
            },
            () => {
                setGpsDetecting(false)
                alert('Please allow Location access in your browser.')
            },
            { enableHighAccuracy: true, timeout: 10000 }
        )
    }

    const [city, setCity] = useState('')
    const [state, setState] = useState('')
    const [isDefault, setIsDefault] = useState(false)
    const [pinLoading, setPinLoading] = useState(false)
    const [pinMessage, setPinMessage] = useState('')
    const [locationLoading, setLocationLoading] = useState(false)
    const [locationError, setLocationError] = useState('')

    useEffect(() => {
        try {
            const rawDraft = sessionStorage.getItem('sv_gps_address_draft')
            if (!rawDraft) return
            const draft = JSON.parse(rawDraft)
            if (draft.pinCode) setPinCode(String(draft.pinCode))
            if (draft.landmark) {
                setHouseNumber(draft.landmark)
                setLandmark(draft.landmark)
            }
            if (draft.city) setCity(draft.city)
            if (draft.state) setState(draft.state)
            sessionStorage.removeItem('sv_gps_address_draft')
        } catch {}
    }, [])

    const createUserAddressReducer = useSelector(
        state => state.createUserAddressReducer
    )

    const {
        success: addressCreationSuccess,
        loading,
        error: errorCreatingAddress
    } = createUserAddressReducer

    const lookupPin = async (pin) => {
        if (!/^[0-9]{6}$/.test(pin)) {
            setPinMessage('')
            return
        }

        setPinLoading(true)
        setPinMessage('Looking up PIN code...')

        try {
            const response = await fetch(
                `https://api.postalpincode.in/pincode/${pin}`
            )
            const data = await response.json()

            if (data?.[0]?.Status === 'Success' && data[0].PostOffice?.length) {
                const postOffice = data[0].PostOffice[0]
                setCity(postOffice.District || postOffice.Block || '')
                setState(postOffice.State || '')
                setPinMessage(
                    `Location found: ${postOffice.District}, ${postOffice.State}`
                )
            } else {
                setPinMessage('PIN not found. Enter city and state manually.')
            }
        } catch (error) {
            setPinMessage('PIN lookup unavailable. Enter city and state manually.')
        } finally {
            setPinLoading(false)
        }
    }

    const useCurrentLocation = () => {
        setLocationError('')

        if (!navigator.geolocation) {
            setLocationError('Location is not supported by your browser.')
            return
        }

        setLocationLoading(true)

        navigator.geolocation.getCurrentPosition(
            async position => {
                try {
                    const { latitude, longitude } = position.coords

                    const response = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
                    )

                    const data = await response.json()
                    const address = data.address || {}

                    setHouseNumber(
                        [address.house_number, address.road]
                            .filter(Boolean)
                            .join(', ')
                    )
                    setLandmark(
                        address.suburb ||
                        address.neighbourhood ||
                        address.village ||
                        address.town ||
                        ''
                    )
                    setCity(
                        address.city ||
                        address.town ||
                        address.village ||
                        address.county ||
                        ''
                    )
                    setState(address.state || '')
                    setPinCode(address.postcode || '')
                } catch (error) {
                    setLocationError('Unable to fetch address. Please enter manually.')
                } finally {
                    setLocationLoading(false)
                }
            },
            error => {
                setLocationLoading(false)
                setLocationError(error.message || 'Unable to access your location.')
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
        )
    }

    const addressSubmitHandler = (e) => {
        e.preventDefault()

        const addressData = {
            name,
            phone_number: phoneNumber,
            pin_code: pinCode,
            house_no: houseNumber,
            landmark,
            city,
            state,
            is_default: isDefault
        }

        dispatch(createUserAddress(addressData))
    }

    if (addressCreationSuccess) {
        dispatch({ type: CREATE_USER_ADDRESS_RESET })
        dispatch(getAllAddress())
        toggleCreateAddress()
    }

    return (
        <div className="address-form-page">
            <div className="address-form-wrapper">

                <div className="address-form-heading">
                    <div className="address-form-heading-icon">
                        <MapPin size={24} />
                    </div>
                    <div>
                        <h2>Add New Address</h2>
                        <p>Enter your delivery details</p>
                    </div>
                </div>

                <button
                    type="button"
                    className="address-location-button"
                    onClick={useCurrentLocation}
                    disabled={locationLoading}
                >
                    {locationLoading
                        ? <Spinner animation="border" size="sm" />
                        : <Navigation size={18} />}
                    {locationLoading
                        ? 'Detecting location...'
                        : 'Use My Current Location'}
                </button>

                {locationError && (
                    <div className="address-location-error">
                        {locationError}
                    </div>
                )}

                {errorCreatingAddress && (
                    <Message variant="danger">
                        {errorCreatingAddress}
                    </Message>
                )}

                <Form onSubmit={addressSubmitHandler} className="address-modern-form">

                    <div className="address-form-section">
                        <h3>Personal Information</h3>

                        <Field label="Full Name" icon={UserRound}>
                            <Form.Control
                                required
                                type="text"
                                placeholder="Enter your full name"
                                value={name}
                                onChange={e => setName(e.target.value)}
                            />
                        </Field>

                        <Field label="Phone Number" icon={Phone}>
                            <span className="address-country-code">+91</span>
                            <Form.Control
                                required
                                type="tel"
                                placeholder="10-digit mobile number"
                                pattern="[0-9]{10}"
                                maxLength={10}
                                value={phoneNumber}
                                onChange={e => setPhoneNumber(
                                    e.target.value.replace(/\D/g, '').slice(0, 10)
                                )}
                            />
                        </Field>
                    </div>

                    <div className="address-form-section">
                        <h3>Delivery Address</h3>

                        <Field label="PIN Code" icon={Hash}>
                            <Form.Control
                                required
                                type="text"
                                inputMode="numeric"
                                placeholder="Enter 6-digit PIN code"
                                pattern="[0-9]{6}"
                                maxLength={6}
                                value={pinCode}
                                onChange={e => {
                                    const pin = e.target.value.replace(/\D/g, '').slice(0, 6)
                                    setPinCode(pin)
                                    if (pin.length === 6) lookupPin(pin)
                                }}
                            />
                        </Field>

                        {pinMessage && (
                            <div className={`address-pin-message ${
                                pinMessage.startsWith('Location found') ? 'success' : ''
                            }`}>
                                {pinLoading && <Spinner animation="border" size="sm" />}
                                {!pinLoading && pinMessage.startsWith('Location found') &&
                                    <CheckCircle2 size={15} />}
                                {pinMessage}
                            </div>
                        )}

                        <Field label="House No. / Building / Street" icon={Building2}>
                            <Form.Control
                                required
                                type="text"
                                placeholder="House number, street, building"
                                value={houseNumber}
                                onChange={e => setHouseNumber(e.target.value)}
                            />
                        </Field>

                        <Field label="Landmark" icon={MapPinned}>
                            <Form.Control
                                type="text"
                                placeholder="Nearby landmark (optional)"
                                value={landmark}
                                onChange={e => setLandmark(e.target.value)}
                            />
                        </Field>

                        <div className="address-city-state-grid">
                            <Field label="City / District">
                                <Form.Control
                                    required
                                    type="text"
                                    placeholder="City"
                                    value={city}
                                    onChange={e => setCity(e.target.value)}
                                />
                            </Field>

                            <Field label="State">
                                <Form.Control
                                    required
                                    type="text"
                                    placeholder="State"
                                    value={state}
                                    onChange={e => setState(e.target.value)}
                                />
                            </Field>
                        </div>
                    </div>

                    <label className="address-default-option">
                        <input
                            type="checkbox"
                            checked={isDefault}
                            onChange={e => setIsDefault(e.target.checked)}
                        />
                        <span className="address-default-check">
                            <CheckCircle2 size={17} />
                        </span>
                        <span>
                            <strong>Set as default address</strong>
                            <small>Use this address for future orders</small>
                        </span>
                    </label>

                    <div className="address-form-buttons">
                        <Button
                            type="submit"
                            className="address-save-button"
                            disabled={loading}
                        >
                            {loading
                                ? <Spinner animation="border" size="sm" />
                                : <CheckCircle2 size={18} />}
                            {loading ? 'Saving Address...' : 'Save Address'}
                        </Button>

                        <Button
                            type="button"
                            className="address-cancel-button"
                            onClick={toggleCreateAddress}
                        >
                            Cancel
                        </Button>
                    </div>
                </Form>
            </div>
        </div>
    )
}

export default CreateAddressComponent
