import React, { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import {
    Home, ShoppingCart, Package, User, Crown, LogIn, Menu, X,
    ChevronRight, ShoppingBag, ShoppingBasket, Utensils, Sparkles
} from 'lucide-react'
import { STORE_CONFIGS } from '../utils/storeTiming'
import './FloatingMenu.css'

function FloatingMenu() {
    const [open, setOpen] = useState(false)
    const location = useLocation()

    const { userInfo } = useSelector(state => state.userLoginReducer || {})
    const cartItems = useSelector(state => state.cartReducer?.cartItems || [])

    const queryParams = new URLSearchParams(location.search)
    const activeBusiness = queryParams.get('business') || localStorage.getItem('sv_active_store') || 'standard'
    const currentStore = STORE_CONFIGS[activeBusiness] || STORE_CONFIGS.standard

    useEffect(() => {
        const businessParam = new URLSearchParams(location.search).get('business')
        if (businessParam) {
            localStorage.setItem('sv_active_store', businessParam)
        }
    }, [location.search])

    const cartCount = cartItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)

    const storeTheme = {
        standard: { grad: 'linear-gradient(135deg, #1e1b4b, #4338ca, #6366f1)', accent: '#4f46e5' },
        daily_needs: { grad: 'linear-gradient(135deg, #064e3b, #047857, #10b981)', accent: '#059669' },
        nightbite: { grad: 'linear-gradient(135deg, #881337, #be123c, #f43f5e)', accent: '#e11d48' },
    }[activeBusiness] || { grad: 'linear-gradient(135deg, #1e1b4b, #4338ca, #6366f1)', accent: '#4f46e5' }

    const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/')

    return (
        <div className="floating-menu-wrapper">
            {open && (
                <>
                    <div className="floating-menu-overlay" onClick={() => setOpen(false)} />

                    <div className="floating-menu-panel" style={{ borderRadius: 22, overflow: 'hidden' }}>
                        {/* TOP BRAND & USER HEADER */}
                        <div className="sv-fm-banner" style={{ background: storeTheme.grad, padding: '16px 16px 14px' }}>
                            <div className="d-flex align-items-center justify-content-between mb-2">
                                <span className="sv-fm-store-pill" style={{ fontSize: 10, fontWeight: 800 }}>
                                    {currentStore.name}
                                </span>
                                <button type="button" onClick={() => setOpen(false)} className="sv-fm-x" aria-label="Close menu">
                                    <X size={16} />
                                </button>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                                <div className="floating-menu-avatar" style={{ fontWeight: 900 }}>
                                    {(userInfo?.username || 'G').charAt(0).toUpperCase()}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                    <strong className="d-block text-white text-truncate" style={{ fontSize: 15 }}>
                                        {userInfo?.username || 'Guest Shopper'}
                                    </strong>
                                    <small className="d-block text-white-50 text-truncate" style={{ fontSize: 11.5 }}>
                                        {userInfo?.email || 'SingaiExpress · Singampunari'}
                                    </small>
                                </div>
                            </div>
                        </div>

                        <div className="floating-menu-links" style={{ padding: '12px' }}>
                            {/* DIRECT HOME & 3-STORE QUICK LAUNCHER */}
                            <div style={{
                                background: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                borderRadius: 14,
                                padding: '10px',
                                marginBottom: 8,
                            }}>
                                <Link
                                    to={`/home?business=${activeBusiness}`}
                                    onClick={() => setOpen(false)}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 10,
                                        textDecoration: 'none',
                                        color: '#0f172a',
                                        padding: '4px 2px 8px',
                                        borderBottom: '1px solid #e2e8f0',
                                        marginBottom: 8,
                                    }}
                                >
                                    <span className="sv-fm-ico" style={{ background: storeTheme.grad, color: '#ffffff' }}>
                                        <Home size={16} />
                                    </span>
                                    <div className="flex-fill">
                                        <span className="d-block fw-bold" style={{ fontSize: 14 }}>Home · All 3 Stores</span>
                                        <small className="text-muted d-block" style={{ fontSize: 10.5 }}>Tap a store below to jump directly</small>
                                    </div>
                                    <ChevronRight size={15} className="text-muted" />
                                </Link>

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                                    {[
                                        { id: 'standard', name: 'ShopVerse', tag: '24/7', icon: ShoppingBag, color: '#4f46e5', bg: '#eef2ff' },
                                        { id: 'daily_needs', name: 'Daily Needs', tag: '60m', icon: ShoppingBasket, color: '#059669', bg: '#ecfdf5' },
                                        { id: 'nightbite', name: 'NightBite', tag: '45m', icon: Utensils, color: '#e11d48', bg: '#fff1f2' },
                                    ].map(st => {
                                        const SIcon = st.icon
                                        const isCurrent = activeBusiness === st.id && isActive('/home')
                                        return (
                                            <Link
                                                key={st.id}
                                                to={`/home?business=${st.id}`}
                                                onClick={() => setOpen(false)}
                                                style={{
                                                    textDecoration: 'none',
                                                    background: isCurrent ? st.color : '#ffffff',
                                                    color: isCurrent ? '#ffffff' : '#1e293b',
                                                    border: isCurrent ? `1px solid ${st.color}` : '1px solid #e2e8f0',
                                                    borderRadius: 10,
                                                    padding: '7px 4px',
                                                    textAlign: 'center',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: 'center',
                                                    gap: 3,
                                                }}
                                            >
                                                <SIcon size={14} color={isCurrent ? '#ffffff' : st.color} />
                                                <span style={{ fontSize: 10, fontWeight: 800, lineHeight: 1.1 }}>{st.name}</span>
                                                <span style={{
                                                    fontSize: 8.5,
                                                    fontWeight: 700,
                                                    padding: '1px 5px',
                                                    borderRadius: 999,
                                                    background: isCurrent ? 'rgba(255,255,255,0.2)' : st.bg,
                                                    color: isCurrent ? '#ffffff' : st.color,
                                                }}>
                                                    {st.tag}
                                                </span>
                                            </Link>
                                        )
                                    })}
                                </div>
                            </div>

                            {userInfo ? (
                                <>
                                    <Link to="/welcome" className={isActive('/welcome') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#f5f3ff', color: '#7c3aed' }}><Sparkles size={16} /></span>
                                        <span className="flex-fill">Welcome Showcase</span>
                                        <ChevronRight size={15} className="text-muted" />
                                    </Link>

                                    <Link to="/cart/" className={isActive('/cart') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#ecfdf5', color: '#059669' }}><ShoppingCart size={16} /></span>
                                        <span className="flex-fill">My Cart</span>
                                        <span className="sv-fm-badge" style={{ background: '#059669' }}>{cartCount}</span>
                                    </Link>

                                    <Link to="/all-orders/" className={isActive('/all-orders') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#fffbeb', color: '#d97706' }}><Package size={16} /></span>
                                        <div className="flex-fill">
                                            <span className="d-block">My Orders</span>
                                            <small className="text-muted d-block" style={{ fontSize: 10.5 }}>Track deliveries & history</small>
                                        </div>
                                        <ChevronRight size={15} className="text-muted" />
                                    </Link>

                                    <Link to="/account" className={isActive('/account') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                                        <span className="sv-fm-ico" style={{ background: '#f1f5f9', color: '#334155' }}><User size={16} /></span>
                                        <div className="flex-fill">
                                            <span className="d-block">My Account</span>
                                            <small className="text-muted d-block" style={{ fontSize: 10.5 }}>Profile, Addresses, Cards & Logout</small>
                                        </div>
                                        <ChevronRight size={15} className="text-muted" />
                                    </Link>

                                    {(userInfo?.is_superuser || userInfo?.admin || userInfo?.is_staff) && (
                                        <Link to="/superadmin/" className={isActive('/superadmin') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)} style={{ background: '#fefce8', border: '1px solid #fde047', marginTop: 4 }}>
                                            <span className="sv-fm-ico" style={{ background: '#fef08a', color: '#ca8a04' }}><Crown size={16} /></span>
                                            <div className="flex-fill">
                                                <span className="d-block fw-bold text-dark">SuperAdmin Control</span>
                                                <small className="text-muted d-block" style={{ fontSize: 10.5 }}>Products · Offers · Areas · Orders</small>
                                            </div>
                                            <ChevronRight size={15} className="text-dark" />
                                        </Link>
                                    )}
                                </>
                            ) : (
                                <Link to="/login" onClick={() => setOpen(false)}>
                                    <span className="sv-fm-ico" style={{ background: '#eef2ff', color: '#4f46e5' }}><LogIn size={16} /></span>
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
