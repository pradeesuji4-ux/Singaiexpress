import React, { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { Modal, Button, Spinner } from 'react-bootstrap'
import { MapPin, Plus, Pencil, Trash2, Home, Briefcase, MapPinned, Phone, User, ChevronRight } from 'lucide-react'
import {
    deleteUserAddress,
    getAllAddress,
    checkTokenValidation,
    logout
} from '../actions/userActions'
import {
    DELETE_USER_ADDRESS_RESET,
    GET_SINGLE_ADDRESS_RESET
} from '../constants/index'
import { useHistory, useLocation } from 'react-router-dom'
import CreateAddressComponent from '../components/CreateAddressComponent'
import './AddressSettings.css'

function AllAddressesOfUserPage() {
    const history = useHistory()
    const dispatch = useDispatch()

    const [deleteAddress, setDeleteAddress] = useState(null)
    const [createAddress, setCreateAddress] = useState(() => window.window.location.search.includes('autoGps=1'))
    const [cameFromGpsFlow] = useState(() => window.window.location.search.includes('autoGps=1'))
    const [showDeleteModal, setShowDeleteModal] = useState(false)

    const userLoginReducer = useSelector(state => state.userLoginReducer)
    const { userInfo } = userLoginReducer

    const addressReducer = useSelector(state => state.getAllAddressesOfUserReducer)
    const { addresses, loading, error } = addressReducer

    const deleteReducer = useSelector(state => state.deleteUserAddressReducer)
    const { success: deleteSuccess, loading: deleteLoading, error: deleteError } = deleteReducer

    const tokenReducer = useSelector(state => state.checkTokenValidationReducer)
    const { error: tokenError } = tokenReducer

    useEffect(() => {
        if (window.location.search.includes('autoGps=1') || sessionStorage.getItem('sv_gps_address_draft')) {
            setCreateAddress(true)
        }
    }, [window.location.search])

    useEffect(() => {
        if (!userInfo) {
            history.push('/login')
            return
        }

        dispatch(checkTokenValidation())
        dispatch(getAllAddress())
        dispatch({ type: GET_SINGLE_ADDRESS_RESET })
    }, [dispatch, history, userInfo])

    useEffect(() => {
        if (deleteSuccess) {
            setShowDeleteModal(false)
            setDeleteAddress(null)
            dispatch({ type: DELETE_USER_ADDRESS_RESET })
            dispatch(getAllAddress())
        }
    }, [deleteSuccess, dispatch])

    useEffect(() => {
        if (userInfo && tokenError === 'Request failed with status code 401') {
            dispatch(logout())
            history.push('/login')
        }
    }, [userInfo, tokenError, dispatch, history])

    const openDeleteModal = (address) => {
        setDeleteAddress(address)
        setShowDeleteModal(true)
    }

    const confirmDelete = () => {
        if (deleteAddress) {
            dispatch(deleteUserAddress(deleteAddress.id))
        }
    }

    const getAddressType = (address) => {
        // Existing database doesn't have address_type yet.
        return address.address_type || address.type || 'Home'
    }

    const getTypeIcon = (type) => {
        const normalized = type.toLowerCase()
        if (normalized === 'work') return <Briefcase size={19} />
        if (normalized === 'other') return <MapPinned size={19} />
        return <Home size={19} />
    }

    const formatAddress = (address) => [
        address.house_no,
        address.landmark,
        address.city,
        address.state,
        address.pin_code
    ].filter(Boolean).join(', ')

    return (
        <div className="address-settings-page">
            <div className="address-settings-container">

                <div className="address-settings-header">
                    <div className="address-header-icon">
                        <MapPin size={24} />
                    </div>

                    <div className="address-header-text">
                        <h1>My Addresses</h1>
                        <p>Manage your delivery locations</p>
                    </div>
                </div>

                <div className="address-settings-summary">
                    <div>
                        <span className="address-summary-number">
                            {addresses ? addresses.length : 0}
                        </span>
                        <span className="address-summary-label">
                            Saved {addresses && addresses.length === 1 ? 'Address' : 'Addresses'}
                        </span>
                    </div>

                    {!createAddress && (
                        <button
                            className="address-add-button"
                            onClick={() => setCreateAddress(true)}
                        >
                            <Plus size={18} />
                            Add Address
                        </button>
                    )}
                </div>

                {createAddress ? (
                    <div className="address-create-panel">
                        <CreateAddressComponent
                            toggleCreateAddress={() => setCreateAddress(false)}
                        />
                    </div>
                ) : (
                    <>
                        {loading && (
                            <div className="address-loading">
                                <Spinner animation="border" size="sm" />
                                <span>Loading your addresses...</span>
                            </div>
                        )}

                        {error && !loading && (
                            <div className="address-error">
                                {String(error)}
                                <button onClick={() => dispatch(getAllAddress())}>
                                    Retry
                                </button>
                            </div>
                        )}

                        {!loading && addresses && addresses.length === 0 && (
                            <div className="address-empty-state">
                                <div className="address-empty-icon">
                                    <MapPin size={34} />
                                </div>
                                <h3>No addresses saved yet</h3>
                                <p>Add your delivery address to make checkout faster.</p>
                                <button
                                    className="address-empty-button"
                                    onClick={() => setCreateAddress(true)}
                                >
                                    <Plus size={18} />
                                    Add your first address
                                </button>
                            </div>
                        )}

                        {addresses && addresses.length > 0 && (
                            <div className="address-list">
                                {addresses.map((address) => {
                                    const type = getAddressType(address)

                                    return (
                                        <div className="address-card" key={address.id}>
                                            <div className="address-card-top">
                                                <div className="address-type-icon">
                                                    {getTypeIcon(type)}
                                                </div>

                                                <div className="address-card-title">
                                                    <div className="address-label-row">
                                                        <h3>{type}</h3>
                                                        {address.is_default && (
                                                            <span className="address-default-badge">
                                                                DEFAULT
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p>{address.name}</p>
                                                </div>
                                            </div>

                                            <div className="address-card-details">
                                                <p className="address-full-text">
                                                    {formatAddress(address)}
                                                </p>

                                                <div className="address-phone">
                                                    <Phone size={15} />
                                                    <span>+91 {address.phone_number}</span>
                                                </div>
                                            </div>

                                            <div className="address-card-actions">
                                                <button
                                                    className="address-edit-action"
                                                    onClick={() => history.push(`/all-addresses/${address.id}/`)}
                                                >
                                                    <Pencil size={16} />
                                                    Edit
                                                </button>

                                                <button
                                                    className="address-delete-action"
                                                    onClick={() => openDeleteModal(address)}
                                                >
                                                    <Trash2 size={16} />
                                                    Delete
                                                </button>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        )}
                    </>
                )}

                <div className="address-security-note">
                    <User size={17} />
                    <span>Your saved addresses are private and linked to your account.</span>
                    <ChevronRight size={16} />
                </div>
            </div>

            <Modal
                show={showDeleteModal}
                onHide={() => !deleteLoading && setShowDeleteModal(false)}
                centered
            >
                <Modal.Header closeButton={!deleteLoading}>
                    <Modal.Title>Delete Address?</Modal.Title>
                </Modal.Header>

                <Modal.Body>
                    Are you sure you want to delete this saved address?
                    {deleteAddress && (
                        <div className="address-delete-preview">
                            {formatAddress(deleteAddress)}
                        </div>
                    )}
                    {deleteError && (
                        <div className="address-error mt-3">
                            {String(deleteError)}
                        </div>
                    )}
                </Modal.Body>

                <Modal.Footer>
                    <Button
                        variant="secondary"
                        disabled={deleteLoading}
                        onClick={() => setShowDeleteModal(false)}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="danger"
                        disabled={deleteLoading}
                        onClick={confirmDelete}
                    >
                        {deleteLoading ? (
                            <>
                                <Spinner size="sm" animation="border" /> Deleting...
                            </>
                        ) : (
                            'Delete Address'
                        )}
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    )
}

export default AllAddressesOfUserPage
