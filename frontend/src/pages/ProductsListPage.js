import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, Link, useHistory } from 'react-router-dom'
import { addToCart } from '../actions/cartActions'
import { getWishlist } from '../actions/wishlistActions'
import {
  Search, Clock, Zap, Flame, Sparkles, Heart, ShieldCheck, Truck,
  RotateCcw, CreditCard, SlidersHorizontal, CheckCircle2, MapPin,
  ShoppingBag, ShoppingBasket, Utensils, PhoneCall, Tag
} from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { AuthAlertPopup } from '../utils/authAlert'
import { ProductArtwork } from '../components/ProductArtwork'
import './ProductsListPage.css'

const SINGAMPUNARI_ZONES = 'Singampunari Town · A. Kalappur · Kannamangalapatti · S.S. Kottai · Piranmalai'

const STORE_THEMES = {
  standard: {
    title: 'ShopVerse Marketplace',
    tagline: 'Electronics, Fashion, Home Appliances & Rentals for Singampunari',
    bannerTitle: 'Singampunari Mega Shopping Festival',
    bannerSub: 'Top-quality fashion, mobiles, home appliances & event rentals delivered to your doorstep in 2 days.',
    bannerTag: '24/7 ONLINE MEGA STORE',
    bg: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 48%, #4f46e5 100%)',
    accent: '#4f46e5',
    pillBg: '#4f46e5',
    ph: 'Search mobiles, fashion, home appliances...',
    Icon: Clock,
    quickTags: ['Electronics', 'Fashion', 'Home', 'Watches', 'Shoes'],
    perks: [
      { icon: Truck, label: '2-Day Local Delivery' },
      { icon: ShieldCheck, label: '100% Genuine Quality' },
      { icon: RotateCcw, label: 'Easy Local Replacement' },
      { icon: CreditCard, label: 'UPI / Card / COD' },
    ],
  },
  daily_needs: {
    title: 'SingaiExpress Daily Needs',
    tagline: 'Farm Fresh Milk, Eggs, Vegetables, Fruits & Groceries in 1 Hour',
    bannerTitle: '60-Min Fresh Home Delivery',
    bannerSub: 'Morning farm milk, country eggs, fresh vegetables & daily groceries across Singampunari.',
    bannerTag: '1-HOUR EXPRESS GROCERY',
    bg: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #10b981 100%)',
    accent: '#059669',
    pillBg: '#059669',
    ph: 'Search milk, eggs, bread, vegetables, rice...',
    Icon: Zap,
    quickTags: ['Milk', 'Eggs', 'Bread', 'Vegetables', 'Fruits', 'Groceries'],
    perks: [
      { icon: Zap, label: '60-Min Doorstep Delivery' },
      { icon: CheckCircle2, label: 'Farm Fresh Morning Stock' },
      { icon: ShieldCheck, label: 'Clean & Hygienic Pack' },
      { icon: CreditCard, label: 'Pay on Delivery / UPI' },
    ],
  },
  nightbite: {
    title: 'NightBite Cravings',
    tagline: 'Hot Grilled Burgers, Chilled Mojitos, Sandwiches & Shakes',
    bannerTitle: 'Freshly Cooked in Singampunari Kitchen',
    bannerSub: 'Prepared hot only after you order — delivered piping hot to your home in 45–60 mins.',
    bannerTag: 'LIVE EVENING CLOUD KITCHEN',
    bg: 'linear-gradient(135deg, #881337 0%, #be123c 50%, #f97316 100%)',
    accent: '#e11d48',
    pillBg: '#e11d48',
    ph: 'Search burgers, mojitos, sandwiches, pizza...',
    Icon: Flame,
    quickTags: ['Burger', 'Mojito', 'Sandwich', 'Pizza', 'Fries', 'Shake'],
    perks: [
      { icon: Flame, label: 'Cooked Fresh to Order' },
      { icon: Zap, label: 'Hot 1-Hour Delivery' },
      { icon: ShieldCheck, label: '100% Hygienic Kitchen' },
      { icon: CreditCard, label: 'UPI / Cash on Delivery' },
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
  const reduxWish = useSelector(state => state.wishlistReducer?.products || [])

  const [wishIds, setWishIds] = useState([])
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [catSlug, setCatSlug] = useState('')
  const [q, setQ] = useState('')
  const [sortBy, setSortBy] = useState('featured')
  const [priceCap, setPriceCap] = useState('all')
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [addedId, setAddedId] = useState(null)
  const [alert, setAlert] = useState(null)

  const liveStatus = getStoreStatus(bType, userInfo)
  const getTok = () => userInfo?.token || (() => { try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' } })()
  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`

  useEffect(() => { setWishIds(reduxWish.map(w => String(w.id))) }, [reduxWish])
  useEffect(() => { if (getTok()) dispatch(getWishlist()) }, [dispatch, userInfo?.token])
  useEffect(() => {
    localStorage.setItem('sv_active_store', bType)
    setCatSlug('')
    setQ('')
    setSortBy('featured')
    setPriceCap('all')
  }, [bType])

  useEffect(() => {
    const tok = getTok()
    axios.get(`${apiBase}/api/categories/?business_type=${encodeURIComponent(bType)}`, tok ? { headers: { Authorization: `Bearer ${tok}` } } : {})
      .then(r => setCategories(Array.isArray(r.data) ? r.data : (r.data?.results || []))).catch(() => setCategories([]))
  }, [bType, userInfo?.token])

  useEffect(() => {
    setLoading(true)
    const tok = getTok()
    const cq = catSlug ? `&category=${encodeURIComponent(catSlug)}` : ''
    axios.get(`${apiBase}/api/products/?business_type=${encodeURIComponent(bType)}${cq}`, tok ? { headers: { Authorization: `Bearer ${tok}` } } : {})
      .then(r => setProducts(Array.isArray(r.data) ? r.data : (r.data?.results || []))).catch(() => setProducts([])).finally(() => setLoading(false))
  }, [bType, catSlug, userInfo?.token])

  let list = products.filter(p => !q.trim() || (p.name || '').toLowerCase().includes(q.toLowerCase()) || (p.description || '').toLowerCase().includes(q.toLowerCase()))
  if (onlyInStock) list = list.filter(p => Number(p.stock || 0) > 0)
  if (priceCap === 'under_199') list = list.filter(p => Number(p.price) <= 199)
  if (priceCap === 'under_499') list = list.filter(p => Number(p.price) <= 499)
  if (priceCap === 'under_999') list = list.filter(p => Number(p.price) <= 999)
  if (sortBy === 'price_asc') list = [...list].sort((a, b) => Number(a.price) - Number(b.price))
  if (sortBy === 'price_desc') list = [...list].sort((a, b) => Number(b.price) - Number(a.price))

  const toggleWish = async (e, p) => {
    e.preventDefault(); e.stopPropagation()
    const tok = getTok()
    if (!tok) return
    const headers = { Authorization: `Bearer ${tok}` }
    const idStr = String(p.id)
    const has = wishIds.includes(idStr)
    try {
      if (has) {
        setWishIds(prev => prev.filter(x => x !== idStr))
        await axios.delete(`${apiBase}/api/wishlist/${p.id}/`, { headers })
        await dispatch(getWishlist())
      } else {
        setWishIds(prev => [...prev, idStr])
        await axios.post(`${apiBase}/api/wishlist/`, { product_id: p.id, id: p.id }, { headers })
        await dispatch(getWishlist())
      }
    } catch {}
  }

  const quickAdd = (e, p) => {
    e.preventDefault(); e.stopPropagation()
    if (!liveStatus.isOpen) {
      setAlert({ type: 'error', title: 'Store Closed', message: `Open during ${liveStatus.config.hoursText}.`, id: Date.now() })
      return
    }
    dispatch(addToCart({ id: p.id, name: p.name, image: p.image || '', price: p.price, stock: p.stock, business_type: bType }, 1))
    setAddedId(p.id); setTimeout(() => setAddedId(null), 1100)
    setAlert({ type: 'success', title: 'Added to Cart', message: `${p.name} added to cart!`, id: Date.now() })
  }

  return (
    <div className="sv-app" style={{ background: '#f1f5f9', minHeight: '100vh', paddingBottom: 88 }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* SINGAMPUNARI HYPERLOCAL DELIVERY BAR */}
      <div style={{ background: '#0f172a', color: '#e2e8f0', fontSize: 11, padding: '6px 14px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            <MapPin size={12} color="#38bdf8" style={{ flexShrink: 0 }} />
            <strong style={{ color: '#fff' }}>Delivering to:</strong>
            <span style={{ color: '#94a3b8' }}>{SINGAMPUNARI_ZONES}</span>
          </div>
          <Link to="/stores/" style={{ color: '#818cf8', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap', flexShrink: 0 }}>
            All Stores
          </Link>
        </div>
      </div>

      {/* 3-IN-1 INSTANT STORE SWITCHER TABS */}
      <div style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', padding: '8px 12px', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
          {[
            { id: 'standard', label: 'ShopVerse', sub: '2 Days', icon: ShoppingBag, color: '#4f46e5' },
            { id: 'daily_needs', label: 'Daily Needs', sub: '1 Hr', icon: ShoppingBasket, color: '#059669' },
            { id: 'nightbite', label: 'NightBite', sub: 'Hot 1 Hr', icon: Utensils, color: '#e11d48' },
          ].map(tab => {
            const TabIcon = tab.icon
            const active = bType === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => history.push(`/home?business=${tab.id}`)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  padding: '7px 6px', borderRadius: 10, cursor: 'pointer',
                  border: active ? `1.5px solid ${tab.color}` : '1px solid #e2e8f0',
                  background: active ? `${tab.color}12` : '#f8fafc',
                  color: active ? tab.color : '#475569',
                  transition: 'all 0.2s ease',
                }}
              >
                <TabIcon size={14} style={{ flexShrink: 0 }} />
                <div style={{ textAlign: 'left', lineHeight: 1.15 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 800 }}>{tab.label}</div>
                  <div style={{ fontSize: 9.5, opacity: 0.85, fontWeight: 600 }}>{tab.sub}</div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* STORE HERO HEADER */}
      <div className="sv-hero" style={{ background: theme.bg, padding: '18px 16px 22px', color: '#fff' }}>
        <div className="sv-hero-in" style={{ maxWidth: 1120, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <div className="sv-pill-live" style={{ margin: 0 }}>
              <StatusIcon size={13} />
              <span>{liveStatus.statusLabel}</span>
            </div>
            <span style={{ fontSize: 11, fontWeight: 700, background: 'rgba(255,255,255,0.16)', padding: '4px 10px', borderRadius: 999 }}>
              {liveStatus.config.hoursText}
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(22px, 5vw, 32px)', fontWeight: 900, margin: '0 0 4px' }}>{theme.title}</h1>
          <p style={{ fontSize: 13, opacity: 0.92, margin: '0 0 14px' }}>{theme.tagline}</p>

          {/* SEARCH BAR */}
          <div className="sv-search" style={{ maxWidth: 680 }}>
            <Search size={18} color="#6b7280" />
            <input type="text" placeholder={theme.ph} value={q} onChange={e => setQ(e.target.value)} />
            {q && (
              <button type="button" onClick={() => setQ('')} style={{ border: 'none', background: 'transparent', color: '#64748b', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                Clear
              </button>
            )}
          </div>

          {/* QUICK SEARCH CHIPS FOR SINGAMPUNARI USERS */}
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', marginTop: 10, paddingBottom: 2 }}>
            {theme.quickTags.map(tag => (
              <button
                key={tag}
                type="button"
                onClick={() => setQ(q === tag ? '' : tag)}
                style={{
                  flexShrink: 0, fontSize: 11, fontWeight: 700,
                  padding: '4px 11px', borderRadius: 999, cursor: 'pointer',
                  border: '1px solid rgba(255,255,255,0.28)',
                  background: q === tag ? '#ffffff' : 'rgba(255,255,255,0.12)',
                  color: q === tag ? theme.accent : '#ffffff',
                }}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="sv-body" style={{ maxWidth: 1120, margin: '0 auto', padding: '14px' }}>
        {/* STORE FEATURE & TRUST STRIP */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: 8,
          marginBottom: 14,
        }}>
          {theme.perks.map((perk) => {
            const PerkIcon = perk.icon
            return (
              <div key={perk.label} style={{
                background: '#ffffff',
                borderRadius: 12,
                padding: '9px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                border: '1px solid #e2e8f0',
                boxShadow: '0 2px 6px rgba(15,23,42,0.03)',
              }}>
                <div style={{
                  width: 28, height: 28, borderRadius: 8,
                  background: `${theme.accent}15`, color: theme.accent,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <PerkIcon size={15} />
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#1e293b', lineHeight: 1.2 }}>{perk.label}</span>
              </div>
            )
          })}
        </div>

        {/* PROMO HIGHLIGHT BANNER */}
        <div style={{
          background: theme.bg,
          borderRadius: 16,
          padding: '16px 18px',
          color: '#fff',
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          boxShadow: '0 10px 24px rgba(15,23,42,0.14)',
        }}>
          <div>
            <span style={{
              display: 'inline-block', fontSize: 10, fontWeight: 800,
              background: 'rgba(255,255,255,0.18)', padding: '3px 9px', borderRadius: 999,
              marginBottom: 6, letterSpacing: '0.05em',
            }}>
              {theme.bannerTag}
            </span>
            <h2 style={{ fontSize: 18, fontWeight: 800, margin: '0 0 3px' }}>{theme.bannerTitle}</h2>
            <p style={{ fontSize: 12, opacity: 0.9, margin: 0 }}>{theme.bannerSub}</p>
          </div>
          <div style={{
            background: 'rgba(255,255,255,0.16)', backdropFilter: 'blur(6px)',
            padding: '8px 14px', borderRadius: 12, fontSize: 12, fontWeight: 800,
          }}>
            {liveStatus.config.deliveryEta}
          </div>
        </div>

        {/* HORIZONTAL SCROLLABLE CATEGORIES */}
        <div className="sv-cats" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 8, marginBottom: 10 }}>
          <button type="button" onClick={() => setCatSlug('')} className="sv-cat" style={{ flexShrink: 0, ...(catSlug === '' ? { background: theme.pillBg, color: '#fff', borderColor: theme.pillBg } : {}) }}>
            <Sparkles size={13} style={{ marginRight: 4 }} /> All Items
          </button>
          {categories.map(c => (
            <button key={c.id} type="button" onClick={() => setCatSlug(c.slug)} className="sv-cat" style={{ flexShrink: 0, ...(catSlug === c.slug ? { background: theme.pillBg, color: '#fff', borderColor: theme.pillBg } : {}) }}>
              {c.name}
            </button>
          ))}
        </div>

        {/* BUDGET & STOCK FILTER BAR */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap',
          gap: 8, background: '#ffffff', padding: '10px 12px', borderRadius: 12,
          border: '1px solid #e2e8f0', marginBottom: 14,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 800, color: '#1e293b', marginRight: 4 }}>
              <SlidersHorizontal size={13} color={theme.accent} /> {list.length} Items
            </span>

            {[
              { id: 'all', label: 'All Prices' },
              { id: 'under_199', label: 'Under ₹199' },
              { id: 'under_499', label: 'Under ₹499' },
              { id: 'under_999', label: 'Under ₹999' },
            ].map(pf => (
              <button
                key={pf.id}
                type="button"
                onClick={() => setPriceCap(pf.id)}
                style={{
                  fontSize: 11, fontWeight: 700, padding: '4px 9px', borderRadius: 999, cursor: 'pointer',
                  border: priceCap === pf.id ? `1px solid ${theme.accent}` : '1px solid #cbd5e1',
                  background: priceCap === pf.id ? `${theme.accent}15` : '#f8fafc',
                  color: priceCap === pf.id ? theme.accent : '#475569',
                }}
              >
                {pf.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => setOnlyInStock(!onlyInStock)}
              style={{
                fontSize: 11, fontWeight: 700, padding: '5px 10px', borderRadius: 8, cursor: 'pointer',
                border: onlyInStock ? `1px solid ${theme.accent}` : '1px solid #cbd5e1',
                background: onlyInStock ? `${theme.accent}15` : '#fff',
                color: onlyInStock ? theme.accent : '#475569',
              }}
            >
              {onlyInStock ? '✓ In Stock' : 'In Stock'}
            </button>

            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              style={{
                fontSize: 11, fontWeight: 700, padding: '5px 8px', borderRadius: 8,
                border: '1px solid #cbd5e1', background: '#fff', color: '#334155',
              }}
            >
              <option value="featured">Featured</option>
              <option value="price_asc">Price: Low → High</option>
              <option value="price_desc">Price: High → Low</option>
            </select>
          </div>
        </div>

        {/* PRODUCT GRID / LIST */}
        {loading ? (
          <div className="bg-white rounded-3 p-5 text-center border"><h5>Loading {theme.title}...</h5></div>
        ) : list.length === 0 ? (
          <div className="bg-white rounded-3 p-5 text-center border">
            <h5>No matching items found</h5>
            <p className="text-muted small mb-2">Try clearing search or price filters.</p>
            <button type="button" onClick={() => { setQ(''); setCatSlug(''); setPriceCap('all'); setOnlyInStock(false) }} className="btn btn-sm btn-primary">
              Reset Filters
            </button>
          </div>
        ) : bType === 'nightbite' ? (
          /* NIGHTBITE CLOUD KITCHEN MENU CARDS */
          <div className="zm-list">
            {list.map(p => {
              const wished = wishIds.includes(String(p.id))
              const stock = Number(p.stock || 0)
              return (
                <Link key={p.id} to={`/product/${p.id}/`} className="zm-card">
                  <div className="zm-left">
                    <div className="zm-veg"><div className="zm-veg-dot" /></div>
                    <h3 className="zm-title">{p.name}</h3>
                    <div className="zm-price">₹{Number(p.price).toFixed(0)}</div>
                    <div className="zm-rate">★ 4.6 · Hot in 45–60 Mins</div>
                    <p className="zm-desc">{p.description || 'Freshly prepared hot to order in our Singampunari NightBite kitchen.'}</p>
                  </div>
                  <div className="zm-right">
                    <div className="zm-img-box">
                      <ProductArtwork product={p} />
                      <button type="button" onClick={e => toggleWish(e, p)} className="fk-heart" style={{ width: 28, height: 28, top: 6, right: 6 }}>
                        <Heart size={14} fill={wished ? '#e23744' : 'none'} color={wished ? '#e23744' : '#6b7280'} />
                      </button>
                    </div>
                    {stock > 0 ? (
                      <button type="button" onClick={e => quickAdd(e, p)} className="zm-add-btn" style={addedId === p.id ? { background: '#0c831f', borderColor: '#0c831f', color: '#fff' } : {}}>
                        {addedId === p.id ? 'ADDED ✓' : 'ADD +'}
                      </button>
                    ) : <div className="zm-add-btn" style={{ borderColor: '#9ca3af', color: '#6b7280' }}>SOLD OUT</div>}
                  </div>
                </Link>
              )
            })}
          </div>
        ) : bType === 'daily_needs' ? (
          /* SINGAIEXPRESS DAILY NEEDS QUICK-COMMERCE CARDS */
          <div className="bk-grid">
            {list.map(p => {
              const wished = wishIds.includes(String(p.id))
              const stock = Number(p.stock || 0)
              return (
                <Link key={p.id} to={`/product/${p.id}/`} className="bk-card">
                  <div>
                    <div className="bk-img-box">
                      <ProductArtwork product={p} />
                      <button type="button" onClick={e => toggleWish(e, p)} className="fk-heart" style={{ width: 28, height: 28 }}>
                        <Heart size={14} fill={wished ? '#e23744' : 'none'} color={wished ? '#e23744' : '#6b7280'} />
                      </button>
                    </div>
                    <div className="bk-eta">⚡ 60 MINS</div>
                    <h3 className="bk-title">{p.name}</h3>
                    <div className="bk-unit">{stock > 0 ? `${stock} packs available` : 'Out of stock'}</div>
                  </div>
                  <div className="bk-foot">
                    <span className="bk-price">₹{Number(p.price).toFixed(0)}</span>
                    {stock > 0 ? (
                      <button type="button" onClick={e => quickAdd(e, p)} className="bk-add" style={addedId === p.id ? { background: '#0c831f', color: '#fff' } : {}}>
                        {addedId === p.id ? 'ADDED' : 'ADD'}
                      </button>
                    ) : <span className="badge bg-secondary">Out</span>}
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          /* SHOPVERSE MARKETPLACE PREMIUM CARDS */
          <div className="fk-grid">
            {list.map(p => {
              const wished = wishIds.includes(String(p.id))
              const stock = Number(p.stock || 0)
              return (
                <Link key={p.id} to={`/product/${p.id}/`} className="fk-card">
                  <div className="fk-img-box">
                    <ProductArtwork product={p} />
                    <button type="button" onClick={e => toggleWish(e, p)} className="fk-heart">
                      <Heart size={15} fill={wished ? '#ff3f6c' : 'none'} color={wished ? '#ff3f6c' : '#6b7280'} />
                    </button>
                  </div>
                  <div className="fk-info">
                    <div>
                      <div className="fk-brand">{p.category_name || 'ShopVerse'}</div>
                      <h3 className="fk-title">{p.name}</h3>
                      <div className="fk-rating">4.5 ★</div>
                    </div>
                    <div>
                      <div className="fk-price">₹{Number(p.price).toFixed(0)}</div>
                      <div className="fk-deliv">{stock > 0 ? 'Free Singampunari delivery · 2 Days' : 'Currently unavailable'}</div>
                      {stock > 0 ? (
                        <button type="button" onClick={e => quickAdd(e, p)} className="fk-btn" style={addedId === p.id ? { background: '#388e3c' } : {}}>
                          {addedId === p.id ? 'Added to Cart ✓' : 'Add to Cart'}
                        </button>
                      ) : <button type="button" disabled className="fk-btn" style={{ background: '#9ca3af' }}>Out of Stock</button>}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}

        {/* SINGAMPUNARI LOCAL SUPPORT & GUARANTEE FOOTER CARD */}
        <div style={{
          marginTop: 24,
          background: '#0f172a',
          color: '#f8fafc',
          borderRadius: 16,
          padding: '16px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 800, color: '#38bdf8', marginBottom: 3 }}>
              <Tag size={14} /> Singampunari Local Promise
            </div>
            <p style={{ fontSize: 11.5, color: '#94a3b8', margin: 0 }}>
              Fast doorstep delivery across Singampunari, A. Kalappur, Kannamangalapatti & nearby villages.
            </p>
          </div>
          <Link to="/orders/" style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: theme.accent, color: '#fff', textDecoration: 'none',
            fontSize: 12, fontWeight: 700, padding: '8px 14px', borderRadius: 10,
          }}>
            <PhoneCall size={13} /> Track My Orders
          </Link>
        </div>
      </div>
    </div>
  )
}

export default ProductsListPage
