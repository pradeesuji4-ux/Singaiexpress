import React, { useEffect, useState, useRef } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, Link, useHistory } from 'react-router-dom'
import { addToCart, removeFromCart } from '../actions/cartActions'
import {
  Search, Clock, Zap, Flame, Sparkles, ChevronRight, Home as HomeIcon, AlertTriangle,
  ShoppingBag, ShoppingBasket, Utensils, SlidersHorizontal,
  ArrowRight, Plus, Minus, Gift, RotateCcw, CalendarClock, Newspaper,
  Truck, ShieldCheck, CheckCircle2, Star, UserCheck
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
    mode: 'marketplace',
    title: 'ShopVerse Marketplace',
    subtitle: 'Mobiles, Fashion, Electronics & Home Essentials',
    pageBg: 'linear-gradient(180deg, #e8f0fe 0%, #f1f3f6 22%, #f1f3f6 100%)',
    heroGrad: 'linear-gradient(135deg, #0b132b 0%, #1d4ed8 54%, #2874f0 100%)',
    accent: '#2874f0',
    accentDark: '#1e40af',
    softBg: '#eff6ff',
    cardBorder: '#dbeafe',
    ph: 'Search mobiles, watches, fashion, home...',
    eta: '2-Day Delivery',
    pillars: [
      { icon: ShieldCheck, label: 'Plus Assured' },
      { icon: Truck, label: 'Free Delivery' },
      { icon: CheckCircle2, label: 'Easy Returns' },
    ],
    budgets: [
      { id: 'all', label: 'All Prices' },
      { id: 'under_499', label: 'Under ₹499' },
      { id: 'under_999', label: 'Under ₹999' },
      { id: 'under_2499', label: 'Under ₹2,499' },
    ],
  },
  daily_needs: {
    mode: 'express_grocery',
    title: 'SingaiExpress Daily Needs',
    subtitle: 'Farm Fresh Milk, Eggs, Fruits, Vegetables & Groceries',
    pageBg: 'linear-gradient(180deg, #e6f7ed 0%, #f3f9f5 22%, #f3f9f5 100%)',
    heroGrad: 'linear-gradient(135deg, #022c22 0%, #065f46 52%, #0c831f 100%)',
    accent: '#0c831f',
    accentDark: '#065f46',
    softBg: '#ecfdf5',
    cardBorder: '#d1fae5',
    ph: 'Search milk, eggs, bread, vegetables...',
    eta: '60 MINS',
    pillars: [
      { icon: Zap, label: '60-Min Express' },
      { icon: CheckCircle2, label: 'Morning Fresh' },
      { icon: ShieldCheck, label: 'Hygienic Pack' },
    ],
    budgets: [
      { id: 'all', label: 'All Prices' },
      { id: 'under_99', label: 'Under ₹99' },
      { id: 'under_299', label: 'Under ₹299' },
      { id: 'under_599', label: 'Under ₹599' },
    ],
  },
  nightbite: {
    mode: 'cloud_kitchen',
    title: 'NightBite Cravings',
    subtitle: 'Hot Grilled Burgers, Mint Mojitos, Sandwiches & Shakes',
    pageBg: 'linear-gradient(180deg, #ffe9ec 0%, #fff8f8 22%, #fff8f8 100%)',
    heroGrad: 'linear-gradient(135deg, #1f0409 0%, #9f1239 50%, #e23744 100%)',
    accent: '#e23744',
    accentDark: '#be123c',
    softBg: '#fff1f2',
    cardBorder: '#ffe4e6',
    ph: 'Search burgers, mojitos, sandwiches...',
    eta: '45 mins',
    pillars: [
      { icon: Flame, label: 'Cooked Fresh' },
      { icon: Clock, label: 'Hot 45m Delivery' },
      { icon: ShieldCheck, label: 'Clean Kitchen' },
    ],
    budgets: [
      { id: 'all', label: 'All Prices' },
      { id: 'under_99', label: 'Under ₹99' },
      { id: 'under_199', label: 'Under ₹199' },
      { id: 'under_349', label: 'Under ₹349' },
    ],
  },
}

const readStoreCache = (key) => {
  try {
    const raw = sessionStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const writeStoreCache = (key, data) => {
  try {
    sessionStorage.setItem(key, JSON.stringify(data))
  } catch {}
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

  const [cloudData, setCloudData] = useState(() => ({
    standard: { products: readStoreCache('sv_p_standard_all'), cats: readStoreCache('sv_c_standard') || [] },
    daily_needs: { products: readStoreCache('sv_p_daily_needs_all'), cats: readStoreCache('sv_c_daily_needs') || [] },
    nightbite: { products: readStoreCache('sv_p_nightbite_all'), cats: readStoreCache('sv_c_nightbite') || [] },
  }))

  const [catSlug, setCatSlug] = useState('')
  const [catItems, setCatItems] = useState(null)
  const [catBusy, setCatBusy] = useState(false)
  const [q, setQ] = useState('')
  const [sortBy, setSortBy] = useState('featured')
  const [budgetCap, setBudgetCap] = useState('all')
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [showFilterMenu, setShowFilterMenu] = useState(false)
  const [alert, setAlert] = useState(null)
  const activeReqRef = useRef(0)

  const [, setTimingTick] = useState(0)
  useEffect(() => {
    const refresh = () => setTimingTick(t => t + 1)
    window.addEventListener('focus', refresh)
    window.addEventListener('storage', refresh)
    window.addEventListener('sv-timing-updated', refresh)
    return () => {
      window.removeEventListener('focus', refresh)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('sv-timing-updated', refresh)
    }
  }, [])

  const liveStatus = getStoreStatus(bType)
  const statusText = (liveStatus.statusLabel || '').replace(/^Force\s+/i, '')
  const hoursText = (liveStatus.config?.hoursText || '').replace(/^Force\s+/i, '')
  const currentOffer = getStoreOffers()[bType] || {}
  const getTok = () => userInfo?.token || (() => { try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' } })()
  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`

  // Cloud Pre-Sync for all 3 stores so switching tabs is 0ms and never mixes items
  useEffect(() => {
    const tok = getTok()
    const headers = tok ? { headers: { Authorization: `Bearer ${tok}` } } : {}
    ;['standard', 'daily_needs', 'nightbite'].forEach(st => {
      Promise.all([
        axios.get(`${apiBase}/api/categories/?business_type=${st}`, headers).catch(() => ({ data: [] })),
        axios.get(`${apiBase}/api/products/?business_type=${st}`, headers).catch(() => ({ data: null })),
      ]).then(([cRes, pRes]) => {
        const cats = Array.isArray(cRes.data) ? cRes.data : (cRes.data?.results || [])
        writeStoreCache(`sv_c_${st}`, cats)
        if (pRes.data !== null) {
          const prods = (Array.isArray(pRes.data) ? pRes.data : (pRes.data?.results || []))
            .filter(item => (item.business_type || 'standard') === st)
          writeStoreCache(`sv_p_${st}_all`, prods)
          setCloudData(prev => ({ ...prev, [st]: { products: prods, cats } }))
        } else {
          setCloudData(prev => ({ ...prev, [st]: { ...prev[st], cats } }))
        }
      })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInfo?.token])

  useEffect(() => {
    localStorage.setItem('sv_active_store', bType)
    setCatSlug('')
    setCatItems(null)
    setQ('')
    setSortBy('featured')
    setBudgetCap('all')
    setOnlyInStock(false)
    setShowFilterMenu(false)
  }, [bType])

  useEffect(() => {
    if (!catSlug) {
      setCatItems(null)
      setCatBusy(false)
      return
    }
    const reqId = ++activeReqRef.current
    const ck = `sv_p_${bType}_${catSlug}`
    const cached = readStoreCache(ck)
    if (cached) {
      setCatItems(cached)
      setCatBusy(false)
    } else {
      setCatBusy(true)
    }
    const tok = getTok()
    const url = `${apiBase}/api/products/?business_type=${encodeURIComponent(bType)}&category=${encodeURIComponent(catSlug)}`
    axios.get(url, tok ? { headers: { Authorization: `Bearer ${tok}` } } : {})
      .then(r => {
        if (activeReqRef.current !== reqId) return
        const rows = (Array.isArray(r.data) ? r.data : (r.data?.results || []))
          .filter(item => (item.business_type || 'standard') === bType)
        setCatItems(rows)
        writeStoreCache(ck, rows)
      })
      .catch(() => {})
      .finally(() => {
        if (activeReqRef.current === reqId) setCatBusy(false)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bType, catSlug])

  const currentBucket = cloudData[bType] || { products: null, cats: [] }
  const rawList = catSlug ? (catItems || []) : (currentBucket.products || [])
  const isInitialLoading = catSlug ? catBusy : (currentBucket.products === null)
  const categories = currentBucket.cats || []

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

  let list = rawList
    .filter(p => (p.business_type || 'standard') === bType)
    .filter(p => !q.trim() || (p.name || '').toLowerCase().includes(q.toLowerCase()) || (p.description || '').toLowerCase().includes(q.toLowerCase()))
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
    <div className="sv-app-shell" style={{ background: theme.pageBg }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />
      <AddressPickerSheet
        open={addrSheetOpen}
        onClose={() => setAddrSheetOpen(false)}
        selectedLocation={selectedLocation}
        onSelectLocation={handleLocationPicked}
      />

      <header style={{
        background: '#ffffff',
        borderBottom: '1px solid #e2e8f0',
        position: 'sticky',
        top: 0,
        zIndex: 25,
        boxShadow: '0 2px 12px rgba(15, 23, 42, 0.05)',
      }}>
        <button
          type="button"
          onClick={() => setAddrSheetOpen(true)}
          style={{
            width: '100%',
            background: selectedLocation?.deliverable === false ? '#7f1d1d' : '#0f172a',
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
              { id: 'standard', label: 'ShopVerse', sub: '2 Days', icon: ShoppingBag, color: '#2874f0' },
              { id: 'daily_needs', label: 'Daily Needs', sub: '60 Mins', icon: ShoppingBasket, color: '#0c831f' },
              { id: 'nightbite', label: 'NightBite', sub: 'Hot 45m', icon: Utensils, color: '#e23744' },
            ].map(tab => {
              const TabIcon = tab.icon
              const active = bType === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (bType !== tab.id) {
                      setCatItems(null)
                      setCatSlug('')
                      history.push(`/home?business=${tab.id}`)
                    }
                  }}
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
                    boxShadow: active ? '0 2px 8px rgba(15,23,42,0.1)' : 'none',
                    transition: 'all 0.2s ease',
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

      {!liveStatus.isOpen ? (
        <div key={`closed-${bType}`} className="sv-fade-up" style={{ maxWidth: 680, margin: '18px auto 28px', padding: '0 14px' }}>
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
              background: 'rgba(15, 23, 42, 0.48)',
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
        <div key={`live-${bType}`} className="sv-fade-up">
          <section style={{
            background: theme.heroGrad,
            color: '#ffffff',
            padding: '14px 14px 18px',
          }}>
            <div style={{ maxWidth: 1080, margin: '0 auto' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  background: 'rgba(255, 255, 255, 0.14)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  padding: '4px 10px', borderRadius: 999, fontSize: 10.5, fontWeight: 800,
                }}>
                  <span className="sv-live-dot" />
                  <span>{statusText}</span>
                </span>
                {hoursText && hoursText !== statusText && (
                  <span style={{ fontSize: 10.5, fontWeight: 700, opacity: 0.9, whiteSpace: 'nowrap' }}>
                    {hoursText}
                  </span>
                )}
              </div>

              <h1 style={{ fontSize: 'clamp(21px, 5vw, 28px)', fontWeight: 900, margin: '0 0 3px', letterSpacing: '-0.02em' }}>
                {theme.title}
              </h1>
              <p style={{ fontSize: 12, opacity: 0.92, margin: '0 0 12px' }}>{theme.subtitle}</p>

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

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6, maxWidth: 640 }}>
                {theme.pillars.map(pil => {
                  const PIcon = pil.icon
                  return (
                    <span
                      key={pil.label}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 4,
                        background: 'rgba(255,255,255,0.12)',
                        border: '1px solid rgba(255,255,255,0.18)',
                        padding: '5px 6px',
                        borderRadius: 999,
                        fontSize: 10,
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      <PIcon size={11} color="#fde047" style={{ flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{pil.label}</span>
                    </span>
                  )
                })}
              </div>
            </div>
          </section>

          {/* GUEST / LOGGED-IN PERSONALIZED WELCOME & OFFERS STRIP */}
          <div style={{ maxWidth: 1080, margin: '12px auto 0', padding: '0 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {!userInfo?.token && (
              <div style={{
                background: '#ffffff',
                borderRadius: 12,
                padding: '9px 12px',
                border: `1px solid ${theme.cardBorder}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <UserCheck size={16} color={theme.accent} style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#334155', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    Sign in for faster checkout & order tracking
                  </span>
                </div>
                <Link
                  to="/login"
                  style={{
                    flexShrink: 0,
                    background: theme.softBg,
                    color: theme.accentDark,
                    fontSize: 11,
                    fontWeight: 900,
                    padding: '4px 10px',
                    borderRadius: 8,
                    textDecoration: 'none',
                  }}
                >
                  Login →
                </Link>
              </div>
            )}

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

          <main style={{ maxWidth: 1080, margin: '0 auto', padding: '12px 12px 0' }}>
            {(() => {
              const activeFilterCount = (budgetCap !== 'all' ? 1 : 0) + (onlyInStock ? 1 : 0) + (sortBy !== 'featured' ? 1 : 0)
              return (
                <div style={{ marginBottom: 14 }}>
                  <div className="sv-scroll-row" style={{ alignItems: 'center', gap: 8, paddingRight: 24 }}>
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
                          }}
                        >
                          {c.name}
                        </button>
                      )
                    })}
                  </div>

                  {showFilterMenu && (
                    <div className="sv-fade-up" style={{
                      marginTop: 10,
                      background: '#ffffff',
                      borderRadius: 16,
                      padding: 14,
                      border: `1px solid ${theme.cardBorder}`,
                      boxShadow: '0 12px 28px rgba(15, 23, 42, 0.08)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10, paddingBottom: 8, borderBottom: '1px solid #f1f5f9' }}>
                        <span style={{ fontSize: 12, fontWeight: 900, color: '#0f172a', letterSpacing: '0.02em' }}>
                          REFINE & SORT ITEMS
                        </span>
                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={resetAllFilters}
                            style={{
                              border: '1px solid #fecaca',
                              background: '#fef2f2',
                              color: '#dc2626',
                              fontSize: 11,
                              fontWeight: 800,
                              padding: '4px 10px',
                              borderRadius: 999,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              cursor: 'pointer',
                            }}
                          >
                            <RotateCcw size={11} /> Reset All
                          </button>
                        )}
                      </div>

                      <div style={{ fontSize: 10.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
                        Price Budget
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 7, marginBottom: 12 }}>
                        {theme.budgets.map(b => {
                          const active = budgetCap === b.id
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => setBudgetCap(b.id)}
                              style={{
                                height: 36,
                                borderRadius: 10,
                                border: active ? `1.5px solid ${theme.accentDark}` : '1px solid #e2e8f0',
                                background: active ? theme.accentDark : '#f8fafc',
                                color: active ? '#ffffff' : '#334155',
                                fontSize: 12,
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {b.label}
                            </button>
                          )
                        })}
                      </div>

                      <div style={{ fontSize: 10.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
                        Sort Order
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6, marginBottom: 12 }}>
                        {[
                          { id: 'featured', label: 'Featured' },
                          { id: 'price_asc', label: 'Low → High' },
                          { id: 'price_desc', label: 'High → Low' },
                        ].map(s => {
                          const active = sortBy === s.id
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setSortBy(s.id)}
                              style={{
                                height: 36,
                                borderRadius: 10,
                                border: active ? `1.5px solid ${theme.accentDark}` : '1px solid #e2e8f0',
                                background: active ? theme.softBg : '#f8fafc',
                                color: active ? theme.accentDark : '#334155',
                                fontSize: 11.5,
                                fontWeight: 800,
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {s.label}
                            </button>
                          )
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => setOnlyInStock(v => !v)}
                        style={{
                          width: '100%',
                          height: 38,
                          borderRadius: 10,
                          border: onlyInStock ? '1.5px solid #059669' : '1px solid #e2e8f0',
                          background: onlyInStock ? '#ecfdf5' : '#f8fafc',
                          color: onlyInStock ? '#047857' : '#334155',
                          fontSize: 12,
                          fontWeight: 800,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          cursor: 'pointer',
                        }}
                      >
                        <CheckCircle2 size={14} />
                        <span>{onlyInStock ? 'Showing In-Stock Items Only' : 'Show In-Stock Items Only'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )
            })()}

            {isInitialLoading ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 11 }}>
                {[1, 2, 3, 4].map(n => (
                  <div key={n} style={{ background: '#ffffff', borderRadius: 16, padding: 10, border: '1px solid #e2e8f0' }}>
                    <div className="sv-skel" style={{ height: 120, borderRadius: 12, marginBottom: 10 }} />
                    <div className="sv-skel" style={{ height: 14, width: '78%', borderRadius: 6, marginBottom: 6 }} />
                    <div className="sv-skel" style={{ height: 12, width: '48%', borderRadius: 6 }} />
                  </div>
                ))}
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
            ) : theme.mode === 'cloud_kitchen' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {list.map((p, idx) => {
                  const stock = Number(p.stock || 0)
                  const qty = getCartQty(p.id)
                  return (
                    <Link
                      key={p.id}
                      to={`/product/${p.id}/`}
                      className="sv-card-press sv-fade-up"
                      style={{
                        animationDelay: `${Math.min(idx * 20, 180)}ms`,
                        background: '#ffffff',
                        borderRadius: 18,
                        padding: '14px',
                        border: '1px solid #ffe4e6',
                        boxShadow: '0 4px 16px rgba(226, 55, 68, 0.07)',
                        textDecoration: 'none',
                        color: 'inherit',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 14,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                          <span style={{ width: 15, height: 15, border: '1.5px solid #16a34a', borderRadius: 4, display: 'grid', placeItems: 'center' }}>
                            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#16a34a' }} />
                          </span>
                          <span style={{ fontSize: 10, fontWeight: 900, color: '#e23744', background: '#fff1f2', border: '1px solid #fecdd3', padding: '1.5px 6px', borderRadius: 5 }}>
                            BESTSELLER
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, fontSize: 10, fontWeight: 800, color: '#b45309', background: '#fef3c7', padding: '1.5px 6px', borderRadius: 5 }}>
                            <Star size={10} fill="#b45309" /> 4.7
                          </span>
                        </div>

                        <h3 style={{ fontSize: 16, fontWeight: 800, color: '#1c1c1c', margin: '0 0 3px', lineHeight: 1.25 }}>
                          {p.name}
                        </h3>
                        <div style={{ fontSize: 15.5, fontWeight: 900, color: '#1c1c1c', marginBottom: 4 }}>
                          ₹{Number(p.price).toFixed(0)}
                        </div>
                        <p style={{ fontSize: 12, color: '#696969', margin: 0, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {p.description || 'Cooked fresh on order · Hot 45 min doorstep delivery.'}
                        </p>
                      </div>

                      <div style={{ width: 116, flexShrink: 0, position: 'relative', paddingBottom: 15 }}>
                        <div style={{ width: 116, height: 106, borderRadius: 16, overflow: 'hidden', background: '#fff1f2', border: '1px solid #ffe4e6' }}>
                          <ProductArtwork product={p} />
                        </div>

                        <div style={{ position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: 96 }}>
                          {stock <= 0 ? (
                            <div style={{ background: '#f1f5f9', color: '#94a3b8', fontSize: 10, fontWeight: 800, textAlign: 'center', padding: '5px 0', borderRadius: 9, border: '1px solid #e2e8f0' }}>
                              SOLD OUT
                            </div>
                          ) : qty > 0 ? (
                            <div style={{ background: '#e23744', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 10px', borderRadius: 9, fontSize: 13, fontWeight: 900, boxShadow: '0 6px 14px rgba(226,55,68,0.34)' }}>
                              <span onClick={e => handleDecrement(e, p, qty)} style={{ cursor: 'pointer', padding: '0 3px' }}>−</span>
                              <span>{qty}</span>
                              <span onClick={e => handleIncrement(e, p, qty)} style={{ cursor: 'pointer', padding: '0 3px' }}>+</span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={e => handleIncrement(e, p, 0)}
                              className="sv-btn-press"
                              style={{ width: '100%', background: '#ffffff', border: '1.5px solid #e23744', color: '#e23744', fontSize: 12.5, fontWeight: 900, padding: '5px 0', borderRadius: 9, cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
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
            ) : theme.mode === 'express_grocery' ? (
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
                      className="sv-card-press sv-fade-up"
                      style={{
                        animationDelay: `${Math.min(idx * 20, 180)}ms`,
                        background: '#ffffff',
                        borderRadius: 15,
                        padding: 10,
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 2px 10px rgba(12, 131, 31, 0.05)',
                        textDecoration: 'none',
                        color: 'inherit',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ height: 120, borderRadius: 11, background: '#f8fafc', overflow: 'hidden', marginBottom: 8 }}>
                          <ProductArtwork product={p} />
                        </div>

                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 9.5, fontWeight: 900, color: '#0c831f', background: '#ecfdf5', padding: '2px 6px', borderRadius: 5, marginBottom: 5 }}>
                          <Zap size={10} fill="#0c831f" /> {theme.eta}
                        </div>

                        <h3 style={{ fontSize: 13.5, fontWeight: 700, color: '#1c1c1c', margin: '0 0 3px', lineHeight: 1.25, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', minHeight: 34 }}>
                          {p.name}
                        </h3>

                        <div style={{ fontSize: 11, color: '#6b7280', fontWeight: 600, marginBottom: 8 }}>
                          {stock > 0 ? `1 Pack · ${stock} left` : 'Out of stock'}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 15, fontWeight: 900, color: '#1c1c1c' }}>₹{Number(p.price).toFixed(0)}</span>

                        {stock <= 0 ? (
                          <span style={{ fontSize: 10.5, fontWeight: 700, color: '#9ca3af' }}>Out</span>
                        ) : qty > 0 ? (
                          <div onClick={e => { e.preventDefault(); e.stopPropagation() }} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, background: '#0c831f', color: '#fff', padding: '5px 9px', borderRadius: 8, fontSize: 12, fontWeight: 900 }}>
                            <button type="button" onClick={e => handleDecrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}><Minus size={12} /></button>
                            <span>{qty}</span>
                            <button type="button" onClick={e => handleIncrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}><Plus size={12} /></button>
                          </div>
                        ) : (
                          <button type="button" onClick={e => handleIncrement(e, p, 0)} className="sv-btn-press" style={{ padding: '5px 14px', borderRadius: 8, border: '1.5px solid #0c831f', background: '#f7fff9', color: '#0c831f', fontSize: 12, fontWeight: 900, cursor: 'pointer' }}>
                            ADD
                          </button>
                        )}
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 9,
              }}>
                {list.map((p, idx) => {
                  const stock = Number(p.stock || 0)
                  const qty = getCartQty(p.id)
                  return (
                    <Link
                      key={p.id}
                      to={`/product/${p.id}/`}
                      className="sv-card-press sv-fade-up"
                      style={{
                        animationDelay: `${Math.min(idx * 20, 180)}ms`,
                        background: '#ffffff',
                        borderRadius: 10,
                        overflow: 'hidden',
                        border: '1px solid #e0e4eb',
                        boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)',
                        textDecoration: 'none',
                        color: 'inherit',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ position: 'relative', height: 146, background: '#f8fafc', overflow: 'hidden' }}>
                          <ProductArtwork product={p} />
                          <span style={{
                            position: 'absolute', bottom: 6, left: 6,
                            background: '#2874f0', color: '#ffffff',
                            fontSize: 9, fontWeight: 800, padding: '2px 7px', borderRadius: 4,
                          }}>
                            ✓ Assured
                          </span>
                        </div>

                        <div style={{ padding: '9px 10px 4px' }}>
                          <div style={{ fontSize: 10, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', marginBottom: 2 }}>
                            {p.category_name || 'ShopVerse'}
                          </div>

                          <h3 style={{ fontSize: 13.5, fontWeight: 600, color: '#111827', margin: '0 0 5px', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {p.name}
                          </h3>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, background: '#388e3c', color: '#ffffff', fontSize: 10.5, fontWeight: 800, padding: '1.5px 6px', borderRadius: 4 }}>
                              4.5 <Star size={9} fill="#ffffff" />
                            </span>
                            <span style={{ fontSize: 10.5, color: stock > 0 ? '#6b7280' : '#dc2626', fontWeight: 600 }}>
                              {stock > 0 ? `(${stock} left)` : 'Out of stock'}
                            </span>
                          </div>

                          <div style={{ fontSize: 16, fontWeight: 900, color: '#111827' }}>
                            ₹{Number(p.price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                          </div>
                          <div style={{ fontSize: 10.5, color: '#388e3c', fontWeight: 700, marginTop: 1 }}>
                            Free 2-Day Delivery
                          </div>
                        </div>
                      </div>

                      <div style={{ padding: '6px 10px 10px' }}>
                        {stock <= 0 ? (
                          <div style={{ width: '100%', textAlign: 'center', padding: '6px 0', borderRadius: 6, background: '#f1f5f9', color: '#94a3b8', fontSize: 11.5, fontWeight: 800 }}>
                            Out of Stock
                          </div>
                        ) : qty > 0 ? (
                          <div onClick={e => { e.preventDefault(); e.stopPropagation() }} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#2874f0', color: '#fff', padding: '6px 12px', borderRadius: 6, fontSize: 12.5, fontWeight: 900 }}>
                            <button type="button" onClick={e => handleDecrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}><Minus size={13} /></button>
                            <span>{qty} in Cart</span>
                            <button type="button" onClick={e => handleIncrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}><Plus size={13} /></button>
                          </div>
                        ) : (
                          <button type="button" onClick={e => handleIncrement(e, p, 0)} className="sv-btn-press" style={{ width: '100%', padding: '7px 0', borderRadius: 6, border: 'none', background: '#2874f0', color: '#ffffff', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}>
                            Add to Cart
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

      {storeCartCount > 0 && liveStatus.isOpen && (
        <div
          className="sv-cart-float"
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
              <span>View Cart</span>
              <ArrowRight size={14} />
            </span>
          </Link>
        </div>
      )}
    </div>
  )
}

export default ProductsListPage
