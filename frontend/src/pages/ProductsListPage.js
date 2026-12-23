import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, Link, useHistory } from 'react-router-dom'
import { addToCart, removeFromCart } from '../actions/cartActions'
import {
  Search, Clock, Zap, Flame, Sparkles, ChevronRight, Home as HomeIcon, AlertTriangle,
  ShoppingBag, ShoppingBasket, Utensils, SlidersHorizontal,
  ArrowRight, Plus, Minus, Gift, RotateCcw, CalendarClock, Newspaper,
  Truck, ShieldCheck, CheckCircle2
} from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { getStoreOffers } from '../utils/storeOffers'
import AddressPickerSheet from '../components/AddressPickerSheet'
import { getAllAddress } from '../actions/userActions'
import { AuthAlertPopup } from '../utils/authAlert'
import { ProductArtwork } from '../components/ProductArtwork'
import './ProductsListPage.css'

const STORE_THEMES = {
  standard: {
    title: 'ShopVerse Marketplace',
    tagline: 'Mobiles, Fashion, Electronics & Home Essentials',
    pageBg: 'linear-gradient(180deg, #eef2ff 0%, #f8fafc 28%, #f1f5f9 100%)',
    heroGrad: 'linear-gradient(135deg, #0b1120 0%, #1e1b4b 45%, #3730a3 82%, #4f46e5 100%)',
    cardBorder: '#e0e7ff',
    cardShadow: '0 8px 24px rgba(67, 56, 202, 0.08)',
    accent: '#6366f1',
    accentDark: '#4338ca',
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
    pageBg: 'linear-gradient(180deg, #ecfdf5 0%, #f8fafc 28%, #f0fdf4 100%)',
    heroGrad: 'linear-gradient(135deg, #022c22 0%, #064e3b 48%, #047857 85%, #10b981 100%)',
    cardBorder: '#d1fae5',
    cardShadow: '0 8px 24px rgba(4, 120, 87, 0.08)',
    accent: '#10b981',
    accentDark: '#047857',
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
    pageBg: 'linear-gradient(180deg, #fff1f2 0%, #fffafb 28%, #fef2f2 100%)',
    heroGrad: 'linear-gradient(135deg, #1a040b 0%, #881337 46%, #be123c 84%, #f43f5e 100%)',
    cardBorder: '#ffe4e6',
    cardShadow: '0 8px 24px rgba(190, 18, 60, 0.09)',
    accent: '#f43f5e',
    accentDark: '#be123c',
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
      subtitle: 'Singampunari & surrounding areas 630502',
      deliverable: true,
      distanceKm: 0,
      warning: '',
    }
  })
  const selectedArea = selectedLocation?.title || 'Singampunari'

  useEffect(() => {
    if (userInfo?.token) dispatch(getAllAddress())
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
        warning: is5km ? '' : 'Sorry, we do not deliver to this location yet.',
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
  const cleanStatusLabel = (liveStatus.statusLabel || '').replace(/^Force\s+/i, '')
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
    setShowFilterMenu(false)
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
    <div className="sv-page-wrap" style={{ background: theme.pageBg }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />
      <AddressPickerSheet
        open={addrSheetOpen}
        onClose={() => setAddrSheetOpen(false)}
        selectedLocation={selectedLocation}
        onSelectLocation={handleLocationPicked}
      />

      {/* 1. STICKY DELIVERY ADDRESS + 3-STORE SWITCHER BAR */}
      <header style={{
        background: 'rgba(255, 255, 255, 0.96)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid rgba(226, 232, 240, 0.9)',
        position: 'sticky',
        top: 0,
        zIndex: 25,
        boxShadow: '0 4px 18px rgba(15, 23, 42, 0.05)',
      }}>
        <button
          type="button"
          onClick={() => setAddrSheetOpen(true)}
          style={{
            width: '100%',
            background: selectedLocation?.deliverable === false ? '#7f1d1d' : '#090d16',
            color: '#f8fafc',
            border: 'none',
            padding: '8px 74px 8px 14px',
            fontSize: 11.5,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <HomeIcon size={13} color="#38bdf8" style={{ flexShrink: 0 }} />
          <span style={{ fontWeight: 900, color: '#38bdf8', fontSize: 10.5, letterSpacing: '0.04em', flexShrink: 0 }}>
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
            padding: '6px 74px 6px 14px',
            fontSize: 11,
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            gap: 5,
          }}>
            <AlertTriangle size={13} style={{ flexShrink: 0 }} />
            <span>Sorry, we do not deliver to this location yet.</span>
          </div>
        )}

        <div style={{ padding: '7px 74px 8px 12px' }}>
          <div style={{
            maxWidth: 1080,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 5,
            background: '#e2e8f0',
            padding: 3,
            borderRadius: 12,
          }}>
            {[
              { id: 'standard', label: 'ShopVerse', sub: '2 Days', icon: ShoppingBag, color: '#4338ca' },
              { id: 'daily_needs', label: 'Daily Needs', sub: '60 Mins', icon: ShoppingBasket, color: '#047857' },
              { id: 'nightbite', label: 'NightBite', sub: 'Hot 45m', icon: Utensils, color: '#be123c' },
            ].map(tab => {
              const TabIcon = tab.icon
              const active = bType === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => history.push(`/home?business=${tab.id}`)}
                  className="sv-btn-press"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    padding: '6px 4px',
                    borderRadius: 9,
                    border: 'none',
                    cursor: 'pointer',
                    background: active ? '#ffffff' : 'transparent',
                    color: active ? tab.color : '#475569',
                    boxShadow: active ? '0 3px 10px rgba(15,23,42,0.1)' : 'none',
                    transition: 'all 0.25s cubic-bezier(0.22, 1, 0.36, 1)',
                    minWidth: 0,
                  }}
                >
                  <TabIcon size={13} style={{ flexShrink: 0 }} />
                  <div style={{ textAlign: 'left', lineHeight: 1.15, overflow: 'hidden' }}>
                    <div style={{ fontSize: 10.5, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {tab.label}
                    </div>
                    <div style={{ fontSize: 8.5, fontWeight: 700, opacity: 0.8 }}>{tab.sub}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {/* 2. CLOSED STORE SCREEN OR LIVE STORE CONTENT */}
      {!liveStatus.isOpen ? (
        <div key={`closed-${bType}`} className="sv-animate-in" style={{ maxWidth: 680, margin: '18px auto 28px', padding: '0 14px' }}>
          <div style={{
            background: theme.heroGrad,
            borderRadius: 24,
            padding: '24px 18px',
            color: '#ffffff',
            textAlign: 'center',
            boxShadow: '0 20px 44px rgba(15, 23, 42, 0.24)',
          }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'rgba(239, 68, 68, 0.28)', border: '1px solid rgba(252, 165, 165, 0.5)',
              color: '#fecaca', fontSize: 11, fontWeight: 900, padding: '5px 14px', borderRadius: 999,
              marginBottom: 10,
            }}>
              🔒 CLOSED NOW · SEE YOU SOON!
            </div>

            <h2 style={{ fontSize: 'clamp(22px, 5vw, 28px)', fontWeight: 900, margin: '0 0 8px' }}>{theme.title}</h2>

            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 7,
              background: '#ffffff', color: theme.accentDark,
              fontSize: 13, fontWeight: 900, padding: '8px 16px', borderRadius: 12,
              marginBottom: 16, boxShadow: '0 8px 20px rgba(0,0,0,0.2)',
            }}>
              <CalendarClock size={16} />
              <span>{liveStatus.nextOpenLabel}</span>
            </div>

            <div style={{
              background: 'rgba(15, 23, 42, 0.48)', backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.16)', borderRadius: 16,
              padding: '14px', textAlign: 'left', marginBottom: 16,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 900, color: '#fde047' }}>
                  <Newspaper size={13} /> STORE BULLETIN
                </span>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#cbd5e1' }}>{selectedArea}</span>
              </div>
              <p style={{ fontSize: 12.5, lineHeight: 1.5, color: '#f8fafc', fontWeight: 600, margin: 0 }}>
                {liveStatus.config.closedNews}
              </p>
            </div>

            <button
              type="button"
              onClick={() => history.push('/home?business=standard')}
              className="sv-btn-press"
              style={{
                width: '100%', padding: '13px 18px', borderRadius: 14,
                border: '1px solid rgba(255,255,255,0.28)',
                background: 'rgba(15, 23, 42, 0.6)', color: '#ffffff',
                fontSize: 13.5, fontWeight: 800, cursor: 'pointer',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}
            >
              <ShoppingBag size={16} />
              <span>Browse 24/7 ShopVerse Marketplace →</span>
            </button>
          </div>
        </div>
      ) : (
        <div key={`live-${bType}`} className="sv-animate-in">
          {/* HERO BANNER */}
          <section style={{
            background: theme.heroGrad,
            color: '#ffffff',
            padding: '15px 14px 18px',
            transition: 'background 0.4s ease',
          }}>
            <div style={{ maxWidth: 1080, margin: '0 auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  background: 'rgba(255, 255, 255, 0.14)',
                  border: '1px solid rgba(255, 255, 255, 0.18)',
                  padding: '4px 10px', borderRadius: 999, fontSize: 10.5, fontWeight: 800,
                }}>
                  <span className="sv-live-dot" />
                  <span>{cleanStatusLabel}</span>
                </span>
                <span style={{ fontSize: 10.5, fontWeight: 700, opacity: 0.9, whiteSpace: 'nowrap' }}>
                  {liveStatus.config.hoursText}
                </span>
              </div>

              <h1 style={{ fontSize: 'clamp(21px, 5vw, 28px)', fontWeight: 900, margin: '0 0 3px', letterSpacing: '-0.02em' }}>
                {theme.title}
              </h1>
              <p style={{ fontSize: 12, opacity: 0.9, margin: '0 0 12px' }}>{theme.tagline}</p>

              {/* Search Bar */}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: '#ffffff', borderRadius: 12, padding: '9px 12px',
                maxWidth: 640, boxShadow: '0 8px 22px rgba(0, 0, 0, 0.18)',
                marginBottom: 11,
              }}>
                <Search size={16} color="#64748b" style={{ flexShrink: 0 }} />
                <input
                  type="text"
                  placeholder={theme.ph}
                  value={q}
                  onChange={e => setQ(e.target.value)}
                  style={{ border: 'none', outline: 'none', width: '100%', fontSize: 13.5, color: '#0f172a', background: 'transparent' }}
                />
                {q && (
                  <button type="button" onClick={() => setQ('')} style={{ border: 'none', background: 'transparent', color: '#64748b', fontWeight: 700, fontSize: 11.5, cursor: 'pointer' }}>
                    Clear
                  </button>
                )}
              </div>

              {/* 3 Store Guarantee Pillars */}
              <div className="sv-hide-scroll" style={{ gap: 7, paddingRight: 16 }}>
                {theme.pillars.map(pil => {
                  const PIcon = pil.icon
                  return (
                    <span
                      key={pil.label}
                      style={{
                        flexShrink: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        background: 'rgba(255,255,255,0.12)',
                        border: '1px solid rgba(255,255,255,0.18)',
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: 10.5,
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

          {/* OFFERS BANNER */}
          <div style={{ maxWidth: 1080, margin: '12px auto 0', padding: '0 12px' }}>
            <div style={{
              background: currentOffer.active ? theme.heroGrad : '#ffffff',
              color: currentOffer.active ? '#ffffff' : '#0f172a',
              borderRadius: 14,
              padding: '10px 12px',
              border: currentOffer.active ? '1px solid rgba(255,255,255,0.2)' : `1px dashed ${theme.accent}`,
              boxShadow: '0 3px 12px rgba(15, 23, 42, 0.04)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: 10,
                  background: currentOffer.active ? 'rgba(255,255,255,0.16)' : theme.softBg,
                  color: currentOffer.active ? '#fde047' : theme.accentDark,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <Gift size={16} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{
                      fontSize: 9.5, fontWeight: 900, padding: '2px 7px', borderRadius: 999,
                      background: currentOffer.active ? '#facc15' : theme.softBg,
                      color: currentOffer.active ? '#0f172a' : theme.accentDark,
                      flexShrink: 0,
                    }}>
                      {currentOffer.active ? (currentOffer.badge || 'OFFER') : 'OFFERS'}
                    </span>
                    <strong style={{ fontSize: 12.5, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {currentOffer.title || 'Offers Coming Soon!'}
                    </strong>
                  </div>
                  <div style={{ fontSize: 11, opacity: 0.78, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 1 }}>
                    {currentOffer.subtitle}
                  </div>
                </div>
              </div>

              {currentOffer.active && currentOffer.code && (
                <span style={{
                  flexShrink: 0, background: 'rgba(255,255,255,0.16)', border: '1px dashed rgba(255,255,255,0.45)',
                  padding: '4px 9px', borderRadius: 8, fontSize: 10.5, fontWeight: 900,
                }}>
                  {currentOffer.code}
                </span>
              )}
            </div>
          </div>

          {/* CATALOG & CATEGORY FILTER BAR */}
          <main style={{ maxWidth: 1080, margin: '0 auto', padding: '12px 12px 0' }}>
            {(() => {
              const activeFilterCount = (budgetCap !== 'all' ? 1 : 0) + (onlyInStock ? 1 : 0) + (sortBy !== 'featured' ? 1 : 0)
              return (
                <div style={{ marginBottom: 14 }}>
                  <div className="sv-hide-scroll" style={{ alignItems: 'center', gap: 8, paddingRight: 24 }}>
                    <button
                      type="button"
                      onClick={() => setShowFilterMenu(v => !v)}
                      className="sv-btn-press"
                      style={{
                        flexShrink: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '7px 12px',
                        borderRadius: 999,
                        border: activeFilterCount > 0 ? `1.5px solid ${theme.accentDark}` : '1px solid #cbd5e1',
                        background: activeFilterCount > 0 ? theme.softBg : '#ffffff',
                        color: activeFilterCount > 0 ? theme.accentDark : '#0f172a',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      <SlidersHorizontal size={13} />
                      <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCatSlug('')}
                      className="sv-btn-press"
                      style={{
                        flexShrink: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '7px 14px',
                        borderRadius: 999,
                        border: !catSlug ? 'none' : '1px solid #e2e8f0',
                        background: !catSlug ? theme.accentDark : '#ffffff',
                        color: !catSlug ? '#ffffff' : '#334155',
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: 'pointer',
                        boxShadow: !catSlug ? '0 4px 12px rgba(15,23,42,0.14)' : 'none',
                      }}
                    >
                      <Sparkles size={12} /> All
                    </button>

                    {categories.map(c => {
                      const active = catSlug === c.slug
                      return (
                        <button
                          key={c.id || c.slug}
                          type="button"
                          onClick={() => setCatSlug(c.slug)}
                          className="sv-btn-press"
                          style={{
                            flexShrink: 0,
                            padding: '7px 14px',
                            borderRadius: 999,
                            border: active ? 'none' : '1px solid #e2e8f0',
                            background: active ? theme.accentDark : '#ffffff',
                            color: active ? '#ffffff' : '#334155',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            boxShadow: active ? '0 4px 12px rgba(15,23,42,0.14)' : 'none',
                          }}
                        >
                          {c.name}
                        </button>
                      )
                    })}
                  </div>

                  {showFilterMenu && (
                    <div className="sv-animate-in" style={{
                      marginTop: 10,
                      background: '#ffffff',
                      borderRadius: 16,
                      padding: 13,
                      border: `1px solid ${theme.cardBorder}`,
                      boxShadow: '0 10px 26px rgba(15, 23, 42, 0.08)',
                    }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                        {theme.budgets.map(b => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setBudgetCap(b.id)}
                            style={{
                              padding: '5px 11px',
                              borderRadius: 999,
                              border: budgetCap === b.id ? 'none' : '1px solid #cbd5e1',
                              background: budgetCap === b.id ? theme.accentDark : '#f8fafc',
                              color: budgetCap === b.id ? '#ffffff' : '#334155',
                              fontSize: 11.5,
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {[
                            { id: 'featured', label: 'Featured' },
                            { id: 'price_asc', label: 'Price: Low → High' },
                            { id: 'price_desc', label: 'Price: High → Low' },
                          ].map(s => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setSortBy(s.id)}
                              style={{
                                padding: '5px 10px',
                                borderRadius: 8,
                                border: sortBy === s.id ? `1.5px solid ${theme.accentDark}` : '1px solid #e2e8f0',
                                background: sortBy === s.id ? theme.softBg : '#ffffff',
                                color: sortBy === s.id ? theme.accentDark : '#475569',
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>

                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={resetAllFilters}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: '#dc2626',
                              fontSize: 11.5,
                              fontWeight: 800,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              cursor: 'pointer',
                            }}
                          >
                            <RotateCcw size={12} /> Reset
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })()}

            {/* PRODUCT LISTS BY STORE */}
            {loading ? (
              <div style={{
                background: '#ffffff',
                borderRadius: 18,
                border: `1px solid ${theme.cardBorder}`,
                padding: '36px 16px',
                textAlign: 'center',
                color: '#64748b',
                fontSize: 13,
                fontWeight: 700,
              }}>
                Loading {theme.title}...
              </div>
            ) : list.length === 0 ? (
              <div style={{
                background: '#ffffff',
                borderRadius: 18,
                border: `1px solid ${theme.cardBorder}`,
                padding: '34px 16px',
                textAlign: 'center',
              }}>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>No items found</div>
                <div style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>Try clearing your search or category filter.</div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 10,
                      border: 'none',
                      background: theme.accentDark,
                      color: '#ffffff',
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Show All Items
                  </button>
                )}
              </div>
            ) : bType === 'nightbite' ? (
              /* LAYOUT 3: NIGHTBITE ZOMATO-STYLE MENU LIST */
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {list.map((p, idx) => {
                  const stock = Number(p.stock || 0)
                  const qty = getCartQty(p.id)
                  return (
                    <Link
                      key={p.id}
                      to={`/product/${p.id}/`}
                      className="sv-card-interactive sv-animate-in"
                      style={{
                        animationDelay: `${Math.min(idx * 35, 280)}ms`,
                        background: '#ffffff',
                        borderRadius: 18,
                        padding: 13,
                        border: `1px solid ${theme.cardBorder}`,
                        boxShadow: theme.cardShadow,
                        textDecoration: 'none',
                        color: 'inherit',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
                          <span style={{ width: 15, height: 15, border: '1.5px solid #16a34a', borderRadius: 4, display: 'grid', placeItems: 'center' }}>
                            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#16a34a' }} />
                          </span>
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#b45309', background: '#fef3c7', padding: '2px 7px', borderRadius: 6 }}>
                            ★ 4.6 · {theme.etaBadge}
                          </span>
                        </div>

                        <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 3px', lineHeight: 1.25 }}>
                          {p.name}
                        </h3>
                        <div style={{ fontSize: 15.5, fontWeight: 900, color: '#0f172a', marginBottom: 4 }}>
                          ₹{Number(p.price).toFixed(0)}
                        </div>
                        <p style={{ fontSize: 12, color: '#64748b', margin: 0, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {p.description || 'Freshly prepared hot & hygienic.'}
                        </p>
                      </div>

                      <div style={{ width: 112, flexShrink: 0, position: 'relative', paddingBottom: 14 }}>
                        <div style={{ width: 112, height: 102, borderRadius: 14, overflow: 'hidden', background: '#fff1f2', border: '1px solid #ffe4e6' }}>
                          <ProductArtwork product={p} />
                        </div>

                        <div style={{ position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: 92 }}>
                          {stock <= 0 ? (
                            <div style={{ background: '#f1f5f9', color: '#94a3b8', fontSize: 10, fontWeight: 800, textAlign: 'center', padding: '5px 0', borderRadius: 9, border: '1px solid #e2e8f0' }}>
                              SOLD OUT
                            </div>
                          ) : qty > 0 ? (
                            <div style={{ background: theme.accentDark, color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 9px', borderRadius: 9, fontSize: 12.5, fontWeight: 900, boxShadow: '0 6px 14px rgba(190,18,60,0.32)' }}>
                              <span onClick={e => handleDecrement(e, p, qty)} style={{ cursor: 'pointer', padding: '0 3px' }}>−</span>
                              <span>{qty}</span>
                              <span onClick={e => handleIncrement(e, p, qty)} style={{ cursor: 'pointer', padding: '0 3px' }}>+</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={e => handleIncrement(e, p, 0)}
                              className="sv-btn-press"
                              style={{ width: '100%', background: '#ffffff', border: `1.5px solid ${theme.accentDark}`, color: theme.accentDark, fontSize: 12, fontWeight: 900, padding: '5px 0', borderRadius: 9, cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.09)' }}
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
              /* LAYOUT 2: DAILY NEEDS 2-COLUMN BLINKIT-STYLE EXPRESS GRID */
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 10,
              }}>
                {list.map((p, idx) => {
                  const stock = Number(p.stock || 0)
                  const qty = getCartQty(p.id)
                  return (
                    <Link
                      key={p.id}
                      to={`/product/${p.id}/`}
                      className="sv-card-interactive sv-animate-in"
                      style={{
                        animationDelay: `${Math.min(idx * 30, 270)}ms`,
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
                        <div style={{ height: 122, background: '#ecfdf5', overflow: 'hidden' }}>
                          <ProductArtwork product={p} />
                        </div>
                        <div style={{ padding: '8px 10px 4px' }}>
                          <span style={{ display: 'inline-block', fontSize: 9.5, fontWeight: 900, color: '#047857', background: '#d1fae5', padding: '2px 7px', borderRadius: 6, marginBottom: 4 }}>
                            ⚡ {theme.etaBadge}
                          </span>
                          <h3 style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', margin: '0 0 3px', lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {p.name}
                          </h3>
                          <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
                            {stock > 0 ? `${stock} packs left` : 'Out of stock'}
                          </div>
                        </div>
                      </div>

                      <div style={{ padding: '7px 10px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 15, fontWeight: 900, color: '#0f172a' }}>₹{Number(p.price).toFixed(0)}</span>
                        {stock <= 0 ? (
                          <span style={{ fontSize: 10.5, fontWeight: 700, color: '#94a3b8' }}>Out</span>
                        ) : qty > 0 ? (
                          <div onClick={e => { e.preventDefault(); e.stopPropagation() }} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: theme.accentDark, color: '#fff', padding: '5px 8px', borderRadius: 9, fontSize: 12, fontWeight: 900 }}>
                            <button type="button" onClick={e => handleDecrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}><Minus size={12} /></button>
                            <span>{qty}</span>
                            <button type="button" onClick={e => handleIncrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}><Plus size={12} /></button>
                          </div>
                        ) : (
                          <button type="button" onClick={e => handleIncrement(e, p, 0)} className="sv-btn-press" style={{ padding: '5px 12px', borderRadius: 9, border: `1.5px solid ${theme.accentDark}`, background: '#ecfdf5', color: theme.accentDark, fontSize: 11.5, fontWeight: 900, cursor: 'pointer' }}>
                            ADD
                          </button>
                        )}
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              /* LAYOUT 1: SHOPVERSE 2-COLUMN FLAGSHIP GRID */
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 11,
              }}>
                {list.map((p, idx) => {
                  const stock = Number(p.stock || 0)
                  const qty = getCartQty(p.id)
                  return (
                    <Link
                      key={p.id}
                      to={`/product/${p.id}/`}
                      className="sv-card-interactive sv-animate-in"
                      style={{
                        animationDelay: `${Math.min(idx * 30, 270)}ms`,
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
                        <div style={{ position: 'relative', height: 136, background: '#eef2ff', overflow: 'hidden' }}>
                          <ProductArtwork product={p} />
                          <span style={{
                            position: 'absolute', top: 8, left: 8,
                            background: 'rgba(15, 23, 42, 0.84)', color: '#ffffff',
                            fontSize: 9.5, fontWeight: 800, padding: '3px 8px', borderRadius: 999,
                          }}>
                            {theme.etaBadge}
                          </span>
                        </div>

                        <div style={{ padding: '9px 10px 4px' }}>
                          <div style={{ fontSize: 9.5, fontWeight: 800, color: theme.accentDark, textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: 2 }}>
                            {p.category_name || 'ShopVerse'}
                          </div>
                          <h3 style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', margin: '0 0 3px', lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {p.name}
                          </h3>
                          <div style={{ fontSize: 11, color: stock > 0 ? '#64748b' : '#dc2626', fontWeight: 600 }}>
                            {stock > 0 ? `${stock} in stock` : 'Out of stock'}
                          </div>
                        </div>
                      </div>

                      <div style={{ padding: '7px 10px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                        <span style={{ fontSize: 15.5, fontWeight: 900, color: '#0f172a' }}>
                          ₹{Number(p.price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                        </span>

                        {stock <= 0 ? (
                          <span style={{ fontSize: 10.5, fontWeight: 700, color: '#94a3b8' }}>Sold Out</span>
                        ) : qty > 0 ? (
                          <div onClick={e => { e.preventDefault(); e.stopPropagation() }} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: theme.accentDark, color: '#fff', padding: '5px 8px', borderRadius: 9, fontSize: 12, fontWeight: 900 }}>
                            <button type="button" onClick={e => handleDecrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}><Minus size={12} /></button>
                            <span>{qty}</span>
                            <button type="button" onClick={e => handleIncrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}><Plus size={12} /></button>
                          </div>
                        ) : (
                          <button type="button" onClick={e => handleIncrement(e, p, 0)} className="sv-btn-press" style={{ padding: '6px 11px', borderRadius: 9, border: 'none', background: theme.accentDark, color: '#ffffff', fontSize: 11.5, fontWeight: 800, cursor: 'pointer', boxShadow: '0 4px 10px rgba(67,56,202,0.22)' }}>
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
        </div>
      )}

      {/* FLOATING BOTTOM CHECKOUT SUMMARY BAR */}
      {storeCartCount > 0 && liveStatus.isOpen && (
        <div
          className="sv-floating-cart"
          style={{
            position: 'fixed',
            bottom: 14,
            left: 12,
            right: 12,
            maxWidth: 520,
            margin: '0 auto',
            zIndex: 30,
          }}
        >
          <Link
            to="/cart/"
            className="sv-btn-press"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              background: theme.heroGrad,
              color: '#ffffff',
              textDecoration: 'none',
              padding: '12px 15px',
              borderRadius: 16,
              boxShadow: '0 14px 34px rgba(15, 23, 42, 0.36)',
              border: '1px solid rgba(255,255,255,0.24)',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 900 }}>
                {storeCartCount} {storeCartCount === 1 ? 'Item' : 'Items'} · ₹{storeCartTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </div>
              <div style={{ fontSize: 10.5, opacity: 0.88, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {selectedArea} · {theme.title}
              </div>
            </div>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              background: '#ffffff',
              color: theme.accentDark,
              fontSize: 12,
              fontWeight: 900,
              padding: '8px 14px',
              borderRadius: 10,
              whiteSpace: 'nowrap',
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
            }}>
              View Cart <ArrowRight size={14} />
            </span>
          </Link>
        </div>
      )}
    </div>
  )
}

export default ProductsListPage
