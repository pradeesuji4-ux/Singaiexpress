import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Form, Button, Spinner } from 'react-bootstrap'
import {
    checkTokenValidation,
    getAllAddress,
    getSingleAddress,
    logout,
    updateUserAddress
} from '../actions/userActions'
import { useHistory } from 'react-router-dom'
import { UPDATE_USER_ADDRESS_RESET } from '../constants'
import {
    MapPin, UserRound, Phone, Hash, Building2,
    MapPinned, Navigation, CheckCircle2
} from 'lucide-react'
import '../components/AddressForm.css'

const AddressUpdatePage = ({ match }) => {
    const history = useHistory()
    const dispatch = useDispatch()

    const [name, setName] = useState('')
    const [phoneNumber, setPhoneNumber] = useState('')
    const [pinCode, setPinCode] = useState('')
    const [houseNumber, setHouseNumber] = useState('')
    const [landmark, setLandmark] = useState('')
    const [city, setCity] = useState('')
    const [state, setState] = useState('')
    const [isDefault, setIsDefault] = useState(false)
    const [pinLoading, setPinLoading] = useState(false)
    const [pinMessage, setPinMessage] = useState('')
    const [locationLoading, setLocationLoading] = useState(false)
    const [locationError, setLocationError] = useState('')
    const [initialized, setInitialized] = useState(false)

    const { userInfo } = useSelector(state => state.userLoginReducer)
    const { error: tokenError } = useSelector(state => state.checkTokenValidationReducer)

    const {
        address,
        error: errorFetchingAddress,
        loading: addressLoading
    } = useSelector(state => state.getSingleAddressReducer)

    const {
        success: addressUpdateSuccess,
        loading,
        error: updateError
    } = useSelector(state => state.updateUserAddressReducer)

    useEffect(() => {
        if (!userInfo) {
            history.push('/login')
            return
        }

        dispatch(checkTokenValidation())
        dispatch(getSingleAddress(match.params.id))
    }, [dispatch, history, userInfo, match.params.id])

    useEffect(() => {
        if (address && String(address.id) === String(match.params.id) && !initialized) {
            setName(address.name || '')
            setPhoneNumber(address.phone_number || '')
            setPinCode(String(address.pin_code || ''))
            setHouseNumber(address.house_no || '')
            setLandmark(address.landmark || '')
            setCity(address.city || '')
            setState(address.state || '')
            setIsDefault(Boolean(address.is_default))
            setInitialized(true)
        }
    }, [address, match.params.id, initialized])

    useEffect(() => {
        if (userInfo && tokenError === 'Request failed with status code 401') {
            dispatch(logout())
            history.push('/login')
        }
    }, [userInfo, tokenError, dispatch, history])

    useEffect(() => {
        if (addressUpdateSuccess) {
            dispatch({ type: UPDATE_USER_ADDRESS_RESET })
            dispatch(getAllAddress())
            history.push('/all-addresses/')
        }
    }, [addressUpdateSuccess, dispatch, history])

    useEffect(() => {
        if (pinCode.length !== 6 || !initialized) return

        let cancelled = false

        const lookupPin = async () => {
            setPinLoading(true)
            setPinMessage('Looking up PIN code...')

            try {
                const response = await fetch(
                    `https://api.postalpincode.in/pincode/${pinCode}`
                )
                const data = await response.json()

                if (cancelled) return

                if (data?.[0]?.Status === 'Success' && data[0].PostOffice?.length) {
                    const postOffice = data[0].PostOffice[0]
                    setCity(postOffice.District || postOffice.Block || '')
                    setState(postOffice.State || '')
                    setPinMessage(`Location found: ${postOffice.District}, ${postOffice.State}`)
                } else {
                    setPinMessage('PIN not found. Enter city and state manually.')
                }
            } catch (error) {
                if (!cancelled) {
                    setPinMessage('PIN lookup unavailable. Enter city and state manually.')
                }
            } finally {
                if (!cancelled) setPinLoading(false)
            }
        }

        lookupPin()

        return () => {
            cancelled = true
        }
    }, [pinCode, initialized])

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
                    const a = data.address || {}

                    setHouseNumber(
                        [a.house_number, a.road || a.street]
                            .filter(Boolean).join(', ') || houseNumber
                    )
                    setLandmark(
                        a.neighbourhood || a.suburb || a.village || a.town || landmark
                    )
                    setCity(a.city || a.town || a.village || a.county || city)
                    setState(a.state || state)

                    if (a.postcode) {
                        setPinCode(String(a.postcode).replace(/\D/g, '').slice(0, 6))
                    }
                } catch (error) {
                    setLocationError('Unable to get address. Please enter manually.')
                } finally {
                    setLocationLoading(false)
                }
            },
            error => {
                setLocationLoading(false)
                setLocationError(
                    error.code === 1
                        ? 'Location permission denied. Enable location permission.'
                        : 'Unable to get location. Please try again.'
                )
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
        )
    }

    const addressSubmitHandler = e => {
        e.preventDefault()

        const updatedAddress = {
            name: name.trim(),
            phone_number: phoneNumber,
            pin_code: pinCode,
            house_no: houseNumber.trim(),
            landmark: landmark.trim(),
            city: city.trim(),
            state: state.trim(),
            is_default: isDefault
        }

        dispatch(updateUserAddress(match.params.id, updatedAddress))
    }

    if (addressLoading && !initialized) {
        return (
            <div className="address-edit-loading">
                <Spinner animation="border" />
                <p>Loading address...</p>
            </div>
        )
    }

    if (errorFetchingAddress) {
        return (
            <div className="address-edit-loading">
                <h3>Address not found</h3>
                <Button onClick={() => history.push('/all-addresses/')}>
                    Back to addresses
                </Button>
            </div>
        )
    }

    return (
        <div className="address-form-page">
            <div className="address-form-wrapper">
                <div className="address-form-heading">
                    <div className="address-form-heading-icon">
                        <MapPinned size={22} />
                    </div>
                    <div>
                        <h2>Edit delivery address</h2>
                        <p>Update your saved delivery details</p>
                    </div>
                </div>

                <button
                    type="button"
                    className="address-location-button"
                    onClick={useCurrentLocation}
                    disabled={locationLoading}
                >
                    {locationLoading ? <Spinner size="sm" animation="border" /> : <Navigation size={18} />}
                    {locationLoading ? 'Detecting location...' : 'Use my current location'}
                </button>

                {locationError && <div className="address-location-error">{locationError}</div>}

                <Form onSubmit={addressSubmitHandler} className="address-modern-form">
                    <div className="address-form-section">
                        <h3>Contact details</h3>

                        <Form.Group className="address-field">
                            <Form.Label>Full name</Form.Label>
                            <div className="address-input-wrap">
                                <UserRound size={18} />
                                <Form.Control
                                    required
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    placeholder="Full name"
                                    autoComplete="name"
                                />
                            </div>
                        </Form.Group>

                        <Form.Group className="address-field">
                            <Form.Label>Mobile number</Form.Label>
                            <div className="address-input-wrap">
                                <Phone size={18} />
                                <span className="address-country-code">+91</span>
                                <Form.Control
                                    required
                                    type="tel"
                                    inputMode="numeric"
                                    pattern="[6-9][0-9]{9}"
                                    maxLength={10}
                                    value={phoneNumber}
                                    onChange={e => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                    placeholder="10-digit mobile number"
                                />
                            </div>
                        </Form.Group>
                    </div>

                    <div className="address-form-section">
                        <h3>Delivery address</h3>

                        <Form.Group className="address-field">
                            <Form.Label>PIN code</Form.Label>
                            <div className="address-input-wrap">
                                <Hash size={18} />
                                <Form.Control
                                    required
                                    inputMode="numeric"
                                    pattern="[0-9]{6}"
                                    maxLength={6}
                                    value={pinCode}
                                    onChange={e => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    placeholder="6-digit PIN code"
                                />
                                {pinLoading && <Spinner size="sm" animation="border" />}
                            </div>
                            {pinMessage && (
                                <div className={`address-pin-message ${pinMessage.startsWith('Location found') ? 'success' : ''}`}>
                                    {pinMessage.startsWith('Location found') && <CheckCircle2 size={15} />}
                                    {pinMessage}
                                </div>
                            )}
                        </Form.Group>

                        <Form.Group className="address-field">
                            <Form.Label>House / Flat / Street</Form.Label>
                            <div className="address-input-wrap">
                                <MapPin size={18} />
                                <Form.Control
                                    required
                                    value={houseNumber}
                                    onChange={e => setHouseNumber(e.target.value)}
                                    placeholder="House number, street, building"
                                />
                            </div>
                        </Form.Group>

                        <Form.Group className="address-field">
                            <Form.Label>Landmark <span className="address-optional">Optional</span></Form.Label>
                            <div className="address-input-wrap">
                                <MapPinned size={18} />
                                <Form.Control
                                    value={landmark}
                                    onChange={e => setLandmark(e.target.value)}
                                    placeholder="Nearby landmark"
                                />
                            </div>
                        </Form.Group>

                        <div className="address-city-state-grid">
                            <Form.Group className="address-field">
                                <Form.Label>City / District</Form.Label>
                                <div className="address-input-wrap">
                                    <Building2 size={18} />
                                    <Form.Control
                                        required
                                        value={city}
                                        onChange={e => setCity(e.target.value)}
                                        placeholder="City"
                                    />
                                </div>
                            </Form.Group>

                            <Form.Group className="address-field">
                                <Form.Label>State</Form.Label>
                                <div className="address-input-wrap">
                                    <MapPin size={18} />
                                    <Form.Control
                                        required
                                        value={state}
                                        onChange={e => setState(e.target.value)}
                                        placeholder="State"
                                    />
                                </div>
                            </Form.Group>
                        </div>
                    </div>

                    <label className="address-default-option">
                        <input
                            type="checkbox"
                            checked={isDefault}
                            onChange={e => setIsDefault(e.target.checked)}
                        />
                        <span className="address-default-check"><CheckCircle2 size={18} /></span>
                        <span>
                            <strong>Set as default address</strong>
                            <small>Use this address automatically during checkout.</small>
                        </span>
                    </label>

                    {updateError && (
                        <div className="address-location-error">
                            {typeof updateError === 'object' ? JSON.stringify(updateError) : updateError}
                        </div>
                    )}

                    <div className="address-form-buttons">
                        <Button type="submit" className="address-save-button" disabled={loading || pinLoading}>
                            {loading ? (
                                <><Spinner animation="border" size="sm" /> Updating...</>
                            ) : 'Save Changes'}
                        </Button>

                        <Button
                            type="button"
                            className="address-cancel-button"
                            disabled={loading}
                            onClick={() => history.push('/all-addresses/')}
                        >
                            Cancel
                        </Button>
                    </div>
                </Form>
            </div>
        </div>
    )
}

export default AddressUpdatePage
