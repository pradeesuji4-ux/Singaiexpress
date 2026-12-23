import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import {
  User, MapPin, Languages, Bell, Shield, Heart, HelpCircle,
  LogOut, ChevronRight, Smartphone, Trash2, Crown, ArrowLeft,
  Check, PhoneCall, MessageCircle, Package
} from 'lucide-react'
import { logout, getAllAddress } from '../actions/userActions'
import { getPaymentSettings } from '../utils/paymentSettings'

function AccountPage() {
  const dispatch = useDispatch()
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const { addresses } = useSelector(state => state.getAllAddressesOfUserReducer || {})
  const payCfg = getPaymentSettings()

  const [activeSheet, setActiveSheet] = useState(null) // 'language' | 'notifications' | 'devices' | 'help'
  const [selectedLang, setSelectedLang] = useState(() => localStorage.getItem('sv_app_lang') || 'English')
  const [notifPrefs, setNotifPrefs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sv_notif_prefs') || 'null') || {
        orders: true,
        reminders: true,
        offers: true,
        feedback: true,
      }
    } catch {
      return { orders: true, reminders: true, offers: true, feedback: true }
    }
  })

  useEffect(() => {
    if (!userInfo) {
      history.replace('/login')
      return
    }
    if (userInfo?.token) {
      dispatch(getAllAddress())
    }
  }, [userInfo, dispatch, history])

  if (!userInfo) return null

  const isSuperAdmin = Boolean(
    userInfo?.is_superuser ||
    userInfo?.admin ||
    userInfo?.is_staff ||
    ['pradeepsivakumar004@gmail.com', 'pradeesuji4@gmail.com'].includes(String(userInfo?.email || '').toLowerCase())
  )

  const handleLangChange = (lang) => {
    setSelectedLang(lang)
    localStorage.setItem('sv_app_lang', lang)
    setActiveSheet(null)
  }

  const toggleNotif = (key) => {
    const next = { ...notifPrefs, [key]: !notifPrefs[key] }
    setNotifPrefs(next)
    localStorage.setItem('sv_notif_prefs', JSON.stringify(next))
  }

  const handleLogout = () => {
    dispatch(logout())
    history.push('/login')
    window.location.reload()
  }

  const rowStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 16px',
    background: '#ffffff',
    borderBottom: '1px solid #f1f5f9',
    textDecoration: 'none',
    color: '#0f172a',
    cursor: 'pointer',
    width: '100%',
    borderTop: 'none',
    borderLeft: 'none',
    borderRight: 'none',
    textAlign: 'left',
  }

  return (
    <div style={{ background: '#f1f3f6', minHeight: '100vh', paddingBottom: 40, fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* TOP PROFILE HEADER */}
      <div style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', padding: '14px 76px 14px 14px' }}>
        <div style={{ maxWidth: 680, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            onClick={() => history.push('/home?business=standard')}
            style={{
              width: 34, height: 34, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc',
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0,
            }}
          >
            <ArrowLeft size={18} />
          </button>
          <div style={{ minWidth: 0 }}>
            <h5 style={{ fontWeight: 800, margin: 0, color: '#0f172a', fontSize: 17 }}>
              Hey! {userInfo.username || 'Shopper'}
            </h5>
            <small style={{ color: '#64748b', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {userInfo.email} · {selectedLang}
            </small>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 680, margin: '0 auto', padding: '12px' }}>
        {/* QUICK ORDERS & WISHLIST TOP PILLS */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
          <Link
            to="/all-orders/"
            style={{
              background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px',
              textDecoration: 'none', color: '#0f172a', display: 'flex', alignItems: 'center', gap: 10, fontWeight: 800, fontSize: 13.5,
            }}
          >
            <Package size={18} color="#2874f0" />
            <span>Orders</span>
          </Link>

          <Link
            to="/wishlist/"
            style={{
              background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 14px',
              textDecoration: 'none', color: '#0f172a', display: 'flex', alignItems: 'center', gap: 10, fontWeight: 800, fontSize: 13.5,
            }}
          >
            <Heart size={18} color="#e11d48" />
            <span>Wishlist</span>
          </Link>
        </div>

        {/* SUPERADMIN CONTROL SHORTCUT */}
        {isSuperAdmin && (
          <Link
            to="/superadmin"
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              background: 'linear-gradient(135deg, #fef9c3, #fde047)', border: '1.5px solid #eab308',
              borderRadius: 14, padding: '13px 16px', marginBottom: 14, textDecoration: 'none', color: '#0f172a',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Crown size={20} color="#854d0e" />
              <div>
                <strong style={{ display: 'block', fontSize: 14 }}>SuperAdmin Control Panel</strong>
                <small style={{ color: '#713f12', fontWeight: 600 }}>Manage 3 Stores, Products, Orders & UPI</small>
              </div>
            </div>
            <ChevronRight size={18} />
          </Link>
        )}

        {/* ACCOUNT SETTINGS CARD (Flipkart Layout: No Saved Cards, Includes Language, Notifications, Devices/Privacy, Wishlist & Help Center) */}
        <div style={{ background: '#ffffff', borderRadius: 14, border: '1px solid #e2e8f0', overflow: 'hidden', marginBottom: 14 }}>
          <div style={{ padding: '14px 16px 8px', fontSize: 15.5, fontWeight: 800, color: '#0f172a' }}>
            Account Settings
          </div>

          <Link to="/account/update/" style={rowStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <User size={19} color="#2874f0" />
              <span style={{ fontSize: 14, fontWeight: 600 }}>Edit Profile</span>
            </div>
            <ChevronRight size={17} color="#94a3b8" />
          </Link>

          <Link to="/all-addresses/" style={rowStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <MapPin size={19} color="#2874f0" />
              <div>
                <span style={{ fontSize: 14, fontWeight: 600, display: 'block' }}>Saved Addresses</span>
                <small style={{ fontSize: 11, color: '#64748b' }}>
                  {Array.isArray(addresses) ? `${addresses.length} saved` : 'Manage delivery locations'}
                </small>
              </div>
            </div>
            <ChevronRight size={17} color="#94a3b8" />
          </Link>

          <button type="button" onClick={() => setActiveSheet('language')} style={rowStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Languages size={19} color="#2874f0" />
              <div>
                <span style={{ fontSize: 14, fontWeight: 600, display: 'block' }}>Select Language</span>
                <small style={{ fontSize: 11, color: '#2874f0', fontWeight: 700 }}>{selectedLang}</small>
              </div>
            </div>
            <ChevronRight size={17} color="#94a3b8" />
          </button>

          <button type="button" onClick={() => setActiveSheet('notifications')} style={rowStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Bell size={19} color="#2874f0" />
              <span style={{ fontSize: 14, fontWeight: 600 }}>Notification Settings</span>
            </div>
            <ChevronRight size={17} color="#94a3b8" />
          </button>

          <button type="button" onClick={() => setActiveSheet('devices')} style={rowStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Smartphone size={19} color="#2874f0" />
              <div>
                <span style={{ fontSize: 14, fontWeight: 600, display: 'block' }}>Manage Devices & Privacy</span>
                <small style={{ fontSize: 11, color: '#64748b' }}>Active session & account privacy</small>
              </div>
            </div>
            <ChevronRight size={17} color="#94a3b8" />
          </button>

          <Link to="/wishlist/" style={rowStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Heart size={19} color="#e11d48" />
              <span style={{ fontSize: 14, fontWeight: 600 }}>My Wishlist</span>
            </div>
            <ChevronRight size={17} color="#94a3b8" />
          </Link>

          <button type="button" onClick={() => setActiveSheet('help')} style={{ ...rowStyle, borderBottom: 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <HelpCircle size={19} color="#059669" />
              <div>
                <span style={{ fontSize: 14, fontWeight: 700, display: 'block', color: '#0f172a' }}>Help Center</span>
                <small style={{ fontSize: 11, color: '#64748b' }}>24/7 Order & Delivery Support ({payCfg.adminPhone})</small>
              </div>
            </div>
            <ChevronRight size={17} color="#94a3b8" />
          </button>
        </div>

        {/* DELETE ACCOUNT & LOG OUT AT THE VERY BOTTOM */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Link
            to="/account/delete/"
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              background: '#ffffff', border: '1px solid #fecaca', borderRadius: 10,
              padding: '11px', fontSize: 13.5, fontWeight: 700, color: '#dc2626', textDecoration: 'none',
            }}
          >
            <Trash2 size={15} />
            <span>Delete Account</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            style={{
              width: '100%', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: 10,
              padding: '12px', fontSize: 14.5, fontWeight: 800, color: '#2874f0',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, cursor: 'pointer',
            }}
          >
            <LogOut size={16} />
            <span>Log Out</span>
          </button>
        </div>
      </div>

      {/* BOTTOM SHEETS FOR LANGUAGE, NOTIFICATION PREFERENCES, DEVICES & HELP CENTER */}
      {activeSheet && (
        <div
          onClick={() => setActiveSheet(null)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.58)',
            zIndex: 1060, display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%', maxWidth: 520, background: '#ffffff',
              borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: '18px 16px 26px',
            }}
          >
            {activeSheet === 'language' && (
              <>
                <h5 className="fw-bold mb-1">Select Language</h5>
                <p className="small text-muted mb-3">Choose your preferred app language</p>
                <div className="d-flex flex-column gap-2">
                  {[
                    { code: 'English', native: 'English' },
                    { code: 'Tamil', native: 'தமிழ் (Tamil)' },
                    { code: 'Hindi', native: 'हिंदी (Hindi)' },
                  ].map(l => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => handleLangChange(l.code)}
                      className="p-3 rounded-3 border d-flex align-items-center justify-content-between text-start"
                      style={{
                        background: selectedLang === l.code ? '#eff6ff' : '#ffffff',
                        borderColor: selectedLang === l.code ? '#2874f0' : '#e2e8f0',
                      }}
                    >
                      <strong style={{ fontSize: 14.5 }}>{l.native}</strong>
                      {selectedLang === l.code && <Check size={18} color="#2874f0" />}
                    </button>
                  ))}
                </div>
              </>
            )}

            {activeSheet === 'notifications' && (
              <>
                <h5 className="fw-bold mb-1">Notification Preferences</h5>
                <p className="small text-muted mb-3">Get notifications on your mobile</p>
                {[
                  { key: 'orders', title: 'My Orders', sub: 'Latest updates on your orders' },
                  { key: 'reminders', title: 'Reminders', sub: 'Price Drops, Back-in-stock Products, etc.' },
                  { key: 'offers', title: 'New Offers', sub: 'Top Deals & 1-Hour Express combos' },
                  { key: 'feedback', title: 'Feedback and Review', sub: 'Rating and Reviews for your purchase' },
                ].map(item => (
                  <label
                    key={item.key}
                    className="d-flex align-items-start gap-3 py-2 border-bottom"
                    style={{ cursor: 'pointer' }}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(notifPrefs[item.key])}
                      onChange={() => toggleNotif(item.key)}
                      style={{ width: 18, height: 18, marginTop: 3, accentColor: '#2874f0' }}
                    />
                    <div>
                      <strong className="d-block small text-dark">{item.title}</strong>
                      <small className="text-muted">{item.sub}</small>
                    </div>
                  </label>
                ))}
                <button type="button" onClick={() => setActiveSheet(null)} className="btn btn-primary w-100 fw-bold mt-3">
                  Done
                </button>
              </>
            )}

            {activeSheet === 'devices' && (
              <>
                <h5 className="fw-bold mb-1">Manage Devices & Privacy</h5>
                <p className="small text-muted mb-3">Your account is secured with encrypted JWT session</p>
                <div className="p-3 rounded-3 border bg-light mb-3">
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <Shield size={16} color="#059669" />
                    <strong className="small">Current Device (Active Now)</strong>
                  </div>
                  <small className="text-muted d-block">{navigator.userAgent.slice(0, 72)}...</small>
                </div>
                <button type="button" onClick={handleLogout} className="btn btn-outline-danger w-100 fw-bold">
                  Sign Out From This Device
                </button>
              </>
            )}

            {activeSheet === 'help' && (
              <>
                <h5 className="fw-bold mb-1">Help Center</h5>
                <p className="small text-muted mb-3">Need help with an order, payment, or delivery?</p>
                <div className="d-flex flex-column gap-2">
                  <a
                    href={`https://wa.me{payCfg.adminWhatsapp || '917845090255'}?text=${encodeURIComponent('Hello! I need help with my SingaiExpress / ShopVerse order.')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-success fw-bold py-2.5 d-flex align-items-center justify-content-center gap-2"
                  >
                    <MessageCircle size={18} />
                    <span>Chat on WhatsApp ({payCfg.adminPhone})</span>
                  </a>
                  <a
                    href={`tel:${payCfg.adminPhone || '7845090255'}`}
                    className="btn btn-outline-primary fw-bold py-2.5 d-flex align-items-center justify-content-center gap-2"
                  >
                    <PhoneCall size={18} />
                    <span>Call Customer Support ({payCfg.adminPhone})</span>
                  </a>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default AccountPage
