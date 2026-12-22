import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, Link, useHistory } from 'react-router-dom'
import { addToCart, removeFromCart } from '../actions/cartActions'
import {
  Search, Clock, Zap, Flame, Sparkles, MapPin,
  ShoppingBag, ShoppingBasket, Utensils, SlidersHorizontal,
  ArrowRight, Plus, Minus, Gift, RotateCcw, Moon, CalendarClock, Newspaper
} from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { getStoreOffers } from '../utils/storeOffers'
import { getDeliveryAreas } from '../utils/deliveryAreas'
import { AuthAlertPopup } from '../utils/authAlert'
import { ProductArtwork } from '../components/ProductArtwork'
import './ProductsListPage.css'



const STORE_THEMES = {
  standard: {
    title: 'ShopVerse Marketplace',
    subtitle: 'Electronics, Fashion, Home Appliances & Rentals',
    heroGrad: 'linear-gradient(135deg, #090d16 0%, #1e1b4b 45%, #3730a3 85%, #4f46e5 100%)',
    cardShadow: '0 8px 24px rgba(79, 70, 229, 0.12)',
    accent: '#6366f1',
    accentDark: '#4f46e5',
    softBg: '#eef2ff',
    glow: 'rgba(99, 102, 241, 0.35)',
    ph: 'Search mobiles, fashion, watches, home...',
    Icon: Clock,
    etaBadge: '2-Day Delivery',
    budgets: [
      { id: 'all', label: 'All Prices' },
      { id: 'under_499', label: 'Under ₹499' },
      { id: 'under_999', label: 'Under ₹999' },
      { id: 'under_2499', label: 'Under ₹2,499' },
    ],
  },
  daily_needs: {
    title: 'SingaiExpress Daily Needs',
    subtitle: 'Farm Fresh Milk, Eggs, Fruits, Vegetables & Groceries',
    heroGrad: 'linear-gradient(135deg, #022c22 0%, #064e3b 48%, #047857 85%, #10b981 100%)',
    cardShadow: '0 8px 24px rgba(16, 185, 129, 0.12)',
    accent: '#10b981',
    accentDark: '#059669',
    softBg: '#ecfdf5',
    glow: 'rgba(16, 185, 129, 0.35)',
    ph: 'Search milk, eggs, bread, fruits, rice...',
    Icon: Zap,
    etaBadge: '60-Min Express',
    budgets: [
      { id: 'all', label: 'All Prices' },
      { id: 'under_99', label: 'Under ₹99' },
      { id: 'under_299', label: 'Under ₹299' },
      { id: 'under_599', label: 'Under ₹599' },
    ],
  },
  nightbite: {
    title: 'NightBite Cravings',
    subtitle: 'Hot Grilled Burgers, Mint Mojitos, Sandwiches & Shakes',
    heroGrad: 'linear-gradient(135deg, #1f0610 0%, #881337 48%, #be123c 85%, #f97316 100%)',
    cardShadow: '0 8px 24px rgba(244, 63, 94, 0.12)',
    accent: '#f43f5e',
    accentDark: '#e11d48',
    softBg: '#fff1f2',
    glow: 'rgba(244, 63, 94, 0.35)',
    ph: 'Search burgers, mojitos, sandwiches, pizza...',
    Icon: Flame,
    etaBadge: 'Hot in 45 Mins',
    budgets: [
      { id: 'all', label: 'All Prices' },
      { id: 'under_99', label: 'Under ₹99' },
      { id: 'under_199', label: 'Under ₹199' },
      { id: 'under_349', label: 'Under ₹349' },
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

  const availableAreas = getDeliveryAreas()
  const [selectedArea, setSelectedArea] = useState(() => {
    const saved = localStorage.getItem('sv_delivery_area')
    return (saved && availableAreas.includes(saved)) ? saved : availableAreas[0]
  })
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [catSlug, setCatSlug] = useState('')
  const [q, setQ] = useState('')
  const [sortBy, setSortBy] = useState('featured')
  const [budgetCap, setBudgetCap] = useState('all')
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [alert, setAlert] = useState(null)

  const liveStatus = getStoreStatus(bType, userInfo)
  const currentOffer = getStoreOffers()[bType] || {}
  const getTok = () => userInfo?.token || (() => { try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' } })()
  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`

  useEffect(() => {
    localStorage.setItem('sv_active_store', bType)
    setCatSlug('')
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

  const handleAreaChange = (area) => {
    setSelectedArea(area)
    localStorage.setItem('sv_delivery_area', area)
    setAlert({ type: 'success', title: 'Delivery Area Set', message: `Delivering to ${area}`, id: Date.now() })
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
      dispatch(removeFromCart(p.id))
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
    <div style={{ background: '#f1f5f9', minHeight: '100vh', paddingBottom: 100, fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* STICKY CLOUD HEADER (Interactive Location Selector + 3-Store Switcher) */}
      <header style={{
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid #e2e8f0',
        position: 'sticky',
        top: 0,
        zIndex: 25,
        boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)',
      }}>
        {/* Functional Delivery Area Selector Bar */}
        <div style={{
          background: '#090d16',
          color: '#f8fafc',
          padding: '6px 76px 6px 14px',
          fontSize: 11,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}>
          <MapPin size={12.5} color="#38bdf8" style={{ flexShrink: 0 }} />
          <span style={{ color: '#94a3b8', fontWeight: 600, flexShrink: 0 }}>Deliver to:</span>
          <select
            value={selectedArea}
            onChange={(e) => handleAreaChange(e.target.value)}
            aria-label="Select delivery area"
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              color: '#ffffff',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              borderRadius: 6,
              padding: '2px 6px',
              fontSize: 11,
              fontWeight: 800,
              outline: 'none',
              cursor: 'pointer',
              maxWidth: '100%',
            }}
          >
            {availableAreas.map(v => (
              <option key={v} value={v} style={{ background: '#0f172a', color: '#fff' }}>{v}</option>
            ))}
          </select>
        </div>

        {/* 3-Store Switcher Tabs */}
        <div style={{ padding: '8px 76px 9px 12px' }}>
          <div style={{
            maxWidth: 1080,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 6,
            background: '#e2e8f0',
            padding: 4,
            borderRadius: 14,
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
                    gap: 5,
                    padding: '6px 4px',
                    borderRadius: 10,
                    border: 'none',
                    cursor: 'pointer',
                    background: active ? '#ffffff' : 'transparent',
                    color: active ? tab.color : '#475569',
                    boxShadow: active ? '0 3px 10px rgba(15,23,42,0.1)' : 'none',
                    transition: 'all 0.25s ease',
                    minWidth: 0,
                  }}
                >
                  <TabIcon size={13.5} style={{ flexShrink: 0 }} />
                  <div style={{ textAlign: 'left', lineHeight: 1.15, overflow: 'hidden' }}>
                    <div style={{ fontSize: 10.5, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {tab.label}
                    </div>
                    <div style={{ fontSize: 8.5, fontWeight: 700, opacity: 0.85 }}>{tab.sub}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {/* DEDICATED FULL-SCREEN ANIMATED STORE CLOSED & TOMORROW OPENING NEWS PAGE */}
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
            borderRadius: 26,
            padding: '26px 18px 24px',
            color: '#ffffff',
            textAlign: 'center',
            boxShadow: '0 22px 48px rgba(15, 23, 42, 0.28)',
            position: 'relative',
            overflow: 'hidden',
            border: '1px solid rgba(255, 255, 255, 0.16)',
          }}>
            {/* Glowing Ambient Orbs */}
            <div style={{ position: 'absolute', top: -30, left: -30, width: 160, height: 160, borderRadius: '50%', background: 'radial-gradient(circle, rgba(250,204,21,0.22), transparent 70%)', filter: 'blur(20px)', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', bottom: -30, right: -30, width: 180, height: 180, borderRadius: '50%', background: 'radial-gradient(circle, rgba(56,189,248,0.22), transparent 70%)', filter: 'blur(20px)', pointerEvents: 'none' }} />

            {/* ANIMATED NIGHT-TO-MORNING OPENING VISUAL */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 14,
              marginBottom: 14,
            }}>
              {/* Sleeping Moon */}
              <div style={{
                width: 46,
                height: 46,
                borderRadius: 15,
                background: 'rgba(15, 23, 42, 0.45)',
                border: '1px solid rgba(255,255,255,0.18)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: 'floatMoonSun 3.2s ease-in-out infinite',
              }}>
                <span style={{ fontSize: 22 }}>🌙</span>
              </div>

              {/* Animated Arrow */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, animation: 'tickerSlide 1.8s ease-in-out infinite' }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'rgba(255,255,255,0.4)' }} />
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'rgba(255,255,255,0.7)' }} />
                <ArrowRight size={16} color="#fde047" />
              </div>

              {/* Rising Sun (Tomorrow Opening) */}
              <div style={{
                width: 56,
                height: 56,
                borderRadius: 18,
                background: 'linear-gradient(135deg, rgba(250,204,21,0.28), rgba(249,115,22,0.28))',
                border: '1.5px solid rgba(253, 224, 71, 0.55)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: 'sunRayPulse 2.4s infinite',
              }}>
                <span style={{ fontSize: 28 }}>{bType === 'nightbite' ? '🔥' : '☀️'}</span>
              </div>
            </div>

            {/* Swinging Hanging Sign Board */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: 'rgba(239, 68, 68, 0.28)',
              border: '1px solid rgba(252, 165, 165, 0.5)',
              color: '#fecaca',
              fontSize: 11,
              fontWeight: 900,
              padding: '4.5px 13px',
              borderRadius: 999,
              marginBottom: 10,
              animation: 'signSwing 3s ease-in-out infinite',
              transformOrigin: 'top center',
            }}>
              🔒 CLOSED NOW · SEE YOU TOMORROW!
            </div>

            <h2 style={{ fontSize: 'clamp(22px, 5vw, 30px)', fontWeight: 900, margin: '0 0 6px', letterSpacing: '-0.02em' }}>
              {theme.title}
            </h2>

            {/* Next Opening Highlight Pill */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              background: '#ffffff',
              color: theme.accentDark,
              fontSize: 13.5,
              fontWeight: 900,
              padding: '9px 18px',
              borderRadius: 13,
              marginTop: 6,
              marginBottom: 18,
              boxShadow: '0 10px 24px rgba(0,0,0,0.22)',
            }}>
              <CalendarClock size={17} />
              <span>{liveStatus.nextOpenLabel}</span>
            </div>

            {/* DETAILED STORE NEWS & BULLET UPDATES BOARD */}
            <div style={{
              background: 'rgba(15, 23, 42, 0.5)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              borderRadius: 18,
              padding: '16px',
              textAlign: 'left',
              marginBottom: 18,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11.5, fontWeight: 900, color: '#fde047' }}>
                  <Newspaper size={14} /> STORE BULLETIN & NEWS
                </span>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#94a3b8' }}>Singampunari</span>
              </div>

              <p style={{ fontSize: 13, lineHeight: 1.55, color: '#f8fafc', fontWeight: 600, margin: '0 0 12px' }}>
                {liveStatus.config.closedNews}
              </p>

              {/* Store-Specific Tomorrow Highlights */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 11.5, color: '#e2e8f0' }}>
                {bType === 'daily_needs' ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span>🥛</span>
                      <span>Fresh morning milk, country eggs & bakery items restocked before opening.</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span>🥬</span>
                      <span>Farm-fresh vegetables & fruits delivered within 60 mins in {selectedArea}.</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span>💳</span>
                      <span>Easy Cash on Delivery (COD) & UPI available as soon as we open.</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span>🍔</span>
                      <span>Hot grilled burgers, club sandwiches & loaded fries cooked fresh to order.</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span>🍹</span>
                      <span>Chilled mint mojitos & thick chocolate shakes delivered hot/cold in 45–60 mins.</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span>🛵</span>
                      <span>Fast evening doorstep delivery across {selectedArea} & nearby villages.</span>
                    </div>
                  </>
                )}
              </div>

              <div style={{ marginTop: 12, paddingTop: 9, borderTop: '1px solid rgba(255,255,255,0.12)', fontSize: 11, color: '#cbd5e1', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                <span>Hours: <strong>{liveStatus.config.hoursText}</strong></span>
                <span>Area: <strong>{selectedArea}</strong></span>
              </div>
            </div>

            {/* DIRECT BUTTON TO 24/7 OPEN SHOPVERSE MARKETPLACE */}
            <button
              type="button"
              onClick={() => history.push('/home?business=standard')}
              style={{
                width: '100%',
                padding: '13.5px 18px',
                borderRadius: 14,
                border: '1px solid rgba(255,255,255,0.25)',
                background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                color: '#ffffff',
                fontSize: 14,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: '0 10px 26px rgba(79, 70, 229, 0.48)',
              }}
            >
              <ShoppingBag size={17} />
              <span>Browse 24/7 ShopVerse Marketplace →</span>
            </button>
          </div>
        </div>
      ) : (
        <>
      {/* STORE CLOUD HERO SECTION */}
      <section style={{
        background: theme.heroGrad,
        color: '#ffffff',
        padding: '18px 14px 20px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute',
          top: -45,
          right: -35,
          width: 220,
          height: 220,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${theme.glow}, transparent 70%)`,
          filter: 'blur(26px)',
          pointerEvents: 'none',
        }} />

        <div style={{ maxWidth: 1080, margin: '0 auto', position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              background: 'rgba(255, 255, 255, 0.14)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.2)',
              padding: '4px 11px',
              borderRadius: 999,
              fontSize: 10.5,
              fontWeight: 800,
            }}>
              <StatusIcon size={12} /> {liveStatus.statusLabel}
            </span>

            <span style={{ fontSize: 10.5, fontWeight: 700, color: 'rgba(255,255,255,0.88)' }}>
              {liveStatus.config.hoursText}
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(22px, 5vw, 30px)', fontWeight: 900, margin: '0 0 3px', letterSpacing: '-0.02em' }}>
            {theme.title}
          </h1>
          <p style={{ fontSize: 12.5, opacity: 0.9, margin: '0 0 14px' }}>{theme.subtitle}</p>

          {/* Working Search Bar */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: '#ffffff',
            borderRadius: 14,
            padding: '10px 13px',
            maxWidth: 640,
            boxShadow: '0 10px 26px rgba(0, 0, 0, 0.22)',
          }}>
            <Search size={17} color="#64748b" style={{ flexShrink: 0 }} />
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
        </div>
      </section>

      {/* PROMINENT STORE CLOSED LOCK BANNER */}
      {!liveStatus.isOpen && (
        <div style={{ maxWidth: 1080, margin: '12px auto 0', padding: '0 14px' }}>
          <div style={{
            background: '#fef2f2',
            border: '1.5px solid #f87171',
            borderRadius: 14,
            padding: '12px 15px',
            color: '#991b1b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 900 }}>🔒 {theme.title} is Currently Closed</div>
              <div style={{ fontSize: 11.5, opacity: 0.9 }}>
                Ordering is paused right now ({liveStatus.config.hoursText}). You can browse items, and order as soon as we open!
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DYNAMIC 3-STORE OFFERS SPACE (Controlled from SuperAdmin Dashboard) */}
      <div style={{ maxWidth: 1080, margin: '12px auto 0', padding: '0 14px' }}>
        <div style={{
          background: currentOffer.active
            ? theme.heroGrad
            : 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
          color: currentOffer.active ? '#ffffff' : '#0f172a',
          borderRadius: 16,
          padding: '12px 15px',
          border: currentOffer.active ? '1px solid rgba(255,255,255,0.2)' : `1.5px dashed ${theme.accent}`,
          boxShadow: currentOffer.active ? theme.cardShadow : '0 4px 14px rgba(15,23,42,0.04)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
            <div style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: currentOffer.active ? 'rgba(255,255,255,0.16)' : theme.softBg,
              color: currentOffer.active ? '#fde047' : theme.accentDark,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}>
              <Gift size={19} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                <span style={{
                  fontSize: 9.5,
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                  padding: '2px 7px',
                  borderRadius: 999,
                  background: currentOffer.active ? '#facc15' : theme.softBg,
                  color: currentOffer.active ? '#0f172a' : theme.accentDark,
                }}>
                  {currentOffer.active ? (currentOffer.badge || 'LIVE OFFER') : 'OFFERS'}
                </span>
                <strong style={{ fontSize: 13.5, fontWeight: 900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {currentOffer.title || 'Offers Coming Soon!'}
                </strong>
              </div>
              <div style={{ fontSize: 11.5, opacity: currentOffer.active ? 0.9 : 0.72, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {currentOffer.subtitle}
              </div>
            </div>
          </div>

          {currentOffer.active && currentOffer.code && (
            <span style={{
              flexShrink: 0,
              background: 'rgba(255,255,255,0.16)',
              border: '1px dashed rgba(255,255,255,0.45)',
              padding: '5px 10px',
              borderRadius: 9,
              fontSize: 11,
              fontWeight: 900,
              letterSpacing: '0.05em',
            }}>
              {currentOffer.code}
            </span>
          )}
        </div>
      </div>

      {/* MAIN FUNCTIONAL CATALOG */}
      <main style={{ maxWidth: 1080, margin: '0 auto', padding: '12px 14px' }}>
        {/* Working Category Chips */}
        <div style={{ display: 'flex', gap: 7, overflowX: 'auto', paddingBottom: 8, marginBottom: 8 }}>
          <button
            type="button"
            onClick={() => setCatSlug('')}
            style={{
              flexShrink: 0,
              borderRadius: 999,
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              border: catSlug === '' ? `1.5px solid ${theme.accentDark}` : '1px solid #cbd5e1',
              background: catSlug === '' ? theme.accentDark : '#ffffff',
              color: catSlug === '' ? '#ffffff' : '#334155',
              boxShadow: catSlug === '' ? `0 4px 12px ${theme.glow}` : 'none',
            }}
          >
            <Sparkles size={12} style={{ marginRight: 4 }} /> All Items
          </button>
          {categories.map(c => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCatSlug(c.slug)}
              style={{
                flexShrink: 0,
                borderRadius: 999,
                padding: '6px 14px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                border: catSlug === c.slug ? `1.5px solid ${theme.accentDark}` : '1px solid #cbd5e1',
                background: catSlug === c.slug ? theme.accentDark : '#ffffff',
                color: catSlug === c.slug ? '#ffffff' : '#334155',
                boxShadow: catSlug === c.slug ? `0 4px 12px ${theme.glow}` : 'none',
              }}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Working Filter, Budget & Sort Controls */}
        <div style={{
          background: '#ffffff',
          padding: '10px 12px',
          borderRadius: 14,
          border: '1px solid #e2e8f0',
          marginBottom: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 800, color: '#0f172a' }}>
              <SlidersHorizontal size={13} color={theme.accentDark} />
              {list.length} {list.length === 1 ? 'Product' : 'Products'}
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: '4px 8px',
                    borderRadius: 8,
                    border: '1px solid #fecaca',
                    background: '#fef2f2',
                    color: '#dc2626',
                    cursor: 'pointer',
                  }}
                >
                  <RotateCcw size={11} /> Reset
                </button>
              )}

              <button
                type="button"
                onClick={() => setOnlyInStock(!onlyInStock)}
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '4px 9px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  border: onlyInStock ? `1px solid ${theme.accentDark}` : '1px solid #cbd5e1',
                  background: onlyInStock ? theme.softBg : '#f8fafc',
                  color: onlyInStock ? theme.accentDark : '#475569',
                }}
              >
                {onlyInStock ? '✓ In Stock' : 'In Stock'}
              </button>

              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '4px 8px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  color: '#334155',
                }}
              >
                <option value="featured">Featured</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
            {theme.budgets.map(b => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBudgetCap(b.id)}
                style={{
                  flexShrink: 0,
                  fontSize: 10.5,
                  fontWeight: 700,
                  padding: '3.5px 10px',
                  borderRadius: 999,
                  cursor: 'pointer',
                  border: budgetCap === b.id ? `1px solid ${theme.accentDark}` : '1px solid #e2e8f0',
                  background: budgetCap === b.id ? theme.softBg : '#f8fafc',
                  color: budgetCap === b.id ? theme.accentDark : '#64748b',
                }}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {/* PRODUCTS DISPLAY */}
        {loading ? (
          <div className="bg-white rounded-4 p-5 text-center border shadow-sm">
            <div className="spinner-border text-primary mb-2" role="status" />
            <h6 className="fw-bold text-secondary mb-0">Loading {theme.title}...</h6>
          </div>
        ) : list.length === 0 ? (
          <div className="bg-white rounded-4 p-5 text-center border shadow-sm">
            <h5 className="fw-bold text-dark mb-1">No matching products found</h5>
            <p className="text-muted small mb-3">Try clearing filters or explore our other stores above.</p>
            {hasActiveFilters && (
              <button type="button" onClick={resetAllFilters} className="btn btn-sm btn-primary fw-bold px-4">
                Reset All Filters
              </button>
            )}
          </div>
        ) : bType === 'nightbite' ? (
          /* NIGHTBITE MENU CARDS WITH LIVE QUANTITY STEPPER */
          <div className="zm-list">
            {list.map(p => {
              const stock = Number(p.stock || 0)
              const qty = getCartQty(p.id)
              return (
                <Link key={p.id} to={`/product/${p.id}/`} className="zm-card" style={{ borderRadius: 18 }}>
                  <div className="zm-left">
                    <div className="zm-veg"><div className="zm-veg-dot" /></div>
                    <h3 className="zm-title">{p.name}</h3>
                    <div className="zm-price">₹{Number(p.price).toFixed(0)}</div>
                    <div className="zm-rate">★ 4.6 · {theme.etaBadge}</div>
                    <p className="zm-desc">{p.description || 'Prepared fresh to order in our Singampunari kitchen.'}</p>
                  </div>
                  <div className="zm-right">
                    <div className="zm-img-box">
                      <ProductArtwork product={p} />
                    </div>
                    {stock <= 0 ? (
                      <div className="zm-add-btn" style={{ borderColor: '#9ca3af', color: '#6b7280' }}>SOLD OUT</div>
                    ) : qty > 0 ? (
                      <div className="zm-add-btn" style={{ background: theme.accentDark, borderColor: theme.accentDark, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 8px' }}>
                        <span onClick={e => handleDecrement(e, p, qty)} style={{ padding: '0 4px', fontWeight: 900 }}>−</span>
                        <span>{qty}</span>
                        <span onClick={e => handleIncrement(e, p, qty)} style={{ padding: '0 4px', fontWeight: 900 }}>+</span>
                      </div>
                    ) : !liveStatus.isOpen ? (
                      <div className="zm-add-btn" style={{ borderColor: '#fecaca', background: '#fef2f2', color: '#dc2626', fontSize: 10 }}>🔒 CLOSED</div>
                    ) : (
                      <button type="button" onClick={e => handleIncrement(e, p, 0)} className="zm-add-btn">
                        ADD +
                      </button>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          /* SHOPVERSE & DAILY NEEDS CLOUD PRODUCT GRID WITH LIVE QUANTITY STEPPER */
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(164px, 1fr))',
            gap: 12,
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
                    borderRadius: 18,
                    overflow: 'hidden',
                    border: '1px solid #e2e8f0',
                    boxShadow: theme.cardShadow,
                    textDecoration: 'none',
                    color: 'inherit',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ position: 'relative', height: 158, background: '#f8fafc', overflow: 'hidden' }}>
                      <ProductArtwork product={p} />
                      <span style={{
                        position: 'absolute',
                        top: 8,
                        left: 8,
                        background: 'rgba(15, 23, 42, 0.82)',
                        backdropFilter: 'blur(6px)',
                        color: '#ffffff',
                        fontSize: 9.5,
                        fontWeight: 800,
                        padding: '3px 8px',
                        borderRadius: 999,
                      }}>
                        {theme.etaBadge}
                      </span>
                    </div>

                    <div style={{ padding: '10px 11px 6px' }}>
                      <div style={{ fontSize: 10, fontWeight: 800, color: theme.accentDark, textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: 2 }}>
                        {p.category_name || (bType === 'daily_needs' ? 'Daily Fresh' : 'ShopVerse')}
                      </div>
                      <h3 style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        color: '#0f172a',
                        margin: '0 0 4px',
                        lineHeight: 1.3,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}>
                        {p.name}
                      </h3>
                      <div style={{ fontSize: 11, color: stock > 0 ? '#64748b' : '#dc2626', fontWeight: 600 }}>
                        {stock > 0 ? `${stock} in stock` : 'Out of stock'}
                      </div>
                    </div>
                  </div>

                  <div style={{ padding: '8px 11px 11px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <span style={{ fontSize: 16, fontWeight: 900, color: '#0f172a' }}>
                      ₹{Number(p.price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    </span>

                    {stock <= 0 ? (
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: '#94a3b8' }}>Sold Out</span>
                    ) : qty > 0 ? (
                      <div
                        onClick={e => { e.preventDefault(); e.stopPropagation() }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          background: theme.accentDark,
                          color: '#ffffff',
                          padding: '5px 8px',
                          borderRadius: 10,
                          fontSize: 12,
                          fontWeight: 900,
                          boxShadow: `0 4px 10px ${theme.glow}`,
                        }}
                      >
                        <button type="button" onClick={e => handleDecrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}>
                          <Minus size={13} />
                        </button>
                        <span>{qty}</span>
                        <button type="button" onClick={e => handleIncrement(e, p, qty)} style={{ border: 'none', background: 'transparent', color: '#fff', padding: 0, display: 'flex', cursor: 'pointer' }}>
                          <Plus size={13} />
                        </button>
                      </div>
                    ) : !liveStatus.isOpen ? (
                      <span style={{ fontSize: 10, fontWeight: 800, color: '#dc2626', background: '#fef2f2', padding: '4px 8px', borderRadius: 8, border: '1px solid #fecaca' }}>
                        🔒 Closed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={e => handleIncrement(e, p, 0)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 10,
                          border: 'none',
                          background: theme.accentDark,
                          color: '#ffffff',
                          fontSize: 11.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                          boxShadow: `0 4px 10px ${theme.glow}`,
                        }}
                      >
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
          bottom: 14,
          left: 14,
          right: 14,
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
              padding: '12px 16px',
              borderRadius: 16,
              boxShadow: '0 14px 32px rgba(15, 23, 42, 0.35)',
              border: '1px solid rgba(255,255,255,0.22)',
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 900 }}>
                {storeCartCount} {storeCartCount === 1 ? 'Item' : 'Items'} · ₹{storeCartTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </div>
              <div style={{ fontSize: 10.5, opacity: 0.85 }}>{selectedArea} · {theme.title}</div>
            </div>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: '#ffffff',
              color: theme.accentDark,
              fontSize: 12,
              fontWeight: 900,
              padding: '7px 14px',
              borderRadius: 10,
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
