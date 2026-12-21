import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import { Store, ShoppingCart, Heart, Package, MapPin, CreditCard, UserCog, Crown, LogIn, Menu, X, ChevronRight } from 'lucide-react'
import { getWishlist } from '../actions/wishlistActions'
import { STORE_CONFIGS } from '../utils/storeTiming'
import './FloatingMenu.css'

function FloatingMenu() {
    const [open, setOpen] = useState(false)
    const dispatch = useDispatch()
    const location = useLocation()

    const { userInfo } = useSelector(state => state.userLoginReducer || {})
    const cartItems = useSelector(state => state.cartReducer?.cartItems || [])
    const wishlistProducts = useSelector(state => state.wishlistReducer?.products || [])

    const queryParams = new URLSearchParams(location.search)
    const activeBusiness = queryParams.get('business') || localStorage.getItem('sv_active_store') || 'standard'
    const currentStore = STORE_CONFIGS[activeBusiness] || STORE_CONFIGS.standard

    useEffect(() => {
        const businessParam = new URLSearchParams(location.search).get('business')
        if (businessParam) {
            localStorage.setItem('sv_active_store', businessParam)
        }
    }, [location.search])

    useEffect(() => {
        if (userInfo?.token) {
            dispatch(getWishlist())
        }
    }, [dispatch, userInfo?.token])

    const cartCount = cartItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)
    const wishlistCount = wishlistProducts.length

    const storeTheme = {
        standard: { grad: 'linear-gradient(135deg, #312e81, #4f46e5)', accent: '#4f46e5', soft: '#eef2ff' },
        daily_needs: { grad: 'linear-gradient(135deg, #065f46, #059669)', accent: '#059669', soft: '#ecfdf5' },
        nightbite: { grad: 'linear-gradient(135deg, #881337, #e11d48)', accent: '#e11d48', soft: '#fff1f2' },
    }[activeBusiness] || { grad: 'linear-gradient(135deg, #312e81, #4f46e5)', accent: '#4f46e5', soft: '#eef2ff' }

    const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/')

    return (
        <div className="floating-menu-wrapper">
            {open && (
                <>
                    <div className="floating-menu-overlay" onClick={() => setOpen(false)} />

                    <div className="floating-menu-panel">
                        <div className="sv-fm-banner" style={{ background: storeTheme.grad }}>
                            <div className="d-flex align-items-center justify-content-between mb-2">
                                <span className="sv-fm-store-pill">{currentStore.name}</span>
                                <button type="button" onClick={() => setOpen(false)} className="sv-fm-x" aria-label="Close menu">
                                    <X size={16} />
                                </button>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                                <div className="floating-menu-avatar">
                                    {(userInfo?.username || 'G').charAt(0).toUpperCase()}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                    <strong className="d-block text-white text-truncate">{userInfo?.username || 'Guest Shopper'}</strong>
                                    <small className="d-block text-white-50 text-truncate">{userInfo?.email || 'Sign in to ShopVerse'}</small>
                                </div>
                            </div>
                        </div>

                        <div className="floating-menu-links">
                            <Link to="/stores/" className={isActive('/stores') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                                <span className="sv-fm-ico" style={{ background: storeTheme.soft, color: storeTheme.accent }}><Store size={17} /></span>
                                <div className="flex-fill">
                                    <span className="d-block">Switch Store</span>
                                    <small className="text-muted d-block" style={{ fontSize: 11 }}>ShopVerse · SingaiExpress · NightBite</small>
                                </div>
                                <ChevronRight size={15} className="text-muted" />
                            </Link>

                            {userInfo ? (
                                <>
                                    <Link to="/cart/" className={isActive('/cart') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#ecfdf5', color: '#059669' }}><ShoppingCart size={17} /></span>
                                        <span className="flex-fill">My Cart</span>
                                        <span className="sv-fm-badge" style={{ background: '#059669' }}>{cartCount}</span>
                                    </Link>

                                    <Link to="/wishlist/" className={isActive('/wishlist') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#fff1f2', color: '#e11d48' }}><Heart size={17} /></span>
                                        <span className="flex-fill">My Wishlist</span>
                                        <span className="sv-fm-badge" style={{ background: '#e11d48' }}>{wishlistCount}</span>
                                    </Link>

                                    <Link to="/all-orders/" className={isActive('/all-orders') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#fffbeb', color: '#d97706' }}><Package size={17} /></span>
                                        <span className="flex-fill">My Orders</span>
                                        <ChevronRight size={15} className="text-muted" />
                                    </Link>

                                    <Link to="/all-addresses/" className={isActive('/all-addresses') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#f0f9ff', color: '#0284c7' }}><MapPin size={17} /></span>
                                        <span className="flex-fill">Saved Addresses</span>
                                        <ChevronRight size={15} className="text-muted" />
                                    </Link>

                                    <Link to="/stripe-card-details/" className={isActive('/stripe-card-details') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#f5f3ff', color: '#7c3aed' }}><CreditCard size={17} /></span>
                                        <span className="flex-fill">Payment Cards</span>
                                        <ChevronRight size={15} className="text-muted" />
                                    </Link>

                                    <Link to="/account" className={isActive('/account') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#f1f5f9', color: '#334155' }}><UserCog size={17} /></span>
                                        <div className="flex-fill">
                                            <span className="d-block">Account Settings</span>
                                            <small className="text-muted d-block" style={{ fontSize: 11 }}>Profile, Security & Logout</small>
                                        </div>
                                        <ChevronRight size={15} className="text-muted" />
                                    </Link>

                                    {(userInfo?.is_superuser || userInfo?.admin || userInfo?.is_staff) && (
                                        <Link to="/superadmin/" className={isActive('/superadmin') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)} style={{ background: '#fefce8', border: '1px solid #fde047', marginTop: 4 }}>
                                            <span className="sv-fm-ico" style={{ background: '#fef08a', color: '#ca8a04' }}><Crown size={17} /></span>
                                            <div className="flex-fill">
                                                <span className="d-block fw-bold text-dark">SuperAdmin Control</span>
                                                <small className="text-muted d-block" style={{ fontSize: 11 }}>All 3 Stores · Charts · Users</small>
                                            </div>
                                            <ChevronRight size={15} className="text-dark" />
                                        </Link>
                                    )}
                                </>
                            ) : (
                                <Link to="/login" onClick={() => setOpen(false)}>
                                    <span className="sv-fm-ico" style={{ background: '#eef2ff', color: '#4f46e5' }}><LogIn size={17} /></span>
                                    <span className="flex-fill">Sign In / Create Account</span>
                                </Link>
                            )}
                        </div>
                    </div>
                </>
            )}

            <button
                className={`floating-menu-button ${open ? 'active' : ''}`}
                style={{ background: open ? '#0f172a' : storeTheme.grad }}
                onClick={() => setOpen(!open)}
                aria-label="Open navigation menu"
            >
                {open ? <X size={22} /> : <Menu size={22} />}
            </button>
        </div>
    )
}

export default FloatingMenu
