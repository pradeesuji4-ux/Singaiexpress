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
                                {(userInfo?.username || 'U').charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <strong>{userInfo?.username || 'My Account'}</strong>
                                <small>Shopping account</small>
                            </div>
                        </div>

                        <div className="floating-menu-links">

                            {canManageProducts(userInfo) && (
                                <Link to="/new-product/" onClick={() => setOpen(false)}>
                                    <span>＋</span> Add Product
                                </Link>
                            )}

                            {canManageCosts(userInfo) && (
                                <Link to="/nightbite-costs/" onClick={() => setOpen(false)}>
                                    <span>💰</span> NightBite Cost Management
                                </Link>
                            )}

                            <Link to="/account" onClick={() => setOpen(false)}>
                                <span>👤</span> Account Settings
                            </Link>

                            <Link to="/all-addresses/" onClick={() => setOpen(false)}>
                                <span>📍</span> Address Settings
                            </Link>

                            <Link to="/stripe-card-details/" onClick={() => setOpen(false)}>
                                <span>💳</span> Card Settings
                            </Link>

                            <Link to="/all-orders/" onClick={() => setOpen(false)}>
                                <span>📦</span> My Orders
                            </Link>

                            <button onClick={logoutHandler} className="floating-menu-logout">
                                <span>↪</span> Logout
                            </button>
                        </div>
                    </div>
                </>
            )}

            <button
                className={`floating-menu-button ${open ? 'active' : ''}`}
                onClick={() => setOpen(!open)}
                aria-label="Open account menu"
            >
                {open ? '×' : '☰'}
            </button>
        </div>
    )
}

export default FloatingMenu
