import React, { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Link, useLocation } from 'react-router-dom'
import {
  Home, ShoppingCart, Package, User, Crown, LogIn, Menu, X,
  ChevronRight, ShoppingBag, ShoppingBasket, Utensils, MapPin, Heart, Gift
} from 'lucide-react'
import { STORE_CONFIGS } from '../utils/storeTiming'
import './FloatingMenu.css'

function FloatingMenu() {
  const [open, setOpen] = useState(false)
  const location = useLocation()

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const cartItems = useSelector(state => state.cartReducer?.cartItems || [])

  const queryParams = new URLSearchParams(location.search)
  const rawBiz = queryParams.get('business')
  const activeBusiness = (rawBiz && rawBiz !== 'express_combo')
    ? rawBiz
    : (localStorage.getItem('sv_active_store') || 'standard')

  const currentStore = STORE_CONFIGS[activeBusiness] || STORE_CONFIGS.standard

  useEffect(() => {
    if (rawBiz && rawBiz !== 'express_combo') {
      localStorage.setItem('sv_active_store', rawBiz)
    }
  }, [rawBiz])

  // Store-specific cart count:
  // ShopVerse shows only ShopVerse items; Daily Needs & NightBite show their respective store count
  const storeCartCount = cartItems
    .filter(item => (item.business_type || 'standard') === activeBusiness)
    .reduce((sum, item) => sum + Number(item.qty || 0), 0)

  const storeTheme = {
    standard: {
      grad: 'linear-gradient(135deg, #1e1b4b, #4338ca, #6366f1)',
      accent: '#4f46e5',
      soft: '#eef2ff',
      badgeText: '24/7 · 2-Day Delivery',
    },
    daily_needs: {
      grad: 'linear-gradient(135deg, #064e3b, #047857, #10b981)',
      accent: '#059669',
      soft: '#ecfdf5',
      badgeText: '1-Hr Express Grocery',
    },
    nightbite: {
      grad: 'linear-gradient(135deg, #881337, #be123c, #f43f5e)',
      accent: '#e11d48',
      soft: '#fff1f2',
      badgeText: '1-Hr Hot Cravings',
    },
  }[activeBusiness] || {
    grad: 'linear-gradient(135deg, #1e1b4b, #4338ca, #6366f1)',
    accent: '#4f46e5',
    soft: '#eef2ff',
    badgeText: '24/7 · 2-Day Delivery',
  }

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/')

  return (
    <div className="floating-menu-wrapper">
      {open && (
        <>
          <div className="floating-menu-overlay" onClick={() => setOpen(false)} />

          <div className="floating-menu-panel" style={{ borderRadius: 22, overflow: 'hidden' }}>
            {/* STORE-DEDICATED TOP BANNER */}
            <div className="sv-fm-banner" style={{ background: storeTheme.grad, padding: '16px 16px 14px' }}>
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="sv-fm-store-pill" style={{ fontSize: 10, fontWeight: 800 }}>
                  {currentStore.name} · {storeTheme.badgeText}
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
              {/* SWITCH BETWEEN SEPARATE STORE MENUS */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 14, padding: '8px', marginBottom: 8 }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: '#64748b', marginBottom: 6, paddingLeft: 2 }}>
                  SWITCH STORE & MENU
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                  {[
                    { id: 'standard', name: 'ShopVerse', tag: '24/7', icon: ShoppingBag, color: '#4f46e5', bg: '#eef2ff' },
                    { id: 'daily_needs', name: 'Daily Needs', tag: '1 Hr', icon: ShoppingBasket, color: '#059669', bg: '#ecfdf5' },
                    { id: 'nightbite', name: 'NightBite', tag: '1 Hr', icon: Utensils, color: '#e11d48', bg: '#fff1f2' },
                  ].map(st => {
                    const SIcon = st.icon
                    const isCurrent = activeBusiness === st.id
                    return (
                      <Link
                        key={st.id}
                        to={`/home?business=${st.id}`}
                        onClick={() => {
                          localStorage.setItem('sv_active_store', st.id)
                          setOpen(false)
                        }}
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
                          gap: 2,
                        }}
                      >
                        <SIcon size={14} color={isCurrent ? '#ffffff' : st.color} />
                        <span style={{ fontSize: 10, fontWeight: 800 }}>{st.name}</span>
                        <span style={{
                          fontSize: 8.5, fontWeight: 700, padding: '1px 5px', borderRadius: 999,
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

              {/* STORE-SPECIFIC MENU ACTIONS */}
              <Link to={`/home?business=${activeBusiness}`} className={isActive('/home') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                <span className="sv-fm-ico" style={{ background: storeTheme.soft, color: storeTheme.accent }}><Home size={16} /></span>
                <span className="flex-fill">{currentStore.shortName} Home</span>
                <ChevronRight size={15} className="text-muted" />
              </Link>

              {userInfo ? (
                <>
                  <Link to="/cart/" className={isActive('/cart') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                    <span className="sv-fm-ico" style={{ background: storeTheme.soft, color: storeTheme.accent }}><ShoppingCart size={16} /></span>
                    <span className="flex-fill">{currentStore.shortName} Cart</span>
                    <span className="sv-fm-badge" style={{ background: storeTheme.accent }}>{storeCartCount}</span>
                  </Link>

                  <Link to="/all-orders/" className={isActive('/all-orders') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                    <span className="sv-fm-ico" style={{ background: '#fffbeb', color: '#d97706' }}><Package size={16} /></span>
                    <div className="flex-fill">
                      <span className="d-block">{currentStore.shortName} Orders</span>
                      <small className="text-muted d-block" style={{ fontSize: 10.5 }}>Live tracking & history</small>
                    </div>
                    <ChevronRight size={15} className="text-muted" />
                  </Link>

                  <Link to="/all-addresses/" className={isActive('/all-addresses') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                    <span className="sv-fm-ico" style={{ background: '#f0f9ff', color: '#0284c7' }}><MapPin size={16} /></span>
                    <span className="flex-fill">Saved Addresses (GPS)</span>
                    <ChevronRight size={15} className="text-muted" />
                  </Link>

                  <Link to="/wishlist/" className={isActive('/wishlist') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                    <span className="sv-fm-ico" style={{ background: '#fff1f2', color: '#e11d48' }}><Heart size={16} /></span>
                    <span className="flex-fill">Wishlist</span>
                    <ChevronRight size={15} className="text-muted" />
                  </Link>

                  <Link to="/account" className={isActive('/account') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)}>
                    <span className="sv-fm-ico" style={{ background: '#f1f5f9', color: '#334155' }}><User size={16} /></span>
                    <div className="flex-fill">
                      <span className="d-block">Account Settings</span>
                      <small className="text-muted d-block" style={{ fontSize: 10.5 }}>Profile, Cards, Help & Logout</small>
                    </div>
                    <ChevronRight size={15} className="text-muted" />
                  </Link>

                  {(userInfo?.is_superuser || userInfo?.admin || userInfo?.is_staff || String(userInfo?.email || '').toLowerCase().includes('pradeesuji') || String(userInfo?.username || '').toLowerCase().includes('pradeep')) && (
                    <Link to="/superadmin/" className={isActive('/superadmin') ? 'sv-fm-active' : ''} onClick={() => setOpen(false)} style={{ background: '#fefce8', border: '1px solid #fde047', marginTop: 4 }}>
                      <span className="sv-fm-ico" style={{ background: '#fef08a', color: '#ca8a04' }}><Crown size={16} /></span>
                      <div className="flex-fill">
                        <span className="d-block fw-bold text-dark">SuperAdmin Control</span>
                        <small className="text-muted d-block" style={{ fontSize: 10.5 }}>Live Orders (7845090255) · UPI · Stock</small>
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
        aria-label="Open store navigation menu"
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>
    </div>
  )
}

export default FloatingMenu
