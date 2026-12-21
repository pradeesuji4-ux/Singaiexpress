import React, { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useHistory, Link } from 'react-router-dom'
import { logout } from '../actions/userActions'
import './FloatingMenu.css'
import { canManageProducts, canManageCosts } from '../utils/permissions'

function FloatingMenu() {
    const [open, setOpen] = useState(false)
    const dispatch = useDispatch()
    const history = useHistory()

    const userLoginReducer = useSelector(state => state.userLoginReducer)
    const { userInfo } = userLoginReducer || {}
    const cartItems = useSelector(state => state.cartReducer?.cartItems || [])
    const wishlistProducts = useSelector(state => state.wishlistReducer?.products || [])

    const cartCount = cartItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)
    const wishlistCount = wishlistProducts.length

    const logoutHandler = () => {
        setOpen(false)
        dispatch(logout())
        history.push('/login')
        window.location.reload()
    }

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
                            <div>
                                <strong>{userInfo?.username || 'Guest Shopper'}</strong>
                                <small>{userInfo?.email || 'Sign in for full access'}</small>
                            </div>
                        </div>

                        <div className="floating-menu-links">
                            <Link to="/stores/" onClick={() => setOpen(false)}>
                                <span>🏪</span> Switch Store
                            </Link>

                            <Link to="/home?business=standard" onClick={() => setOpen(false)}>
                                <span>🛍️</span> ShopVerse Store
                            </Link>

                            {userInfo ? (
                                <>
                                    <Link to="/cart/" onClick={() => setOpen(false)}>
                                        <span>🛒</span> My Cart ({cartCount})
                                    </Link>

                                    <Link to="/wishlist/" onClick={() => setOpen(false)}>
                                        <span>❤️</span> My Wishlist ({wishlistCount})
                                    </Link>

                                    <Link to="/all-orders/" onClick={() => setOpen(false)}>
                                        <span>📦</span> My Orders
                                    </Link>

                                    <Link to="/all-addresses/" onClick={() => setOpen(false)}>
                                        <span>📍</span> Saved Addresses
                                    </Link>

                                    <Link to="/stripe-card-details/" onClick={() => setOpen(false)}>
                                        <span>💳</span> Payment Cards
                                    </Link>

                                    <Link to="/account" onClick={() => setOpen(false)}>
                                        <span>👤</span> Account Settings
                                    </Link>

                                    {(userInfo?.is_superuser || userInfo?.admin || userInfo?.is_staff) && (
                                <Link to="/superadmin/" onClick={() => setOpen(false)}>
                                    <span>👑</span> SuperAdmin Dashboard
                                </Link>
                            )}

                            {canManageProducts(userInfo) && (
                                        <Link to="/new-product/" onClick={() => setOpen(false)}>
                                            <span>➕</span> Add New Product
                                        </Link>
                                    )}

                                    {canManageCosts(userInfo) && (
                                        <Link to="/nightbite-costs/" onClick={() => setOpen(false)}>
                                            <span>📊</span> Cost Management
                                        </Link>
                                    )}

                                    <button onClick={logoutHandler} className="floating-menu-logout">
                                        <span>↪</span> Logout
                                    </button>
                                </>
                            ) : (
                                <Link to="/login" onClick={() => setOpen(false)}>
                                    <span>🔐</span> Sign In / Create Account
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
                {open ? '×' : '☰'}
            </button>
        </div>
    )
}

export default FloatingMenu
