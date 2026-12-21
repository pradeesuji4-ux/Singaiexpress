import React, { useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import { Store, ShoppingCart, Heart, Package, MapPin, CreditCard, UserCog, Crown, LogIn, Menu, X } from 'lucide-react'
import './FloatingMenu.css'

function FloatingMenu() {
    const [open, setOpen] = useState(false)
    const location = useLocation()

    const { userInfo } = useSelector(state => state.userLoginReducer || {})
    const cartItems = useSelector(state => state.cartReducer?.cartItems || [])
    const wishlistProducts = useSelector(state => state.wishlistReducer?.products || [])

    const cartCount = cartItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)
    const wishlistCount = wishlistProducts.length

    const isActive = (path) => location.pathname.startsWith(path) ? 'sv-fm-active' : ''

    return (
        <div className="floating-menu-wrapper">
            {open && (
                <>
                    <div className="floating-menu-overlay" onClick={() => setOpen(false)} />

                    <div className="floating-menu-panel">
                        <div className="floating-menu-header">
                            <div className="floating-menu-avatar">
                                {(userInfo?.username || 'G').charAt(0).toUpperCase()}
                            </div>
                            <div style={{ minWidth: 0 }}>
                                <strong className="d-block text-truncate">{userInfo?.username || 'Guest Shopper'}</strong>
                                <small className="d-block text-truncate">{userInfo?.email || 'Sign in to ShopVerse'}</small>
                            </div>
                        </div>

                        <div className="floating-menu-links">
                            <Link to="/stores/" className={isActive('/stores')} onClick={() => setOpen(false)}>
                                <span className="sv-fm-ico" style={{ background: '#eef2ff', color: '#4f46e5' }}><Store size={17} /></span>
                                <span>Switch Store</span>
                            </Link>

                            {userInfo ? (
                                <>
                                    <Link to="/cart/" className={isActive('/cart')} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#ecfdf5', color: '#059669' }}><ShoppingCart size={17} /></span>
                                        <span className="flex-fill">My Cart</span>
                                        {cartCount > 0 && <span className="sv-fm-badge">{cartCount}</span>}
                                    </Link>

                                    <Link to="/wishlist/" className={isActive('/wishlist')} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#fff1f2', color: '#e11d48' }}><Heart size={17} /></span>
                                        <span className="flex-fill">My Wishlist</span>
                                        {wishlistCount > 0 && <span className="sv-fm-badge">{wishlistCount}</span>}
                                    </Link>

                                    <Link to="/all-orders/" className={isActive('/all-orders')} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#fffbeb', color: '#d97706' }}><Package size={17} /></span>
                                        <span>My Orders</span>
                                    </Link>

                                    <Link to="/all-addresses/" className={isActive('/all-addresses')} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#f0f9ff', color: '#0284c7' }}><MapPin size={17} /></span>
                                        <span>Saved Addresses</span>
                                    </Link>

                                    <Link to="/stripe-card-details/" className={isActive('/stripe-card-details')} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#f5f3ff', color: '#7c3aed' }}><CreditCard size={17} /></span>
                                        <span>Payment Cards</span>
                                    </Link>

                                    <Link to="/account" className={isActive('/account')} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#f1f5f9', color: '#334155' }}><UserCog size={17} /></span>
                                        <span>Account Settings</span>
                                    </Link>

                                    {(userInfo?.is_superuser || userInfo?.admin || userInfo?.is_staff) && (
                                        <Link to="/superadmin/" className={isActive('/superadmin')} onClick={() => setOpen(false)} style={{ background: '#fefce8', border: '1px solid #fde047' }}>
                                            <span className="sv-fm-ico" style={{ background: '#fef08a', color: '#ca8a04' }}><Crown size={17} /></span>
                                            <span className="fw-bold text-dark">SuperAdmin Control</span>
                                        </Link>
                                    )}
                                </>
                            ) : (
                                <Link to="/login" onClick={() => setOpen(false)}>
                                    <span className="sv-fm-ico" style={{ background: '#eef2ff', color: '#4f46e5' }}><LogIn size={17} /></span>
                                    <span>Sign In / Register</span>
                                </Link>
                            )}
                        </div>
                    </div>
                </>
            )}

            <button
                className={`floating-menu-button ${open ? 'active' : ''}`}
                onClick={() => setOpen(!open)}
                aria-label="Open navigation menu"
            >
                {open ? <X size={22} /> : <Menu size={22} />}
            </button>
        </div>
    )
}

export default FloatingMenu
