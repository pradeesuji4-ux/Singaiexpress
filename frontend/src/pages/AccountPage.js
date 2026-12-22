import React, { useEffect, useState, useRef } from 'react'
import { Link, useHistory } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { userDetails, logout, checkTokenValidation } from '../actions/userActions'
import { getProfilePhoto, uploadProfilePhoto, deleteProfilePhoto } from '../actions/profilePhotoActions'
import { User, Lock, MapPin, CreditCard, LogOut, Trash2, Camera, ChevronRight, ShieldCheck } from 'lucide-react'
import { AuthAlertPopup } from '../utils/authAlert'
import './AccountPage.css'

function AccountPage() {
    const history = useHistory()
    const dispatch = useDispatch()

    const { userInfo } = useSelector(state => state.userLoginReducer || {})
    const { user, loading } = useSelector(state => state.userDetailsReducer || {})
    const { error: tokenError } = useSelector(state => state.checkTokenValidationReducer || {})

    const [profilePhoto, setProfilePhoto] = useState(null)
    const [photoBroken, setPhotoBroken] = useState(false)
    const [selectedPhoto, setSelectedPhoto] = useState(null)
    const [photoPreview, setPhotoPreview] = useState(null)
    const [photoLoading, setPhotoLoading] = useState(false)
    const [alert, setAlert] = useState(null)
    const photoInputRef = useRef(null)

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
            dispatch(logout())
            history.replace('/login')
        }
    }, [tokenError, dispatch, history])

    useEffect(() => {
        if (!userInfo) return
        getProfilePhoto(userInfo)
            .then(data => {
                setProfilePhoto(data.profile_photo)
                setPhotoBroken(false)
            })
            .catch(() => {})
    }, [userInfo])

    const photoSelectHandler = (event) => {
        const file = event.target.files?.[0]
        if (!file) return
        const allowed = ['image/jpeg', 'image/png', 'image/webp']
        if (!allowed.includes(file.type)) {
            setAlert({ type: 'error', title: 'Invalid Image', message: 'Please select a JPG, PNG, or WebP photo.', id: Date.now() })
            event.target.value = ''
            return
        }
        if (file.size > 5 * 1024 * 1024) {
            setAlert({ type: 'error', title: 'File Too Large', message: 'Photo must be smaller than 5 MB.', id: Date.now() })
            event.target.value = ''
            return
        }
        setSelectedPhoto(file)
        setPhotoPreview(URL.createObjectURL(file))
        setPhotoBroken(false)
    }

    const photoUploadHandler = async () => {
        if (!selectedPhoto || !userInfo) return
        setPhotoLoading(true)
        try {
            const data = await uploadProfilePhoto(userInfo, selectedPhoto)
            setProfilePhoto(data.profile_photo)
            setPhotoBroken(false)
            setSelectedPhoto(null)
            setPhotoPreview(null)
            setAlert({ type: 'success', title: 'Photo Updated', message: 'Your profile photo has been saved.', id: Date.now() })
            if (photoInputRef.current) photoInputRef.current.value = ''
        } catch (err) {
            setAlert({ type: 'error', title: 'Upload Failed', message: err.response?.data?.detail || 'Could not upload photo.', id: Date.now() })
        } finally {
            setPhotoLoading(false)
        }
    }

    const photoRemoveHandler = async () => {
        if (!userInfo) return
        setPhotoLoading(true)
        try {
            await deleteProfilePhoto(userInfo)
            setProfilePhoto(null)
            setPhotoBroken(false)
            setSelectedPhoto(null)
            setPhotoPreview(null)
            setAlert({ type: 'success', title: 'Photo Removed', message: 'Profile photo deleted.', id: Date.now() })
        } catch (err) {
            setAlert({ type: 'error', title: 'Remove Failed', message: 'Could not remove photo.', id: Date.now() })
        } finally {
            setPhotoLoading(false)
        }
    }

    const logoutHandler = () => {
        dispatch(logout())
        history.push('/login')
        window.location.reload()
    }

    if (!userInfo) return null

    const displayName = user?.username || userInfo.username || 'User'
    const displayEmail = user?.email || userInfo.email || ''
    const activeAvatar = photoPreview || (!photoBroken ? profilePhoto : null)

    const settingsItems = [
        { to: '/account/update/', title: 'Personal Information', desc: 'Edit your name & email address', icon: User, bg: '#eef2ff', color: '#4f46e5' },
        { to: '/password/reset', title: 'Security & Password', desc: 'Change or reset your account password', icon: Lock, bg: '#ecfdf5', color: '#059669' },
        { to: '/all-addresses/', title: 'Saved Addresses', desc: 'Singampunari delivery addresses & phone', icon: MapPin, bg: '#f0f9ff', color: '#0284c7' },
        { to: '/stripe-card-details/', title: 'Payment Cards', desc: 'Manage saved cards for quick checkout', icon: CreditCard, bg: '#f5f3ff', color: '#7c3aed' },
    ]

    return (
        <div className="container pb-5 pt-3" style={{ maxWidth: 640 }}>
            <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

            {/* CLEAN PROFILE HEADER CARD (Zero Avatar/Camera Overlap) */}
            <div className="bg-white rounded-4 border shadow-sm p-4 mb-4 text-center">
                <div style={{ position: 'relative', width: 92, height: 92, margin: '0 auto 14px' }}>
                    {activeAvatar ? (
                        <img
                            src={activeAvatar}
                            alt=""
                            onError={() => setPhotoBroken(true)}
                            style={{
                                width: 92,
                                height: 92,
                                borderRadius: '50%',
                                objectFit: 'cover',
                                border: '3px solid #4f46e5',
                                display: 'block',
                            }}
                        />
                    ) : (
                        <div style={{
                            width: 92,
                            height: 92,
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #4f46e5, #7c3aed, #ec4899)',
                            color: '#ffffff',
                            fontSize: 36,
                            fontWeight: 900,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 8px 20px rgba(79, 70, 229, 0.3)',
                        }}>
                            {displayName.charAt(0).toUpperCase()}
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        style={{
                            position: 'absolute',
                            bottom: -2,
                            right: -2,
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            background: '#0f172a',
                            color: '#ffffff',
                            border: '2px solid #ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: '0 4px 10px rgba(0,0,0,0.25)',
                        }}
                        title="Change Photo"
                    >
                        <Camera size={14} />
                    </button>
                    <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="d-none" onChange={photoSelectHandler} />
                </div>

                <h4 className="fw-bold mb-1" style={{ color: '#0f172a' }}>{loading ? 'Loading...' : displayName}</h4>
                <p className="text-muted small mb-2">{displayEmail}</p>
                <span className="badge rounded-pill px-3 py-1" style={{ background: '#dcfce7', color: '#15803d', fontWeight: 700 }}>
                    <ShieldCheck size={13} className="me-1" />
                    {userInfo.is_superuser ? 'SuperAdmin Verified' : 'SingaiExpress Member'}
                </span>

                {(selectedPhoto || (profilePhoto && !photoBroken)) && (
                    <div className="d-flex justify-content-center gap-2 mt-3">
                        {selectedPhoto && (
                            <button type="button" disabled={photoLoading} onClick={photoUploadHandler} className="btn btn-sm btn-success fw-bold px-3">
                                {photoLoading ? 'Saving...' : 'Save Photo'}
                            </button>
                        )}
                        {profilePhoto && !photoBroken && !selectedPhoto && (
                            <button type="button" disabled={photoLoading} onClick={photoRemoveHandler} className="btn btn-sm btn-outline-danger px-3">
                                Remove Photo
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* PROFILE & SECURITY SETTINGS */}
            <div className="bg-white rounded-4 border shadow-sm p-3 mb-4">
                <small className="text-muted fw-bold px-2 d-block mb-2" style={{ letterSpacing: '0.04em' }}>
                    PROFILE & SECURITY
                </small>
                <div className="d-flex flex-column gap-2">
                    {settingsItems.map(item => {
                        const Icon = item.icon
                        return (
                            <Link
                                key={item.to}
                                to={item.to}
                                className="d-flex align-items-center justify-content-between p-3 rounded-3 border text-decoration-none text-dark"
                            >
                                <div className="d-flex align-items-center gap-3">
                                    <div style={{ width: 40, height: 40, borderRadius: 12, background: item.bg, color: item.color, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                                        <Icon size={20} />
                                    </div>
                                    <div>
                                        <strong className="d-block" style={{ fontSize: 14.5 }}>{item.title}</strong>
                                        <small className="text-muted">{item.desc}</small>
                                    </div>
                                </div>
                                <ChevronRight size={18} className="text-muted" />
                            </Link>
                        )
                    })}
                </div>
            </div>

            {/* LOGOUT & ACCOUNT ACTIONS */}
            <div className="bg-white rounded-4 border shadow-sm p-3 d-flex flex-column gap-2">
                <button
                    type="button"
                    onClick={logoutHandler}
                    className="btn btn-outline-dark fw-bold py-2 d-flex align-items-center justify-content-center gap-2 rounded-3"
                >
                    <LogOut size={18} />
                    <span>Logout from SingaiExpress</span>
                </button>

                <Link
                    to="/account/delete/"
                    className="btn btn-outline-danger fw-bold py-2 d-flex align-items-center justify-content-center gap-2 rounded-3"
                >
                    <Trash2 size={18} />
                    <span>Delete Account Permanently</span>
                </Link>
            </div>
        </div>
    )
}

export default AccountPage
