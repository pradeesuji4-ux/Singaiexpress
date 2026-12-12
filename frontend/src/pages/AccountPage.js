import React, { useEffect, useState, useRef } from 'react'
import { Link, useHistory } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
    userDetails,
    logout,
    checkTokenValidation
} from '../actions/userActions'
import Message from '../components/Message'
import {
    getProfilePhoto,
    uploadProfilePhoto,
    deleteProfilePhoto
} from '../actions/profilePhotoActions'
import './AccountPage.css'

function AccountPage() {
    const history = useHistory()
    const dispatch = useDispatch()

    const { userInfo } = useSelector(
        state => state.userLoginReducer || {}
    )

    const { user, loading, error } = useSelector(
        state => state.userDetailsReducer || {}
    )

    const { error: tokenError } = useSelector(
        state => state.checkTokenValidationReducer || {}
    )

    useEffect(() => {
        if (!userInfo) {
            history.replace('/login')
            return
        }

        dispatch(checkTokenValidation())
        dispatch(userDetails(userInfo.id))
    }, [dispatch, history, userInfo])

    useEffect(() => {
        if (tokenError && String(tokenError).includes('401')) {
            alert('Session expired. Please login again.')
            dispatch(logout())
            history.replace('/login')
        }
    }, [tokenError, dispatch, history])

    
const [profilePhoto, setProfilePhoto] = useState(null)
    const [selectedPhoto, setSelectedPhoto] = useState(null)
    const [photoPreview, setPhotoPreview] = useState(null)
    const [photoLoading, setPhotoLoading] = useState(false)
    const [photoMessage, setPhotoMessage] = useState('')
    const [photoError, setPhotoError] = useState('')
    const photoInputRef = useRef(null)

    useEffect(() => {
        if (!userInfo) return
        getProfilePhoto(userInfo)
            .then(data => setProfilePhoto(data.profile_photo))
            .catch(() => {})
    }, [userInfo])

    const photoSelectHandler = (event) => {
        const file = event.target.files?.[0]
        if (!file) return

        setPhotoError('')
        setPhotoMessage('')

        const allowed = ['image/jpeg', 'image/png', 'image/webp']
        if (!allowed.includes(file.type)) {
            setPhotoError('Select JPG, PNG or WebP image.')
            event.target.value = ''
            return
        }

        if (file.size > 5 * 1024 * 1024) {
            setPhotoError('Photo must be smaller than 5 MB.')
            event.target.value = ''
            return
        }

        setSelectedPhoto(file)
        setPhotoPreview(URL.createObjectURL(file))
    }

    const photoUploadHandler = async () => {
        if (!selectedPhoto || !userInfo) return

        setPhotoLoading(true)
        setPhotoError('')
        setPhotoMessage('')

        try {
            const data = await uploadProfilePhoto(userInfo, selectedPhoto)
            setProfilePhoto(data.profile_photo)
            setSelectedPhoto(null)
            setPhotoPreview(null)
            setPhotoMessage('Profile photo saved successfully.')
            if (photoInputRef.current) photoInputRef.current.value = ''
        } catch (err) {
            setPhotoError(err.response?.data?.detail || 'Photo upload failed.')
        } finally {
            setPhotoLoading(false)
        }
    }

    const photoRemoveHandler = async () => {
        if (!userInfo) return

        setPhotoLoading(true)
        setPhotoError('')
        setPhotoMessage('')

        try {
            await deleteProfilePhoto(userInfo)
            setProfilePhoto(null)
            setSelectedPhoto(null)
            setPhotoPreview(null)
            setPhotoMessage('Profile photo removed.')
            if (photoInputRef.current) photoInputRef.current.value = ''
        } catch (err) {
            setPhotoError(err.response?.data?.detail || 'Unable to remove photo.')
        } finally {
            setPhotoLoading(false)
        }
    }

    const logoutHandler = () => {
        dispatch(logout())
        history.push('/login')
    }

    if (!userInfo) return null

    if (loading) {
        return (
            <div className="account-loading">
                <div className="account-loader"></div>
                <p>Loading your account...</p>
            </div>
        )
    }

    if (error) {
        return (
            <div className="account-page">
                <Message variant="danger">
                    Unable to load account information.
                </Message>
                <button className="account-primary-btn" onClick={logoutHandler}>
                    Login Again
                </button>
            </div>
        )
    }

    if (!user) {
        return (
            <div className="account-page">
                <Message variant="warning">
                    User information not available.
                </Message>
            </div>
        )
    }

    const username = user.username || 'Customer'
    const email = user.email || 'Email not available'
    const initial = username.charAt(0).toUpperCase()

    const accountSections = [
        {
            icon: '📦',
            title: 'My Orders',
            subtitle: 'View orders and purchase history',
            link: '/all-orders/',
            color: 'blue'
        },
        {
            icon: '📍',
            title: 'My Addresses',
            subtitle: 'Manage your delivery addresses',
            link: '/all-addresses/',
            color: 'green'
        },
        {
            icon: '💳',
            title: 'Payment Methods',
            subtitle: 'Manage your saved payment methods',
            link: '/stripe-card-details',
            color: 'purple'
        },
        {
            icon: '❤️',
            title: 'My Wishlist',
            subtitle: 'View and manage your saved products',
            link: '/wishlist/',
            color: 'red'
        },
        {
            icon: '👤',
            title: 'Personal Information',
            subtitle: 'Update your username and email',
            link: '/account/update/',
            color: 'orange'
        },
        {
            icon: '🔐',
            title: 'Account Security',
            subtitle: 'Manage your account and security',
            link: '/account/update/',
            color: 'dark'
        }
    ]

    return (
        <main className="account-page">
            <div className="account-dashboard">

                {/* Header */}
                <div className="account-heading">
                    <div>
                        <span className="account-eyebrow">YOUR ACCOUNT</span>
                        <h1>My Account</h1>
                        <p>Manage your profile, orders and preferences.</p>
                    </div>
                </div>

                {/* Profile card */}
                <section className="account-profile-card">
                    <div className="account-profile-top">
                        <div className="account-avatar account-avatar-photo">
                            {photoPreview || profilePhoto ? (
                                <img src={photoPreview || profilePhoto} alt="Profile" />
                            ) : initial}
                        </div>

                        <div className="account-profile-details">
                            <span className="account-welcome">Welcome back,</span>
                            <h2>{username}</h2>
                            <p>{email}</p>
                            <span className="account-member-badge">
                                ● Account Active
                            </span>
                        </div>
                    </div>

                    <div className="account-photo-controls">
                    <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={photoSelectHandler}
                        hidden
                    />

                    <button
                        type="button"
                        className="account-photo-select-btn"
                        onClick={() => photoInputRef.current?.click()}
                        disabled={photoLoading}
                    >
                        {profilePhoto ? 'Change Photo' : 'Upload Photo'}
                    </button>

                    {selectedPhoto && (
                        <button
                            type="button"
                            className="account-photo-upload-btn"
                            onClick={photoUploadHandler}
                            disabled={photoLoading}
                        >
                            {photoLoading ? 'Uploading...' : 'Save Photo'}
                        </button>
                    )}

                    {(profilePhoto || photoPreview) && (
                        <button
                            type="button"
                            className="account-photo-remove-btn"
                            onClick={photoRemoveHandler}
                            disabled={photoLoading}
                        >
                            Remove
                        </button>
                    )}

                    <span className="account-photo-hint">JPG, PNG or WebP · Max 5 MB</span>

                    {photoMessage && <div className="account-photo-success">{photoMessage}</div>}
                    {photoError && <div className="account-photo-error">{photoError}</div>}
                </div>

                <Link
                        to="/account/update/"
                        className="account-edit-profile"
                    >
                        Edit Profile <span>↗</span>
                    </Link>
                </section>

                {/* Quick stats */}
                <section className="account-quick-grid">
                    <Link to="/all-orders/" className="account-quick-card">
                        <div className="account-quick-icon orders-icon">📦</div>
                        <div>
                            <h3>My Orders</h3>
                            <p>View purchases</p>
                        </div>
                        <span className="account-arrow">›</span>
                    </Link>

                    <Link to="/all-addresses/" className="account-quick-card">
                        <div className="account-quick-icon address-icon">📍</div>
                        <div>
                            <h3>Addresses</h3>
                            <p>Delivery details</p>
                        </div>
                        <span className="account-arrow">›</span>
                    </Link>
                </section>

                {/* Account management */}
                <section className="account-section">
                    <div className="account-section-heading">
                        <h2>Account Management</h2>
                        <p>Your account and shopping settings</p>
                    </div>

                    <div className="account-menu-list">
                        {accountSections.map((item, index) => (
                            <Link
                                to={item.link}
                                className="account-menu-item"
                                key={index}
                            >
                                <div className={`account-menu-icon ${item.color}`}>
                                    {item.icon}
                                </div>

                                <div className="account-menu-text">
                                    <h3>{item.title}</h3>
                                    <p>{item.subtitle}</p>
                                </div>

                                <span className="account-menu-arrow">›</span>
                            </Link>
                        ))}
                    </div>
                </section>

                {/* More shopping */}
                <section className="account-section">
                    <div className="account-section-heading">
                        <h2>Shopping & Support</h2>
                        <p>Explore and get help when you need it</p>
                    </div>

                    <div className="account-menu-list">

                        <Link to="/home" className="account-menu-item">
                            <div className="account-menu-icon pink">🛍️</div>
                            <div className="account-menu-text">
                                <h3>Continue Shopping</h3>
                                <p>Discover products in our store</p>
                            </div>
                            <span className="account-menu-arrow">›</span>
                        </Link>

                        <Link to="/cart/" className="account-menu-item">
                            <div className="account-menu-icon orange">🛒</div>
                            <div className="account-menu-text">
                                <h3>My Cart</h3>
                                <p>View products added to your cart</p>
                            </div>
                            <span className="account-menu-arrow">›</span>
                        </Link>

                        <a
                            href="mailto:support@yourstore.com"
                            className="account-menu-item"
                        >
                            <div className="account-menu-icon blue">🎧</div>
                            <div className="account-menu-text">
                                <h3>Customer Support</h3>
                                <p>Get help with your account or order</p>
                            </div>
                            <span className="account-menu-arrow">›</span>
                        </a>
                    </div>
                </section>

                {/* Account actions */}
                <section className="account-bottom-actions">
                    <Link
                        to="/account/delete/"
                        className="account-delete-link"
                    >
                        Delete Account
                    </Link>

                    <button
                        type="button"
                        className="account-logout-btn"
                        onClick={logoutHandler}
                    >
                        <span>↪</span> Logout
                    </button>
                </section>

                <p className="account-footer">
                    Your account · Your shopping · Your convenience
                </p>
            </div>
        </main>
    )
}

export default AccountPage
