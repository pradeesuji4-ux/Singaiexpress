import React, { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { Link, useLocation, useHistory } from 'react-router-dom'
import {
  Home, ShoppingCart, Package, User, Crown, LogIn, LogOut, Menu, X,
  ChevronRight, ShoppingBag, ShoppingBasket, Utensils, MapPin, Heart, Sparkles
} from 'lucide-react'
import { STORE_CONFIGS, getStoreStatus } from '../utils/storeTiming'
import { logout } from '../actions/userActions'
import './FloatingMenu.css'

function FloatingMenu() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const history = useHistory()
  const dispatch = useDispatch()

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const cartItems = useSelector(state => state.cartReducer?.cartItems || [])
  const wishlistCount = useSelector(state => state.wishlistReducer?.products?.length || 0)

  const queryParams = new URLSearchParams(location.search)
  const rawBiz = queryParams.get('business')
  const activeBusiness = (rawBiz && rawBiz !== 'express_combo')
    ? rawBiz
    : (localStorage.getItem('sv_active_store') || 'standard')

  const currentStore = STORE_CONFIGS[activeBusiness] || STORE_CONFIGS.standard
  const liveStatus = getStoreStatus(activeBusiness)

  useEffect(() => {
    if (rawBiz && rawBiz !== 'express_combo') {
      localStorage.setItem('sv_active_store', rawBiz)
    }
  }, [rawBiz])

  const storeCartCount = cartItems
    .filter(item => (item.business_type || 'standard') === activeBusiness)
    .reduce((sum, item) => sum + Number(item.qty || 0), 0)

  const isSuperAdmin = Boolean(
    userInfo?.is_superuser ||
    userInfo?.admin ||
    userInfo?.is_staff ||
    ['pradeepsivakumar004@gmail.com', 'pradeesuji4@gmail.com'].includes(String(userInfo?.email || '').toLowerCase())
  )

  const storeTheme = {
    standard: {
      grad: 'linear-gradient(135deg, #0b132b 0%, #1e3a8a 54%, #2874f0 100%)',
      accent: '#2874f0',
      soft: '#eff6ff',
      pill: '24/7 · 2-Day Delivery',
    },
    daily_needs: {
      grad: 'linear-gradient(135deg, #022c22 0%, #065f46 52%, #0c831f 100%)',
      accent: '#0c831f',
      soft: '#ecfdf5',
      pill: '60-Min Express Grocery',
    },
    nightbite: {
      grad: 'linear-gradient(135deg, #1f0409 0%, #9f1239 50%, #e23744 100%)',
      accent: '#e23744',
      soft: '#fff1f2',
      pill: '45-Min Hot Kitchen',
    },
  }[activeBusiness] || {
    grad: 'linear-gradient(135deg, #0b132b 0%, #1e3a8a 54%, #2874f0 100%)',
    accent: '#2874f0',
    soft: '#eff6ff',
    pill: '24/7 · 2-Day Delivery',
  }

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/')

  const handleLogout = () => {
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

          <aside className="floating-menu-drawer">
            {/* PREMIUM STORE-ADAPTIVE HEADER */}
            <div style={{ background: storeTheme.grad, padding: '16px 14px 15px', color: '#ffffff' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 13 }}>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 10,
                  fontWeight: 800,
                  background: 'rgba(255,255,255,0.16)',
                  border: '1px solid rgba(255,255,255,0.24)',
                  padding: '3.5px 10px',
                  borderRadius: 999,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}>
                  <span className="fm-live-dot" style={{ background: liveStatus.isOpen ? '#4ade80' : '#f87171' }} />
                  <span>{currentStore.shortName} · {storeTheme.pill}</span>
                </span>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 9,
                    border: '1px solid rgba(255,255,255,0.25)',
                    background: 'rgba(255,255,255,0.14)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <X size={16} />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                <div style={{
                  width: 42,
                  height: 42,
                  borderRadius: 13,
                  background: 'rgba(255,255,255,0.2)',
                  border: '1.5px solid rgba(255,255,255,0.34)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18,
                  fontWeight: 900,
                  flexShrink: 0,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.16)',
                }}>
                  {(userInfo?.username || 'G').charAt(0).toUpperCase()}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 900, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {userInfo?.username || 'Guest Shopper'}
                  </div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.82)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 2 }}>
                    {userInfo?.email || 'Singampunari · Local Super App'}
                  </div>
                </div>
              </div>
            </div>

            {/* SCROLLABLE DRAWER BODY */}
            <div className="fm-drawer-scroll">
              {/* 3-STORE QUICK SWITCHER */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 15,
                padding: '10px',
                marginBottom: 12,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7, padding: '0 2px' }}>
                  <span style={{ fontSize: 9.5, fontWeight: 900, color: '#64748b', letterSpacing: '0.05em' }}>
                    SELECT STORE
                  </span>
                  <span style={{ fontSize: 9.5, fontWeight: 800, color: storeTheme.accent, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <Sparkles size={10} /> Instant Switch
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                  {[
                    { id: 'standard', name: 'ShopVerse', tag: '2 Days', icon: ShoppingBag, color: '#2874f0', bg: '#eff6ff' },
                    { id: 'daily_needs', name: 'Daily Needs', tag: '60m', icon: ShoppingBasket, color: '#0c831f', bg: '#ecfdf5' },
                    { id: 'nightbite', name: 'NightBite', tag: '45m', icon: Utensils, color: '#e23744', bg: '#fff1f2' },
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
                          border: isCurrent ? `1.5px solid ${st.color}` : '1px solid #e2e8f0',
                          borderRadius: 11,
                          padding: '8px 4px',
                          textAlign: 'center',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 3,
                          boxShadow: isCurrent ? '0 4px 12px rgba(15,23,42,0.14)' : 'none',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        <SIcon size={15} color={isCurrent ? '#ffffff' : st.color} />
                        <span style={{ fontSize: 10, fontWeight: 800 }}>{st.name}</span>
                        <span style={{
                          fontSize: 8.5,
                          fontWeight: 800,
                          padding: '1.5px 6px',
                          borderRadius: 999,
                          background: isCurrent ? 'rgba(255,255,255,0.22)' : st.bg,
                          color: isCurrent ? '#ffffff' : st.color,
                        }}>
                          {st.tag}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              </div>

              {/* SUPERADMIN CONTROL */}
              {isSuperAdmin && (
                <Link
                  to="/superadmin"
                  onClick={() => setOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 11,
                    padding: '11px 12px',
                    borderRadius: 14,
                    textDecoration: 'none',
                    background: 'linear-gradient(135deg, #fef9c3, #fde047)',
                    border: '1.5px solid #eab308',
                    color: '#0f172a',
                    marginBottom: 13,
                    boxShadow: '0 4px 14px rgba(234, 179, 8, 0.22)',
                  }}
                >
                  <span className="fm-ico-box" style={{ background: '#0f172a', color: '#facc15' }}>
                    <Crown size={17} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 900, lineHeight: 1.2 }}>SuperAdmin Dashboard</div>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: '#713f12' }}>Manage Products, Live Orders & UPI</div>
                  </div>
                  <ChevronRight size={16} />
                </Link>
              )}

              {/* STORE NAVIGATION MENU */}
              <div style={{ fontSize: 9.5, fontWeight: 900, color: '#64748b', letterSpacing: '0.05em', marginBottom: 7, paddingLeft: 2 }}>
                {currentStore.shortName.toUpperCase()} MENU
              </div>

              <Link
                to={`/home?business=${activeBusiness}`}
                className={`fm-nav-row ${isActive('/home') ? 'active' : ''}`}
                onClick={() => setOpen(false)}
              >
                <span className="fm-ico-box" style={{ background: storeTheme.soft, color: storeTheme.accent }}>
                  <Home size={16} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 800 }}>{currentStore.shortName} Home</div>
                  <div style={{ fontSize: 10.5, color: '#64748b' }}>{storeTheme.pill}</div>
                </div>
                <ChevronRight size={15} color="#94a3b8" />
              </Link>

              {userInfo ? (
                <>
                  <Link
                    to="/cart/"
                    className={`fm-nav-row ${isActive('/cart') ? 'active' : ''}`}
                    onClick={() => {
                      localStorage.setItem('sv_last_cart_tab', activeBusiness === 'standard' ? 'standard' : 'express')
                      setOpen(false)
                    }}
                  >
                    <span className="fm-ico-box" style={{ background: storeTheme.soft, color: storeTheme.accent }}>
                      <ShoppingCart size={16} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 800 }}>{currentStore.shortName} Cart</div>
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>Review items & checkout</div>
                    </div>
                    <span style={{
                      background: storeTheme.accent,
                      color: '#ffffff',
                      fontSize: 11,
                      fontWeight: 900,
                      padding: '2.5px 9px',
                      borderRadius: 999,
                    }}>
                      {storeCartCount}
                    </span>
                  </Link>

                  <Link
                    to="/all-orders/"
                    className={`fm-nav-row ${isActive('/all-orders') ? 'active' : ''}`}
                    onClick={() => setOpen(false)}
                  >
                    <span className="fm-ico-box" style={{ background: '#fffbeb', color: '#d97706' }}>
                      <Package size={16} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 800 }}>{currentStore.shortName} Orders</div>
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>Live tracking & history</div>
                    </div>
                    <ChevronRight size={15} color="#94a3b8" />
                  </Link>

                  <Link
                    to="/wishlist/"
                    className={`fm-nav-row ${isActive('/wishlist') ? 'active' : ''}`}
                    onClick={() => setOpen(false)}
                  >
                    <span className="fm-ico-box" style={{ background: '#fff1f2', color: '#e11d48' }}>
                      <Heart size={16} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 800 }}>Saved Wishlist</div>
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>Your favorite items</div>
                    </div>
                    {wishlistCount > 0 && (
                      <span style={{ background: '#ffe4e6', color: '#be123c', fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 999 }}>
                        {wishlistCount}
                      </span>
                    )}
                  </Link>

                  <Link
                    to="/all-addresses/"
                    className={`fm-nav-row ${isActive('/all-addresses') ? 'active' : ''}`}
                    onClick={() => setOpen(false)}
                  >
                    <span className="fm-ico-box" style={{ background: '#eff6ff', color: '#2563eb' }}>
                      <MapPin size={16} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 800 }}>Saved Addresses (GPS)</div>
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>Singampunari & surrounding areas</div>
                    </div>
                    <ChevronRight size={15} color="#94a3b8" />
                  </Link>

                  <Link
                    to="/account"
                    className={`fm-nav-row ${isActive('/account') ? 'active' : ''}`}
                    onClick={() => setOpen(false)}
                  >
                    <span className="fm-ico-box" style={{ background: '#f1f5f9', color: '#334155' }}>
                      <User size={16} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 800 }}>Account Settings</div>
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>Profile, Cards & Help (7845090255)</div>
                    </div>
                    <ChevronRight size={15} color="#94a3b8" />
                  </Link>
                </>
              ) : (
                <Link to="/login" className="fm-nav-row" onClick={() => setOpen(false)}>
                  <span className="fm-ico-box" style={{ background: '#eff6ff', color: '#2874f0' }}>
                    <LogIn size={16} />
                  </span>
                  <div style={{ flex: 1, fontSize: 13.5, fontWeight: 800 }}>Sign In / Create Account</div>
                </Link>
              )}
            </div>

            {/* STICKY BOTTOM LOGOUT FOOTER */}
            {userInfo && (
              <div style={{ padding: '10px 14px', borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 11,
                    border: '1px solid #fecaca',
                    background: '#fef2f2',
                    color: '#dc2626',
                    fontSize: 13,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    cursor: 'pointer',
                  }}
                >
                  <LogOut size={15} />
                  <span>Log Out</span>
                </button>
              </div>
            )}
          </aside>
        </>
      )}

      <button
        className="floating-menu-button"
        style={{ background: open ? '#0f172a' : storeTheme.grad }}
        onClick={() => setOpen(!open)}
        aria-label="Open navigation menu"
      >
        {open ? <X size={21} /> : <Menu size={21} />}
        {!open && storeCartCount > 0 && (
          <span style={{
            position: 'absolute',
            top: -5,
            right: -5,
            background: '#facc15',
            color: '#0f172a',
            fontSize: 10,
            fontWeight: 900,
            minWidth: 19,
            height: 19,
            borderRadius: 999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 4px',
            border: '2px solid #ffffff',
            boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
          }}>
            {storeCartCount}
          </span>
        )}
      </button>
    </div>
  )
}

export default FloatingMenu
