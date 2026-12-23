import React, { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { Link, useLocation, useHistory } from 'react-router-dom'
import {
  Home, ShoppingCart, Package, User, Crown, LogIn, LogOut, Menu, X,
  ChevronRight, ShoppingBag, ShoppingBasket, Utensils, MapPin, Heart
} from 'lucide-react'
import { STORE_CONFIGS } from '../utils/storeTiming'
import { logout } from '../actions/userActions'
import './FloatingMenu.css'

function FloatingMenu() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const history = useHistory()
  const dispatch = useDispatch()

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
      grad: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #4338ca 100%)',
      accent: '#4f46e5',
      soft: '#eef2ff',
      pill: '24/7 · 2-Day Delivery',
    },
    daily_needs: {
      grad: 'linear-gradient(135deg, #022c22 0%, #064e3b 50%, #059669 100%)',
      accent: '#059669',
      soft: '#ecfdf5',
      pill: '60-Min Express Grocery',
    },
    nightbite: {
      grad: 'linear-gradient(135deg, #1f0610 0%, #881337 50%, #e11d48 100%)',
      accent: '#e11d48',
      soft: '#fff1f2',
      pill: '45-Min Hot Kitchen',
    },
  }[activeBusiness] || {
    grad: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #4338ca 100%)',
    accent: '#4f46e5',
    soft: '#eef2ff',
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
            {/* SLEEK COMPACT DRAWER HEADER */}
            <div style={{ background: storeTheme.grad, padding: '16px 14px 14px', color: '#ffffff' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
                <span style={{
                  fontSize: 10,
                  fontWeight: 800,
                  background: 'rgba(255,255,255,0.16)',
                  border: '1px solid rgba(255,255,255,0.22)',
                  padding: '3px 9px',
                  borderRadius: 999,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}>
                  {currentStore.shortName} · {storeTheme.pill}
                </span>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 9,
                    border: '1px solid rgba(255,255,255,0.22)',
                    background: 'rgba(255,255,255,0.12)',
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

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.18)',
                  border: '1px solid rgba(255,255,255,0.28)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 17,
                  fontWeight: 900,
                  flexShrink: 0,
                }}>
                  {(userInfo?.username || 'G').charAt(0).toUpperCase()}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 800, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {userInfo?.username || 'Guest Shopper'}
                  </div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.78)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {userInfo?.email || 'Singampunari · Local Express'}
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
                borderRadius: 14,
                padding: '9px',
                marginBottom: 12,
              }}>
                <div style={{ fontSize: 9.5, fontWeight: 800, color: '#64748b', letterSpacing: '0.04em', marginBottom: 6, paddingLeft: 2 }}>
                  SELECT STORE
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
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

              {/* SUPERADMIN CONTROL (HIGHLIGHTED TOP CARD FOR ADMIN) */}
              {isSuperAdmin && (
                <Link
                  to="/superadmin"
                  onClick={() => setOpen(false)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 11,
                    padding: '11px 12px',
                    borderRadius: 13,
                    textDecoration: 'none',
                    background: 'linear-gradient(135deg, #fef9c3, #fde047)',
                    border: '1.5px solid #eab308',
                    color: '#0f172a',
                    marginBottom: 12,
                    boxShadow: '0 4px 12px rgba(234, 179, 8, 0.2)',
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

              {/* CLEAN NAVIGATION ROWS */}
              <div style={{ fontSize: 9.5, fontWeight: 800, color: '#64748b', letterSpacing: '0.04em', marginBottom: 6, paddingLeft: 2 }}>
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
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>{currentStore.shortName} Home</div>
                </div>
                <ChevronRight size={15} color="#94a3b8" />
              </Link>

              {userInfo ? (
                <>
                  <Link
                    to="/cart/"
                    className={`fm-nav-row ${isActive('/cart') ? 'active' : ''}`}
                    onClick={() => setOpen(false)}
                  >
                    <span className="fm-ico-box" style={{ background: storeTheme.soft, color: storeTheme.accent }}>
                      <ShoppingCart size={16} />
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>{currentStore.shortName} Cart</div>
                    </div>
                    <span style={{
                      background: storeTheme.accent,
                      color: '#ffffff',
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '2px 8px',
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
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>{currentStore.shortName} Orders</div>
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>Live tracking & history</div>
                    </div>
                    <ChevronRight size={15} color="#94a3b8" />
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
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>Saved Addresses (GPS)</div>
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>Singampunari & surrounding areas</div>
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
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>Wishlist</div>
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
                      <div style={{ fontSize: 13.5, fontWeight: 700 }}>Account Settings</div>
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>Profile, Cards & Help (7845090255)</div>
                    </div>
                    <ChevronRight size={15} color="#94a3b8" />
                  </Link>
                </>
              ) : (
                <Link to="/login" className="fm-nav-row" onClick={() => setOpen(false)}>
                  <span className="fm-ico-box" style={{ background: '#eef2ff', color: '#4f46e5' }}>
                    <LogIn size={16} />
                  </span>
                  <div style={{ flex: 1, fontSize: 13.5, fontWeight: 700 }}>Sign In / Create Account</div>
                </Link>
              )}
            </div>

            {/* CLEAN STICKY BOTTOM LOGOUT FOOTER */}
            {userInfo && (
              <div style={{ padding: '10px 14px', borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 10,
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
      </button>
    </div>
  )
}

export default FloatingMenu
