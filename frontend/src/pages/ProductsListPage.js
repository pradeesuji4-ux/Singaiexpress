import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, Link, useHistory } from 'react-router-dom'
import { addToCart, removeFromCart } from '../actions/cartActions'
import {
  Search, Clock, Zap, Flame, Sparkles, MapPin, ChevronRight, Home as HomeIcon, AlertTriangle,
  ShoppingBag, ShoppingBasket, Utensils, SlidersHorizontal,
  ArrowRight, Plus, Minus, Gift, RotateCcw, CalendarClock, Newspaper,
  Truck, ShieldCheck, CheckCircle2
} from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { getStoreOffers } from '../utils/storeOffers'
import { getDeliveryAreas } from '../utils/deliveryAreas'
import AddressPickerSheet from '../components/AddressPickerSheet'
import { getAllAddress } from '../actions/userActions'
import { AuthAlertPopup } from '../utils/authAlert'
import { ProductArtwork } from '../components/ProductArtwork'

const STORE_THEMES = {
  standard: {
    title: 'ShopVerse Marketplace',
    tagline: 'Mobiles, Fashion, Electronics & Home Essentials',
    pageBg: '#f4f6fb',
    heroGrad: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 48%, #4338ca 100%)',
    cardBorder: '#e0e7ff',
    cardShadow: '0 8px 22px rgba(79, 70, 229, 0.09)',
    accent: '#6366f1',
    accentDark: '#4f46e5',
    softBg: '#eef2ff',
    ph: 'Search mobiles, watches, fashion, home...',
    Icon: Clock,
    etaBadge: '2-Day Delivery',
    pillars: [
      { icon: Truck, label: '2-Day Delivery' },
      { icon: ShieldCheck, label: '100% Genuine' },
      { icon: CheckCircle2, label: 'UPI & COD' },
    ],
    budgets: [
      { id: 'all', label: 'All' },
      { id: 'under_499', label: '≤ ₹499' },
      { id: 'under_999', label: '≤ ₹999' },
      { id: 'under_2499', label: '≤ ₹2,499' },
    ],
  },
  daily_needs: {
    title: 'SingaiExpress Daily Needs',
    tagline: 'Farm Fresh Milk, Eggs, Fruits, Vegetables & Groceries',
    pageBg: '#f2fbf7',
    heroGrad: 'linear-gradient(135deg, #022c22 0%, #064e3b 50%, #059669 100%)',
    cardBorder: '#d1fae5',
    cardShadow: '0 8px 22px rgba(5, 150, 105, 0.09)',
    accent: '#10b981',
    accentDark: '#059669',
    softBg: '#ecfdf5',
    ph: 'Search milk, eggs, bread, fruits, rice...',
    Icon: Zap,
    etaBadge: '60 Mins',
    pillars: [
      { icon: Zap, label: '60-Min Express' },
      { icon: CheckCircle2, label: 'Morning Fresh' },
      { icon: ShieldCheck, label: 'Hygienic Pack' },
    ],
    budgets: [
      { id: 'all', label: 'All' },
      { id: 'under_99', label: '≤ ₹99' },
      { id: 'under_299', label: '≤ ₹299' },
      { id: 'under_599', label: '≤ ₹599' },
    ],
  },
  nightbite: {
    title: 'NightBite Cravings',
    tagline: 'Hot Grilled Burgers, Mint Mojitos, Sandwiches & Shakes',
    pageBg: '#fff7f8',
    heroGrad: 'linear-gradient(135deg, #1f0610 0%, #881337 50%, #e11d48 100%)',
    cardBorder: '#ffe4e6',
    cardShadow: '0 8px 22px rgba(225, 29, 72, 0.09)',
    accent: '#f43f5e',
    accentDark: '#e11d48',
    softBg: '#fff1f2',
    ph: 'Search burgers, mojitos, sandwiches, pizza...',
    Icon: Flame,
    etaBadge: '45 Mins',
    pillars: [
      { icon: Flame, label: 'Cooked Fresh' },
      { icon: Zap, label: 'Hot 45m Delivery' },
      { icon: ShieldCheck, label: 'Clean Kitchen' },
    ],
    budgets: [
      { id: 'all', label: 'All' },
      { id: 'under_99', label: '≤ ₹99' },
      { id: 'under_199', label: '≤ ₹199' },
      { id: 'under_349', label: '≤ ₹349' },
    ],
  },
}

function ProductsListPage() {
  const dispatch = useDispatch()
  const location = useLocation()
  const history = useHistory()
  const bType = new URLSearchParams(location.search).get('business') || localStorage.getItem('sv_active_store') || 'standard'
  const theme = STORE_THEMES[bType] || STORE_THEMES.standard
  const StatusIcon = theme.Icon

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const cartItems = useSelector(state => state.cartReducer?.cartItems || [])

  const { addresses } = useSelector(state => state.getAllAddressesOfUserReducer || {})
  const [addrSheetOpen, setAddrSheetOpen] = useState(false)
  const [selectedLocation, setSelectedLocation] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('sv_selected_loc_v1') || 'null')
      if (saved && saved.title) return saved
    } catch {}
    return {
      id: 'default-singampunari',
      tag: 'HOME',
      title: 'Singampunari Royal Mobiles, Singampunari',
      subtitle: 'Singampunari & surrounding areasSingampunari 630502',
      deliverable: true,
      distanceKm: 0,
      warning: '',
    }
  })
  const selectedArea = selectedLocation?.title || 'Singampunari'

  useEffect(() => {
    if (userInfo?.token) {
      dispatch(getAllAddress())
    }
  }, [dispatch, userInfo])

  useEffect(() => {
    if (Array.isArray(addresses) && addresses.length > 0 && selectedLocation?.id === 'default-singampunari') {
      const def = addresses.find(a => a.is_default) || addresses[0]
      const fullStr = [def.house_no, def.landmark, def.city, def.state].filter(Boolean).join(', ')
      const is5km = `${fullStr} ${def.pin_code}`.toLowerCase().match(/singampunari|kannamangalapatti|kalappur|kottai|mallakottai|630502|630501/)
      const nextLoc = {
        id: def.id,
        tag: 'HOME',
        title: `${def.house_no}, ${def.city}`,
        subtitle: `${fullStr} - ${def.pin_code}`,
        deliverable: Boolean(is5km),
        warning: is5km ? '' : 'Not deliverable for this addressNot Deliverable.',
      }
      setSelectedLocation(nextLoc)
      localStorage.setItem('sv_selected_loc_v1', JSON.stringify(nextLoc))
    }
  }, [addresses, selectedLocation?.id])

  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [catSlug, setCatSlug] = useState('')
  const [q, setQ] = useState('')
  const [sortBy, setSortBy] = useState('featured')
  const [budgetCap, setBudgetCap] = useState('all')
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [showFilterMenu, setShowFilterMenu] = useState(false)
  const [alert, setAlert] = useState(null)

  const [, setTimingTick] = useState(0)
  useEffect(() => {
    const refreshTiming = () => setTimingTick(t => t + 1)
    window.addEventListener('focus', refreshTiming)
    window.addEventListener('storage', refreshTiming)
    window.addEventListener('sv-timing-updated', refreshTiming)
    return () => {
      window.removeEventListener('focus', refreshTiming)
      window.removeEventListener('storage', refreshTiming)
      window.removeEventListener('sv-timing-updated', refreshTiming)
    }
  }, [])
  const liveStatus = getStoreStatus(bType)
  const currentOffer = getStoreOffers()[bType] || {}
  const getTok = () => userInfo?.token || (() => { try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' } })()
  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`

  useEffect(() => {
    localStorage.setItem('sv_active_store', bType)
    setCatSlug('')
    setCategories([])
    setProducts([])
    setQ('')
    setSortBy('featured')
    setBudgetCap('all')
  }, [bType])

  useEffect(() => {
    const tok = getTok()
    const curl = `${apiBase}/api/categories/?business_type=${encodeURIComponent(bType)}`
    axios.get(curl, tok ? { headers: { Authorization: `Bearer ${tok}` } } : {})
      .then(r => setCategories(Array.isArray(r.data) ? r.data : (r.data?.results || [])))
      .catch(() => axios.get(curl).then(r2 => setCategories(Array.isArray(r2.data) ? r2.data : (r2.data?.results || []))).catch(() => setCategories([])))
  }, [bType, userInfo?.token])

  useEffect(() => {
    setLoading(true)
    const tok = getTok()
    const cq = catSlug ? `&category=${encodeURIComponent(catSlug)}` : ''
    const url = `${apiBase}/api/products/?business_type=${encodeURIComponent(bType)}${cq}`
    axios.get(url, tok ? { headers: { Authorization: `Bearer ${tok}` } } : {})
      .then(r => setProducts(Array.isArray(r.data) ? r.data : (r.data?.results || [])))
      .catch(() => axios.get(url).then(r2 => setProducts(Array.isArray(r2.data) ? r2.data : (r2.data?.results || []))).catch(() => setProducts([])))
      .finally(() => setLoading(false))
  }, [bType, catSlug, userInfo?.token])

  const handleLocationPicked = (locObj) => {
    setSelectedLocation(locObj)
    localStorage.setItem('sv_selected_loc_v1', JSON.stringify(locObj))
    localStorage.setItem('sv_delivery_area', locObj.title)
    if (locObj.deliverable) {
      setAlert({ type: 'success', title: 'Delivery Address Set', message: locObj.title, id: Date.now() })
    } else {
      setAlert({ type: 'error', title: 'Not Deliverable', message: locObj.warning, id: Date.now() })
    }
  }

  let list = products.filter(p => !q.trim() || (p.name || '').toLowerCase().includes(q.toLowerCase()) || (p.description || '').toLowerCase().includes(q.toLowerCase()))
  if (onlyInStock) list = list.filter(p => Number(p.stock || 0) > 0)
  if (budgetCap.startsWith('under_')) {
    const maxVal = Number(budgetCap.replace('under_', ''))
    if (!Number.isNaN(maxVal)) list = list.filter(p => Number(p.price) <= maxVal)
  }
  if (sortBy === 'price_asc') list = [...list].sort((a, b) => Number(a.price) - Number(b.price))
  if (sortBy === 'price_desc') list = [...list].sort((a, b) => Number(b.price) - Number(a.price))

  const getCartQty = (prodId) => {
    const found = cartItems.find(x => String(x.id || x.product) === String(prodId))
    return Number(found?.qty || 0)
  }

  const storeCartItems = cartItems.filter(item => (item.business_type || 'standard') === bType)
  const storeCartCount = storeCartItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)
  const storeCartTotal = storeCartItems.reduce((sum, item) => sum + Number(item.qty || 0) * Number(item.price || 0), 0)

  const handleIncrement = (e, p, currentQty) => {
    e.preventDefault(); e.stopPropagation()
    if (selectedLocation && selectedLocation.deliverable === false) {
      setAlert({ type: 'error', title: 'Not Deliverable', message: selectedLocation.warning || 'Not Deliverable', id: Date.now() })
      return
    }
    if (!liveStatus.isOpen) {
      setAlert({ type: 'error', title: 'Store Closed', message: `Open during ${liveStatus.config.hoursText}.`, id: Date.now() })
      return
    }
    const maxStock = Number(p.stock || 0)
    if (currentQty + 1 > maxStock) {
      setAlert({ type: 'info', title: 'Max Stock Reached', message: `Only ${maxStock} units available.`, id: Date.now() })
      return
    }
    dispatch(addToCart({
      id: p.id,
      name: p.name,
      image: p.image_data || p.image || '',
      price: p.price,
      stock: p.stock,
      business_type: bType,
    }, currentQty + 1))
    if (currentQty === 0) {
      setAlert({ type: 'success', title: 'Added to Cart', message: `${p.name} added!`, id: Date.now() })
    }
  }

  const handleDecrement = (e, p, currentQty) => {
    e.preventDefault(); e.stopPropagation()
    if (currentQty <= 1) {
      dispatch(removeFromCart(p.id, bType))
    } else {
      dispatch(addToCart({
        id: p.id,
        name: p.name,
        image: p.image_data || p.image || '',
        price: p.price,
        stock: p.stock,
        business_type: bType,
      }, currentQty - 1))
    }
  }

  const resetAllFilters = () => {
    setQ('')
    setCatSlug('')
    setBudgetCap('all')
    setOnlyInStock(false)
    setSortBy('featured')
  }

  const hasActiveFilters = Boolean(q.trim() || catSlug || budgetCap !== 'all' || onlyInStock || sortBy !== 'featured')

  return (
    <div style={{ background: theme.pageBg, minHeight: '100vh', paddingBottom: 152, fontFamily: 'system-ui, -apple-system, sans-serif', transition: 'background 0.3s ease' }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />
      <AddressPickerSheet
        open={addrSheetOpen}
        onClose={() => setAddrSheetOpen(false)}
        selectedLocation={selectedLocation}
        onSelectLocation={handleLocationPicked}
      />

      {/* 1. STICKY DELIVERY AREA + 3-STORE SWITCHER BAR */}
      <header style={{
        background: 'rgba(255, 255, 255, 0.96)',
        backdropFilter: 'blur(14px)',
        borderBottom: '1px solid #e2e8f0',
        position: 'sticky',
        top: 0,
        zIndex: 25,
        boxShadow: '0 2px 12px rgba(15, 23, 42, 0.04)',
      }}>
        <button
          type="button"
          onClick={() => setAddrSheetOpen(true)}
          style={{
            width: '100%',
            background: selectedLocation?.deliverable === false ? '#7f1d1d' : '#090d16',
            color: '#f8fafc',
            border: 'none',
            padding: '7px 76px 7px 12px',
            fontSize: 11.5,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <HomeIcon size={13} color="#38bdf8" style={{ flexShrink: 0 }} />
          <span style={{ fontWeight: 900, color: '#38bdf8', fontSize: 10.5, letterSpacing: '0.03em', flexShrink: 0 }}>
            {selectedLocation?.tag || 'HOME'}
          </span>
          <span style={{ fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {selectedLocation?.title || 'Singampunari Royal Mobiles, Singampunari'}
          </span>
          <ChevronRight size={14} color="#94a3b8" style={{ flexShrink: 0 }} />
        </button>

        {selectedLocation?.deliverable === false && (
          <div style={{
            background: '#fef2f2',
            borderBottom: '1px solid #fecaca',
            color: '#b91c1c',
            padding: '6px 76px 6px 12px',
            fontSize: 11,
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            gap: 5,
          }}>
            <AlertTriangle size={13} style={{ flexShrink: 0 }} />
            <span>Not deliverable for this addressNot Deliverable</span>
          </div>
        )}

        <div style={{ padding: '6px 76px 7px 12px' }}>
          <div style={{
            maxWidth: 1080,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 5,
            background: '#e2e8f0',
            padding: 3,
            borderRadius: 12,
          }}>
            {[
              { id: 'standard', label: 'ShopVerse', sub: '2 Days', icon: ShoppingBag, color: '#4f46e5' },
              { id: 'daily_needs', label: 'Daily Needs', sub: '60 Mins', icon: ShoppingBasket, color: '#059669' },
              { id: 'nightbite', label: 'NightBite', sub: 'Hot 45m', icon: Utensils, color: '#e11d48' },
            ].map(tab => {
              const TabIcon = tab.icon
              const active = bType === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => history.push(`/home?business=${tab.id}`)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                    padding: '5px 4px',
                    borderRadius: 9,
                    border: 'none',
                    cursor: 'pointer',
                    background: active ? '#ffffff' : 'transparent',
                    color: active ? tab.color : '#475569',
                    boxShadow: active ? '0 2px 8px rgba(15,23,42,0.08)' : 'none',
                    transition: 'all 0.2s ease',
                    minWidth: 0,
                  }}
                >
                  <TabIcon size={13} style={{ flexShrink: 0 }} />
                  <div style={{ textAlign: 'left', lineHeight: 1.1, overflow: 'hidden' }}>
                    <div style={{ fontSize: 10, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {tab.label}
                    </div>
                    <div style={{ fontSize: 8, fontWeight: 700, opacity: 0.8 }}>{tab.sub}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {/* 2. CLOSED STORE ANIMATED SCREEN OR LIVE STORE CONTENT */}
      {!liveStatus.isOpen ? (
        <div style={{ maxWidth: 680, margin: '18px auto 28px', padding: '0 14px' }}>
          <style>{`
            @keyframes floatMoonSun {
              0%, 100% { transform: translateY(0px) rotate(0deg); }
              50% { transform: translateY(-6px) rotate(6deg); }
            }
            @keyframes sunRayPulse {
              0%, 100% { box-shadow: 0 0 0 0 rgba(250, 204, 21, 0.45); }
              50% { box-shadow: 0 0 0 14px rgba(250, 204, 21, 0); }
            }
            @keyframes signSwing {
              0%, 100% { transform: rotate(-2deg); }
              50% { transform: rotate(2deg); }
            }
            @keyframes tickerSlide {
              0% { opacity: 0.75; transform: translateX(0px); }
              50% { opacity: 1; transform: translateX(4px); }
              100% { opacity: 0.75; transform: translateX(0px); }
            }
          `}</style>

          <div style={{
            background: theme.heroGrad,
            borderRadius: 24,
            padding: '24px 18px',
            color: '#ffffff',
            textAlign: 'center',
            boxShadow: '0 20px 44px rgba(15, 23, 42, 0.25)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, marginBottom: 12 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 14,
                background: 'rgba(15, 23, 42, 0.45)', border: '1px solid rgba(255,255,255,0.18)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                animation: 'floatMoonSun 3.2s ease-in-out infinite',
              }}>
                <span style={{ fontSize: 20 }}>🌙</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 4, animation: 'tickerSlide 1.8s ease-in-out infinite' }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(255,255,255,0.4)' }} />
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'rgba(255,255,255,0.7)' }} />
                <ArrowRight size={15} color="#fde047" />
              </div>

              <div style={{
                width: 52, height: 52, borderRadius: 16,
                background: 'linear-gradient(135deg, rgba(250,204,21,0.28), rgba(249,115,22,0.28))',
                border: '1.5px solid rgba(253, 224, 71, 0.55)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                animation: 'sunRayPulse 2.4s infinite',
              }}>
                <span style={{ fontSize: 26 }}>{bType === 'nightbite' ? '🔥' : '☀️'}</span>
              </div>
            </div>

            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'rgba(239, 68, 68, 0.28)', border: '1px solid rgba(252, 165, 165, 0.5)',
              color: '#fecaca', fontSize: 10.5, fontWeight: 900, padding: '4px 12px', borderRadius: 999,
              marginBottom: 8, animation: 'signSwing 3s ease-in-out infinite',
            }}>
              🔒 CLOSED NOW · SEE YOU TOMORROW!
            </div>

            <h2 style={{ fontSize: 'clamp(22px, 5vw, 28px)', fontWeight: 900, margin: '0 0 6px' }}>{theme.title}</h2>

            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              background: '#ffffff', color: theme.accentDark,
              fontSize: 13, fontWeight: 900, padding: '8px 16px', borderRadius: 12,
              marginTop: 4, marginBottom: 16, boxShadow: '0 8px 20px rgba(0,0,0,0.2)',
            }}>
              <CalendarClock size={16} />
              <span>{liveStatus.nextOpenLabel}</span>
            </div>

            <div style={{
              background: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.16)', borderRadius: 16,
              padding: '14px', textAlign: 'left', marginBottom: 16,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 900, color: '#fde047' }}>
                  <Newspaper size={13} /> STORE BULLETIN & NEWS
                </span>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8' }}>{selectedArea}</span>
              </div>

              <p style={{ fontSize: 12.5, lineHeight: 1.5, color: '#f8fafc', fontWeight: 600, margin: '0 0 10px' }}>
                {liveStatus.config.closedNews}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11, color: '#e2e8f0' }}>
                {bType === 'daily_needs' ? (
                  <>
                    <div>🥛 Fresh morning milk, country eggs & bakery restocked before opening.</div>
                    <div>🥬 Farm-fresh vegetables & fruits delivered within 60 mins in {selectedArea}.</div>
                  </>
                ) : (
                  <>
                    <div>🍔 Hot grilled burgers, club sandwiches & fries cooked fresh to order.</div>
                    <div>🍹 Chilled mint mojitos & thick shakes delivered in 45–60 mins in {selectedArea}.</div>
                  </>
                )}
              </div>
            </div>

            {(() => {
              const other1Hr = bType === 'daily_needs' ? 'nightbite' : 'daily_needs'
              const otherStatus = getStoreStatus(other1Hr)
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {otherStatus.isOpen && (
                    <button
                      type="button"
                      onClick={() => history.push(`/home?business=${other1Hr}`)}
                      style={{
                        width: '100%', padding: '13px 18px', borderRadius: 14, border: 'none',
                        background: other1Hr === 'nightbite'
                          ? 'linear-gradient(135deg, #e11d48, #f43f5e)'
                          : 'linear-gradient(135deg, #059669, #10b981)',
                        color: '#ffffff',
                        fontSize: 13.5, fontWeight: 800, cursor: 'pointer',
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                        boxShadow: '0 8px 20px rgba(0,0,0,0.2)',
                      }}
                    >
                      {other1Hr === 'nightbite' ? <Flame size={16} /> : <Zap size={16} />}
                      <span>
                        {other1Hr === 'nightbite'
                          ? 'NightBite is OPEN · Order Hot Food (45m) →'
                          : 'Daily Needs is OPEN · Order Groceries (60m) →'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => history.push('/home?business=standard')}
                    style={{
                      width: '100%', padding: '12px 18px', borderRadius: 14,
                      border: '1px solid rgba(255,255,255,0.28)',
                      background: 'rgba(15, 23, 42, 0.55)', color: '#ffffff',
                      fontSize: 13, fontWeight: 800, cursor: 'pointer',
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    }}
                  >
                    <ShoppingBag size={16} />
                    <span>Browse 24/7 ShopVerse Marketplace →</span>
                  </button>
                </div>
              )
            })()}
          </div>
        </div>
      ) : (
        <>
          {/* STORE-TAILORED HERO & SEARCH */}
          <section style={{
            background: theme.heroGrad,
            color: '#ffffff',
            padding: '14px 14px 16px',
          }}>
            <div style={{ maxWidth: 1080, margin: '0 auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 6 }}>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  background: 'rgba(255, 255, 255, 0.14)',
                  padding: '3px 9px', borderRadius: 999, fontSize: 10, fontWeight: 800,
                }}>
                  <StatusIcon size={11} /> {liveStatus.statusLabel.replace(/^Force\s+/i, '')}
                </span>
                <span style={{ fontSize: 10, fontWeight: 700, opacity: 0.85 }}>{liveStatus.config.hoursText}</span>
              </div>

              <h1 style={{ fontSize: 'clamp(20px, 4.8vw, 27px)', fontWeight: 900, margin: '0 0 2px', letterSpacing: '-0.02em' }}>
                {theme.title}
              </h1>
              <p style={{ fontSize: 11.5, opacity: 0.9, margin: '0 0 10px' }}>{theme.tagline}</p>

              {/* Search Input */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: '#ffffff', borderRadius: 11, padding: '8px 11px',
                maxWidth: 640, boxShadow: '0 6px 18px rgba(0, 0, 0, 0.18)',
                marginBottom: 10,
              }}>
                <Search size={15} color="#64748b" style={{ flexShrink: 0 }} />
                <input
                  type="text"
                  placeholder={theme.ph}
                  value={q}
                  onChange={e => setQ(e.target.value)}
                  style={{ border: 'none', outline: 'none', width: '100%', fontSize: 13, color: '#0f172a', background: 'transparent' }}
                />
                {q && (
                  <button type="button" onClick={() => setQ('')} style={{ border: 'none', background: 'transparent', color: '#64748b', fontWeight: 700, fontSize: 11, cursor: 'pointer' }}>
                    Clear
                  </button>
                )}
              </div>

              {/* 3 Store Guarantee Pillars */}
              <div className="sv-cats" style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 0, marginBottom: 0 }}>
                {theme.pillars.map(pil => {
                  const PIcon = pil.icon
                  return (
                    <span
                      key={pil.label}
                      style={{
                        flexShrink: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        background: 'rgba(255,255,255,0.1)',
                        border: '1px solid rgba(255,255,255,0.15)',
                        padding: '3.5px 9px',
                        borderRadius: 999,
                        fontSize: 10,
                        fontWeight: 700,
                      }}
                    >
                      <PIcon size={11} color="#fde047" /> {pil.label}
                    </span>
                  )
                })}
              </div>
            </div>
          </section>

          {/* DYNAMIC OFFERS STRIP */}
          <div style={{ maxWidth: 1080, margin: '10px auto 0', padding: '0 12px' }}>
            <div style={{
              background: currentOffer.active ? theme.heroGrad : '#ffffff',
              color: currentOffer.active ? '#ffffff' : '#0f172a',
              borderRadius: 12,
              padding: '8px 12px',
              border: currentOffer.active ? '1px solid rgba(255,255,255,0.2)' : `1px dashed ${theme.accent}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                <div style={{
                  width: 30, height: 30, borderRadius: 9,
                  background: currentOffer.active ? 'rgba(255,255,255,0.16)' : theme.softBg,
                  color: currentOffer.active ? '#fde047' : theme.accentDark,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <Gift size={15} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{
                      fontSize: 9, fontWeight: 900, padding: '1.5px 6px', borderRadius: 999,
                      background: currentOffer.active ? '#facc15' : theme.softBg,
                      color: currentOffer.active ? '#0f172a' : theme.accentDark,
                    }}>
                      {currentOffer.active ? (currentOffer.badge || 'OFFER') : 'OFFERS'}
                    </span>
                    <strong style={{ fontSize: 12, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {currentOffer.title || 'Offers Coming Soon!'}
                    </strong>
                  </div>
                  <div style={{ fontSize: 10.5, opacity: 0.78, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {currentOffer.subtitle}
                  </div>
                </div>
              </div>

              {currentOffer.active && currentOffer.code && (
                <span style={{
                  flexShrink: 0, background: 'rgba(255,255,255,0.16)', border: '1px dashed rgba(255,255,255,0.45)',
                  padding: '3px 8px', borderRadius: 7, fontSize: 10, fontWeight: 900,
                }}>
                  {currentOffer.code}
                </span>
              )}
            </div>
          </div>

          {/* CATALOG & STORE-SPECIFIC PRODUCT CARDS */}
          <main style={{ maxWidth: 1080, margin: '0 auto', padding: '10px 12px' }}>
            {/* UNIFIED SINGLE-ROW: [Filter Button] -> [All] -> [Categories] */}
            {(() => {
              const activeFilterCount = (budgetCap !== 'all' ? 1 : 0) + (onlyInStock ? 1 : 0) + (sortBy !== 'featured' ? 1 : 0)
              return (
                <div style={{ marginBottom: 12 }}>
                  <div className="sv-cats" style={{ display: 'flex', alignItems: 'center', gap: 7, overflowX: 'auto', paddingBottom: 2, paddingRight: 20, marginBottom: 0 }}>
                    {/* 1. LEFTMOST FILTER ICON BUTTON */}
                    <button
                      type="button"
                      onClick={() => setShowFilterMenu(!showFilterMenu)}
                      style={{
                        flexShrink: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        borderRadius: 999,
                        padding: '6px 12px',
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                        border: (showFilterMenu || activeFilterCount > 0) ? `1.5px solid ${theme.accentDark}` : '1px solid #cbd5e1',
                        background: (showFilterMenu || activeFilterCount > 0) ? theme.softBg : '#ffffff',
                        color: (showFilterMenu || activeFilterCount > 0) ? theme.accentDark : '#0f172a',
                      }}
                    >
                      <SlidersHorizontal size={13} />
                      <span>Filter</span>
                      {activeFilterCount > 0 && (
                        <span style={{
                          background: theme.accentDark,
                          color: '#ffffff',
                          fontSize: 9.5,
                          fontWeight: 900,
                          padding: '1px 6px',
                          borderRadius: 999,
                        }}>
                          {activeFilterCount}
                        </span>
                      )}
                    </button>

                    {/* 2. ALL CHIP */}
                    <button
                      type="button"
                      onClick={() => setCatSlug('')}
                      style={{
                        flexShrink: 0,
                        borderRadius: 999,
                        padding: '6px 13px',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        border: catSlug === '' ? `1.5px solid ${theme.accentDark}` : '1px solid #cbd5e1',
                        background: catSlug === '' ? theme.accentDark : '#ffffff',
                        color: catSlug === '' ? '#ffffff' : '#334155',
                      }}
                    >
                      <Sparkles size={11} style={{ marginRight: 3 }} /> All
                    </button>

                    {/* 3. CATEGORY CHIPS (Men, Women, etc.) */}
                    {categories.map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCatSlug(c.slug)}
                        style={{
                          flexShrink: 0,
                          borderRadius: 999,
                          padding: '6px 13px',
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                          border: catSlug === c.slug ? `1.5px solid ${theme.accentDark}` : '1px solid #cbd5e1',
                          background: catSlug === c.slug ? theme.accentDark : '#ffffff',
                          color: catSlug === c.slug ? '#ffffff' : '#334155',
                        }}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>

                  {/* COLLAPSIBLE FILTER SUBTOPICS MENU */}
                  {showFilterMenu && (
                    <div style={{
                      marginTop: 8,
                      background: '#ffffff',
                      border: `1.5px solid ${theme.cardBorder}`,
                      borderRadius: 16,
                      padding: '12px 14px',
                      boxShadow: '0 10px 26px rgba(15, 23, 42, 0.1)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                        <strong style={{ fontSize: 12.5, color: '#0f172a' }}>
                          Filter & Sort ({list.length} {list.length === 1 ? 'item' : 'items'})
                        </strong>
                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={resetAllFilters}
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 800,
                              padding: '3px 9px', borderRadius: 7, border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', cursor: 'pointer',
                            }}
                          >
                            <RotateCcw size={11} /> Clear All
                          </button>
                        )}
                      </div>

                      {/* Subtopic 1: Price Range */}
                      <div style={{ marginBottom: 10 }}>
                        <div style={{ fontSize: 10.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: 5 }}>
                          Price Budget
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {theme.budgets.map(b => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => setBudgetCap(b.id)}
                              style={{
                                fontSize: 11, fontWeight: 700, padding: '4px 11px', borderRadius: 999, cursor: 'pointer',
                                border: budgetCap === b.id ? `1.5px solid ${theme.accentDark}` : '1px solid #e2e8f0',
                                background: budgetCap === b.id ? theme.softBg : '#f8fafc',
                                color: budgetCap === b.id ? theme.accentDark : '#475569',
                              }}
                            >
                              {b.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Subtopic 2: Sort By */}
                      <div style={{ marginBottom: 10 }}>
                        <div style={{ fontSize: 10.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: 5 }}>
                          Sort By
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {[
                            { id: 'featured', label: 'Featured' },
                            { id: 'price_asc', label: 'Price: Low → High' },
                            { id: 'price_desc', label: 'Price: High → Low' },
                          ].map(sOpt => (
                            <button
                              key={sOpt.id}
                              type="button"
                              onClick={() => setSortBy(sOpt.id)}
                              style={{
                                fontSize: 11, fontWeight: 700, padding: '4px 11px', borderRadius: 999, cursor: 'pointer',
                                border: sortBy === sOpt.id ? `1.5px solid ${theme.accentDark}` : '1px solid #e2e8f0',
                                background: sortBy === sOpt.id ? theme.softBg : '#f8fafc',
                                color: sortBy === sOpt.id ? theme.accentDark : '#475569',
                              }}
                            >
                              {sOpt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Subtopic 3: Availability + Apply Button */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#0f172a', cursor: 'pointer', margin: 0 }}>
                          <input
                            type="checkbox"
                            checked={onlyInStock}
                            onChange={(e) => setOnlyInStock(e.target.checked)}
                            style={{ width: 15, height: 15, accentColor: theme.accentDark }}
                          />
                          <span>In Stock Only</span>
                        </label>

                        <button
                          type="button"
                          onClick={() => setShowFilterMenu(false)}
                          style={{
                            border: 'none',
                            borderRadius: 9,
                            padding: '6px 16px',
                            fontSize: 12,
                            fontWeight: 800,
                            background: theme.accentDark,
                            color: '#ffffff',
                            cursor: 'pointer',
                          }}
                        >
                          Done
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })()}

            {/* STORE-SPECIFIC PRODUCT LAYOUTS */}
            {loading ? (
              <div className="bg-white rounded-4 p-4 text-center border shadow-sm">
                <div className="spinner-border spinner-border-sm text-primary mb-2" role="status" />
                <div className="small fw-bold text-secondary">Loading {theme.title}...</div>
              </div>
            ) : list.length === 0 ? (
              <div className="bg-white rounded-4 p-4 text-center border shadow-sm">
                <h6 className="fw-bold text-dark mb-1">No matching products found</h6>
                <p className="text-muted small mb-2">Try clearing filters or check another category.</p>
                {hasActiveFilters && (
                  <button type="button" onClick={resetAllFilters} className="btn btn-sm btn-primary fw-bold px-3">
                    Reset Filters
                  </button>
                )}
              </div>
            ) : bType === 'nightbite' ? (
              /* LAYOUT 3: NIGHTBITE FOOD MENU CARDS (Dish Info Left + Photo & Floating ADD Button Right) */
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {list.map(p => {
                  const stock = Number(p.stock || 0)
                  const qty = getCartQty(p.id)
                  return (
                    <Link
                      key={p.id}
                      to={`/product/${p.id}/`}
                      style={{
                        background: '#ffffff',
                        borderRadius: 16,
                        padding: '12px',
                        border: `1px solid ${theme.cardBorder}`,
                        boxShadow: theme.cardShadow,
                        textDecoration: 'none',
                        color: 'inherit',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                          <span style={{ width: 13, height: 13, border: '1.5px solid #059669', borderRadius: 3, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#059669' }} />
                          </span>
                          <span style={{ fontSize: 10, fontWeight: 800, color: '#b45309', background: '#fef3c7', padding: '1.5px 6px', borderRadius: 5 }}>
                            ★ 4.6 · {theme.etaBadge}
                          </span>
                        </div>
                        <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: '0 0 3px' }}>{p.name}</h3>
                        <div style={{ fontSize: 15, fontWeight: 900, color: '#0f172a', marginBottom: 4 }}>₹{Number(p.price).toFixed(0)}</div>
                        <p style={{ fontSize: 11.5, color: '#64748b', margin: 0, lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {p.description || 'Prepared fresh to order in our Singampunari cloud kitchen.'}
                        </p>
                      </div>

                      <div style={{ width: 104, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div style={{ width: 104, height: 92, borderRadius: 13, overflow: 'hidden', background: '#fff1f2' }}>
                          <ProductArtwork product={p} />
                        </div>
                        <div style={{ marginTop: -14, zIndex: 2, width: '86%' }} onClick={e => { e.preventDefault(); e.stopPropagation() }}>
                          {stock <= 0 ? (
                            <div style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#64748b', fontSize: 10, fontWeight: 800, textAlign: 'center', padding: '4px 0', borderRadius: 8 }}>
                              SOLD OUT
                            </div>
                          ) : qty > 0 ? (
                            <div style={{ background: theme.accentDark, color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px', borderRadius: 8, fontSize: 12, fontWeight: 900, boxShadow: '0 4px 10px rgba(225,29,72,0.35)' }}>
                              <span onClick={e => handleDecrement(e, p, qty)} style={{ cursor: 'pointer', padding: '0 3px' }}>−</span>
                              <span>{qty}</span>
                              <span onClick={e => handleIncrement(e, p, qty)} style={{ cursor: 'pointer', padding: '0 3px' }}>+</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={e => handleIncrement(e, p, 0)}
                              style={{ width: '100%', background: '#ffffff', border: `1.5px solid ${theme.accentDark}`, color: theme.accentDark, fontSize: 11.5, fontWeight: 900, padding: '4px 0', borderRadius: 8, cursor: 'pointer', boxShadow: '0 4px 10px rgba(0,0,0,0.08)' }}
                            >
                              ADD +
                            </button>
                          )}
                        </div>
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : bType === 'daily_needs' ? (
              /* LAYOUT 2: DAILY NEEDS COMPACT BLINKIT-STYLE EXPRESS GRID */
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 10,
              }}>
                {list.map(p => {
                  const stock = Number(p.stock || 0)
                  const qty = getCartQty(p.id)
                  return (
                    <Link
                      key={p.id}
                      to={`/product/${p.id}/`}
                      style={{
                        background: '#ffffff',
                        borderRadius: 15,
                        overflow: 'hidden',
                        border: `1px solid ${theme.cardBorder}`,
                        boxShadow: theme.cardShadow,
                        textDecoration: 'none',
                        color: 'inherit',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ height: 118, background: '#ecfdf5', overflow: 'hidden' }}>
                          <ProductArtwork product={p} />
                        </div>
                        <div style={{ padding: '7px 9px 4px' }}>
                          <span style={{ display: 'inline-block', fontSize: 9, fontWeight: 900, color: '#047857', background: '#d1fae5', padding: '1.5px 6px', borderRadius: 5, marginBottom: 3 }}>
                            ⚡ {theme.etaBadge}
                          </span>
                          <h3 style={{ fontSize: 13, fontWeight: 800, color: '#0f172a', margin: '0 0 2px', lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {p.name}
                          </h3>
                          <div style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>
                            {stock > 0 ? `${stock} packs left` : 'Out of stock'}
                          </div>
                        </div>
                      </div>

                      <div style={{ padding: '6px 9px 9px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 14.5, fontWeight: 900, color: '#0f172a' }}>₹{Number(p.price).toFixed(0)}</span>
                        {stock <= 0 ? (
                          <span style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8' }}>Out</span>
                        ) : qty > 0 ? (
                          <div onClick={e => { e.preventDefault(); e.stopPropagation() }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: theme.accentDark, color: '#fff', padding: '4px 7px', borderRadius: 8, fontSize: 11.5, fontWeight: 900 }}>
                            <button type="button" onClick={e => handleDecrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}><Minus size={12} /></button>
                            <span>{qty}</span>
                            <button type="button" onClick={e => handleIncrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}><Plus size={12} /></button>
                          </div>
                        ) : (
                          <button type="button" onClick={e => handleIncrement(e, p, 0)} style={{ padding: '4px 11px', borderRadius: 8, border: `1.5px solid ${theme.accentDark}`, background: '#ecfdf5', color: theme.accentDark, fontSize: 11, fontWeight: 900, cursor: 'pointer' }}>
                            ADD
                          </button>
                        )}
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              /* LAYOUT 1: SHOPVERSE FLAGSHIP 2-COLUMN MARKETPLACE GRID */
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 11,
              }}>
                {list.map(p => {
                  const stock = Number(p.stock || 0)
                  const qty = getCartQty(p.id)
                  return (
                    <Link
                      key={p.id}
                      to={`/product/${p.id}/`}
                      style={{
                        background: '#ffffff',
                        borderRadius: 16,
                        overflow: 'hidden',
                        border: `1px solid ${theme.cardBorder}`,
                        boxShadow: theme.cardShadow,
                        textDecoration: 'none',
                        color: 'inherit',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ position: 'relative', height: 132, background: '#eef2ff', overflow: 'hidden' }}>
                          <ProductArtwork product={p} />
                          <span style={{
                            position: 'absolute', top: 7, left: 7,
                            background: 'rgba(15, 23, 42, 0.82)', color: '#ffffff',
                            fontSize: 9, fontWeight: 800, padding: '2px 7px', borderRadius: 999,
                          }}>
                            {theme.etaBadge}
                          </span>
                        </div>

                        <div style={{ padding: '8px 10px 4px' }}>
                          <div style={{ fontSize: 9.5, fontWeight: 800, color: theme.accentDark, textTransform: 'uppercase', marginBottom: 1 }}>
                            {p.category_name || 'ShopVerse'}
                          </div>
                          <h3 style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', margin: '0 0 3px', lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {p.name}
                          </h3>
                          <div style={{ fontSize: 10.5, color: stock > 0 ? '#64748b' : '#dc2626', fontWeight: 600 }}>
                            {stock > 0 ? `${stock} in stock` : 'Out of stock'}
                          </div>
                        </div>
                      </div>

                      <div style={{ padding: '6px 10px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                        <span style={{ fontSize: 15, fontWeight: 900, color: '#0f172a' }}>
                          ₹{Number(p.price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </span>

                        {stock <= 0 ? (
                          <span style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8' }}>Sold Out</span>
                        ) : qty > 0 ? (
                          <div onClick={e => { e.preventDefault(); e.stopPropagation() }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: theme.accentDark, color: '#fff', padding: '4px 7px', borderRadius: 8, fontSize: 11.5, fontWeight: 900 }}>
                            <button type="button" onClick={e => handleDecrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}><Minus size={12} /></button>
                            <span>{qty}</span>
                            <button type="button" onClick={e => handleIncrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}><Plus size={12} /></button>
                          </div>
                        ) : (
                          <button type="button" onClick={e => handleIncrement(e, p, 0)} style={{ padding: '5px 10px', borderRadius: 8, border: 'none', background: theme.accentDark, color: '#ffffff', fontSize: 11, fontWeight: 800, cursor: 'pointer' }}>
                            + Add
                          </button>
                        )}
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </main>
        </>
      )}

      {/* FLOATING BOTTOM CHECKOUT SUMMARY BAR */}
      {storeCartCount > 0 && liveStatus.isOpen && (
        <div style={{
          position: 'fixed',
          bottom: 12,
          left: 12,
          right: 12,
          maxWidth: 520,
          margin: '0 auto',
          zIndex: 30,
        }}>
          <Link
            to="/cart/"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: theme.heroGrad,
              color: '#ffffff',
              textDecoration: 'none',
              padding: '11px 15px',
              borderRadius: 15,
              boxShadow: '0 14px 32px rgba(15, 23, 42, 0.35)',
              border: '1px solid rgba(255,255,255,0.22)',
            }}
          >
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 900 }}>
                {storeCartCount} {storeCartCount === 1 ? 'Item' : 'Items'} · ₹{storeCartTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </div>
              <div style={{ fontSize: 10, opacity: 0.85 }}>{selectedArea} · {theme.title}</div>
            </div>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: '#ffffff',
              color: theme.accentDark,
              fontSize: 11.5,
              fontWeight: 900,
              padding: '7px 14px',
              borderRadius: 9,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}>
              View Cart <ArrowRight size={13} />
            </span>
          </Link>
        </div>
      )}
    </div>
  )
}

export default ProductsListPage
