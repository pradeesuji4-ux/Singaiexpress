import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, Link, useHistory } from 'react-router-dom'
import { addToCart } from '../actions/cartActions'
import {
  Search, Clock, Zap, Flame, Sparkles, MapPin,
  ShoppingBag, ShoppingBasket, Utensils, SlidersHorizontal,
  CheckCircle2, Truck, ShieldCheck, ArrowRight
} from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { AuthAlertPopup } from '../utils/authAlert'
import { ProductArtwork } from '../components/ProductArtwork'
import './ProductsListPage.css'

const STORE_CLOUD_THEMES = {
  standard: {
    title: 'ShopVerse Marketplace',
    subtitle: 'Mobiles, Fashion, Electronics & Home Essentials',
    cloudGrad: 'linear-gradient(145deg, #0f172a 0%, #1e1b4b 45%, #3730a3 100%)',
    accent: '#6366f1',
    accentDark: '#4f46e5',
    softBg: '#eef2ff',
    glow: 'rgba(99, 102, 241, 0.35)',
    ph: 'Search mobiles, fashion, watches, home...',
    Icon: Clock,
    etaBadge: '2-Day Delivery',
    steps: [
      { step: '1', label: 'Pick Product' },
      { step: '2', label: 'UPI / COD' },
      { step: '3', label: '2-Day Delivery' },
    ],
  },
  daily_needs: {
    title: 'SingaiExpress Daily Needs',
    subtitle: 'Morning Fresh Milk, Eggs, Fruits, Vegetables & Groceries',
    cloudGrad: 'linear-gradient(145deg, #042f2e 0%, #064e3b 50%, #047857 100%)',
    accent: '#10b981',
    accentDark: '#059669',
    softBg: '#ecfdf5',
    glow: 'rgba(16, 185, 129, 0.35)',
    ph: 'Search milk, eggs, bread, fruits, rice...',
    Icon: Zap,
    etaBadge: '60-Min Express',
    steps: [
      { step: '1', label: 'Fresh Pick' },
      { step: '2', label: '1-Tap Cart' },
      { step: '3', label: '60-Min Doorstep' },
    ],
  },
  nightbite: {
    title: 'NightBite Cravings',
    subtitle: 'Hot Grilled Burgers, Mint Mojitos, Sandwiches & Shakes',
    cloudGrad: 'linear-gradient(145deg, #2a0813 0%, #881337 50%, #be123c 100%)',
    accent: '#f43f5e',
    accentDark: '#e11d48',
    softBg: '#fff1f2',
    glow: 'rgba(244, 63, 94, 0.35)',
    ph: 'Search burgers, mojitos, sandwiches, pizza...',
    Icon: Flame,
    etaBadge: 'Hot in 45 Mins',
    steps: [
      { step: '1', label: 'Choose Dish' },
      { step: '2', label: 'Freshly Cooked' },
      { step: '3', label: 'Hot Delivery' },
    ],
  },
}

function ProductsListPage() {
  const dispatch = useDispatch()
  const location = useLocation()
  const history = useHistory()
  const bType = new URLSearchParams(location.search).get('business') || localStorage.getItem('sv_active_store') || 'standard'
  const theme = STORE_CLOUD_THEMES[bType] || STORE_CLOUD_THEMES.standard
  const StatusIcon = theme.Icon

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const cartItems = useSelector(state => state.cartReducer?.cartItems || [])

  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [catSlug, setCatSlug] = useState('')
  const [q, setQ] = useState('')
  const [sortBy, setSortBy] = useState('featured')
  const [onlyInStock, setOnlyInStock] = useState(false)
  const [addedId, setAddedId] = useState(null)
  const [alert, setAlert] = useState(null)

  const liveStatus = getStoreStatus(bType, userInfo)
  const getTok = () => userInfo?.token || (() => { try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' } })()
  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`

  useEffect(() => {
    localStorage.setItem('sv_active_store', bType)
    setCatSlug('')
    setQ('')
    setSortBy('featured')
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

  let list = products.filter(p => !q.trim() || (p.name || '').toLowerCase().includes(q.toLowerCase()) || (p.description || '').toLowerCase().includes(q.toLowerCase()))
  if (onlyInStock) list = list.filter(p => Number(p.stock || 0) > 0)
  if (sortBy === 'price_asc') list = [...list].sort((a, b) => Number(a.price) - Number(b.price))
  if (sortBy === 'price_desc') list = [...list].sort((a, b) => Number(b.price) - Number(a.price))

  const storeCartCount = cartItems
    .filter(item => (item.business_type || 'standard') === bType)
    .reduce((sum, item) => sum + Number(item.qty || 0), 0)

  const quickAdd = (e, p) => {
    e.preventDefault(); e.stopPropagation()
    if (!liveStatus.isOpen) {
      setAlert({ type: 'error', title: 'Store Closed', message: `Open during ${liveStatus.config.hoursText}.`, id: Date.now() })
      return
    }
    dispatch(addToCart({ id: p.id, name: p.name, image: p.image || '', price: p.price, stock: p.stock, business_type: bType }, 1))
    setAddedId(p.id); setTimeout(() => setAddedId(null), 1000)
    setAlert({ type: 'success', title: 'Added to Cart', message: `${p.name} added!`, id: Date.now() })
  }

  return (
    <div style={{ background: '#f1f5f9', minHeight: '100vh', paddingBottom: 96, fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* TOP CLOUD NAVIGATION BAR (Clear of Floating Menu) */}
      <header style={{
        background: 'rgba(255, 255, 255, 0.92)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid #e2e8f0',
        position: 'sticky',
        top: 0,
        zIndex: 25,
        boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)',
      }}>
        {/* Location Bar */}
        <div style={{
          background: '#090d16',
          color: '#f8fafc',
          padding: '6px 76px 6px 14px',
          fontSize: 11,
          display: 'flex',
          alignItems: 'center',
          gap: 5,
        }}>
          <MapPin size={12} color="#38bdf8" style={{ flexShrink: 0 }} />
          <span style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Singampunari <span style={{ color: '#94a3b8', fontWeight: 500 }}>· Kannamangalapatti · A. Kalappur · S.S. Kottai</span>
          </span>
        </div>

        {/* 3-Store Glass Pill Switcher */}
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

      {/* ADVANCED CLOUD HERO SECTION */}
      <section style={{
        background: theme.cloudGrad,
        color: '#ffffff',
        padding: '18px 14px 22px',
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Ambient Cloud Glow */}
        <div style={{
          position: 'absolute',
          top: -40,
          right: -30,
          width: 220,
          height: 220,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${theme.glow}, transparent 70%)`,
          filter: 'blur(24px)',
          pointerEvents: 'none',
        }} />

        <div style={{ maxWidth: 1080, margin: '0 auto', position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              background: 'rgba(255, 255, 255, 0.12)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              padding: '4px 11px',
              borderRadius: 999,
              fontSize: 10.5,
              fontWeight: 700,
            }}>
              <StatusIcon size={12} /> {liveStatus.statusLabel}
            </span>

            <span style={{ fontSize: 10.5, fontWeight: 700, color: 'rgba(255,255,255,0.85)' }}>
              {liveStatus.config.hoursText}
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(22px, 5vw, 30px)', fontWeight: 900, margin: '0 0 3px', letterSpacing: '-0.02em' }}>
            {theme.title}
          </h1>
          <p style={{ fontSize: 12.5, opacity: 0.9, margin: '0 0 14px' }}>{theme.subtitle}</p>

          {/* Glass Search Box */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: '#ffffff',
            borderRadius: 14,
            padding: '10px 13px',
            maxWidth: 640,
            boxShadow: '0 10px 26px rgba(0, 0, 0, 0.2)',
            marginBottom: 14,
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

          {/* 3-STEP EASY-TO-UNDERSTAND CLOUD ORDER FLOW */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 6,
            maxWidth: 640,
            background: 'rgba(255, 255, 255, 0.08)',
            backdropFilter: 'blur(10px)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            borderRadius: 12,
            padding: '7px 8px',
          }}>
            {theme.steps.map((s) => (
              <div key={s.step} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                <span style={{
                  width: 17,
                  height: 17,
                  borderRadius: '50%',
                  background: '#ffffff',
                  color: theme.accentDark,
                  fontSize: 10,
                  fontWeight: 900,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  {s.step}
                </span>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MAIN CATALOG CONTAINER */}
      <main style={{ maxWidth: 1080, margin: '0 auto', padding: '14px' }}>
        {/* Category Chips */}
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

        {/* Clean Single-Line Sort & Stock Bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#ffffff',
          padding: '8px 12px',
          borderRadius: 12,
          border: '1px solid #e2e8f0',
          marginBottom: 14,
        }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 800, color: '#0f172a' }}>
            <SlidersHorizontal size={13} color={theme.accentDark} />
            {list.length} {list.length === 1 ? 'Item' : 'Items'}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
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

        {/* PRODUCTS DISPLAY */}
        {loading ? (
          <div className="bg-white rounded-4 p-5 text-center border shadow-sm">
            <div className="spinner-border text-primary mb-2" role="status" />
            <h6 className="fw-bold text-secondary mb-0">Loading {theme.title}...</h6>
          </div>
        ) : list.length === 0 ? (
          <div className="bg-white rounded-4 p-5 text-center border shadow-sm">
            <h5 className="fw-bold text-dark mb-1">No items available right now</h5>
            <p className="text-muted small mb-0">Please check back soon or explore our other stores above.</p>
          </div>
        ) : bType === 'nightbite' ? (
          /* NIGHTBITE CLOUD KITCHEN CARDS */
          <div className="zm-list">
            {list.map(p => {
              const stock = Number(p.stock || 0)
              return (
                <Link key={p.id} to={`/product/${p.id}/`} className="zm-card" style={{ borderRadius: 16 }}>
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
                    {stock > 0 ? (
                      <button type="button" onClick={e => quickAdd(e, p)} className="zm-add-btn" style={addedId === p.id ? { background: '#059669', borderColor: '#059669', color: '#fff' } : {}}>
                        {addedId === p.id ? 'ADDED ✓' : 'ADD +'}
                      </button>
                    ) : <div className="zm-add-btn" style={{ borderColor: '#9ca3af', color: '#6b7280' }}>SOLD OUT</div>}
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          /* CLOUD GLASS 2-COLUMN PRODUCT GRID (ShopVerse & Daily Needs) */
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(162px, 1fr))',
            gap: 12,
          }}>
            {list.map(p => {
              const stock = Number(p.stock || 0)
              return (
                <Link
                  key={p.id}
                  to={`/product/${p.id}/`}
                  style={{
                    background: '#ffffff',
                    borderRadius: 18,
                    overflow: 'hidden',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 6px 18px rgba(15, 23, 42, 0.05)',
                    textDecoration: 'none',
                    color: 'inherit',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ position: 'relative', height: 156, background: '#f8fafc', overflow: 'hidden' }}>
                      <ProductArtwork product={p} />
                      <span style={{
                        position: 'absolute',
                        top: 8,
                        left: 8,
                        background: 'rgba(15, 23, 42, 0.8)',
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

                    {stock > 0 ? (
                      <button
                        type="button"
                        onClick={e => quickAdd(e, p)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: 10,
                          border: 'none',
                          background: addedId === p.id ? '#059669' : theme.accentDark,
                          color: '#ffffff',
                          fontSize: 11.5,
                          fontWeight: 800,
                          cursor: 'pointer',
                          boxShadow: `0 4px 10px ${theme.glow}`,
                        }}
                      >
                        {addedId === p.id ? 'Added ✓' : '+ Add'}
                      </button>
                    ) : (
                      <span style={{ fontSize: 10.5, fontWeight: 700, color: '#94a3b8' }}>Sold Out</span>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        )}

        {/* TRUST FOOTER STRIP */}
        <div style={{
          marginTop: 22,
          background: '#ffffff',
          borderRadius: 16,
          padding: '12px 14px',
          border: '1px solid #e2e8f0',
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 8,
          textAlign: 'center',
        }}>
          <div>
            <Truck size={16} color={theme.accentDark} style={{ marginBottom: 3 }} />
            <div style={{ fontSize: 11, fontWeight: 800, color: '#0f172a' }}>Local Delivery</div>
            <div style={{ fontSize: 9.5, color: '#64748b' }}>Singampunari & Nearby</div>
          </div>
          <div>
            <CheckCircle2 size={16} color={theme.accentDark} style={{ marginBottom: 3 }} />
            <div style={{ fontSize: 11, fontWeight: 800, color: '#0f172a' }}>Fresh & Verified</div>
            <div style={{ fontSize: 9.5, color: '#64748b' }}>100% Quality Check</div>
          </div>
          <div>
            <ShieldCheck size={16} color={theme.accentDark} style={{ marginBottom: 3 }} />
            <div style={{ fontSize: 11, fontWeight: 800, color: '#0f172a' }}>Easy Payment</div>
            <div style={{ fontSize: 9.5, color: '#64748b' }}>UPI / Card / COD</div>
          </div>
        </div>
      </main>

      {/* FLOATING BOTTOM CHECKOUT BAR WHEN ITEMS ARE IN CART */}
      {storeCartCount > 0 && (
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
              background: theme.cloudGrad,
              color: '#ffffff',
              textDecoration: 'none',
              padding: '12px 16px',
              borderRadius: 16,
              boxShadow: '0 14px 32px rgba(15, 23, 42, 0.35)',
              border: '1px solid rgba(255,255,255,0.2)',
            }}
          >
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 900 }}>
                {storeCartCount} {storeCartCount === 1 ? 'Item' : 'Items'} in {theme.title}
              </div>
              <div style={{ fontSize: 10.5, opacity: 0.85 }}>Tap to review cart & checkout</div>
            </div>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: '#ffffff',
              color: theme.accentDark,
              fontSize: 12,
              fontWeight: 900,
              padding: '7px 13px',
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
