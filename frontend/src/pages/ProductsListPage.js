import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, Link, useHistory } from 'react-router-dom'
import { addToCart } from '../actions/cartActions'
import {
  Search, Clock, Zap, Flame, Sparkles, ShieldCheck, Truck,
  CreditCard, SlidersHorizontal, CheckCircle2, MapPin,
  ShoppingBag, ShoppingBasket, Utensils, Plus
} from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { AuthAlertPopup } from '../utils/authAlert'
import { ProductArtwork } from '../components/ProductArtwork'
import { canManageProducts } from '../utils/permissions'
import './ProductsListPage.css'

const STORE_THEMES = {
  standard: {
    title: 'ShopVerse Marketplace',
    tagline: 'Electronics, Fashion, Home & Rentals · 2-Day Delivery',
    bg: 'linear-gradient(135deg, #1e1b4b 0%, #3730a3 55%, #4f46e5 100%)',
    accent: '#4f46e5',
    ph: 'Search electronics, fashion, appliances...',
    Icon: Clock,
    trust: '🚚 2-Day Delivery  ·  🛡️ 100% Genuine  ·  💳 UPI / COD',
  },
  daily_needs: {
    title: 'SingaiExpress Daily Needs',
    tagline: 'Fresh Milk, Eggs, Vegetables & Groceries in 60 Mins',
    bg: 'linear-gradient(135deg, #064e3b 0%, #047857 55%, #10b981 100%)',
    accent: '#059669',
    ph: 'Search milk, eggs, bread, vegetables...',
    Icon: Zap,
    trust: '⚡ 60-Min Express  ·  🥬 Farm Fresh Stock  ·  💳 Pay on Delivery',
  },
  nightbite: {
    title: 'NightBite Cravings',
    tagline: 'Hot Burgers, Chilled Mojitos, Sandwiches & Shakes',
    bg: 'linear-gradient(135deg, #881337 0%, #be123c 55%, #f97316 100%)',
    accent: '#e11d48',
    ph: 'Search burgers, mojitos, sandwiches, pizza...',
    Icon: Flame,
    trust: '🔥 Cooked Fresh to Order  ·  ⚡ Hot 45–60 Min Delivery  ·  💳 UPI / COD',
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
  const isManager = canManageProducts(userInfo)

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
    <div className="sv-app" style={{ background: '#f8fafc', minHeight: '100vh', paddingBottom: 88 }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* SINGAMPUNARI LOCATION STRIP */}
      <div style={{ background: '#0f172a', color: '#e2e8f0', fontSize: 11, padding: '7px 74px 7px 14px' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          <MapPin size={12} color="#38bdf8" style={{ flexShrink: 0 }} />
          <strong style={{ color: '#fff' }}>Singampunari Delivery</strong>
          <span style={{ color: '#94a3b8' }}>· A. Kalappur · Kannamangalapatti · S.S. Kottai</span>
        </div>
      </div>

      {/* CLEAN 3-STORE SWITCHER BAR */}
      <div style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', padding: '8px 74px 8px 12px', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 2px 12px rgba(15,23,42,0.04)' }}>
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
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                  padding: '6px 4px', borderRadius: 10, cursor: 'pointer', minWidth: 0,
                  border: active ? `1.5px solid ${tab.color}` : '1px solid #e2e8f0',
                  background: active ? `${tab.color}12` : '#f8fafc',
                  color: active ? tab.color : '#475569',
                  transition: 'all 0.2s ease',
                }}
              >
                <TabIcon size={13} style={{ flexShrink: 0 }} />
                <div style={{ textAlign: 'left', lineHeight: 1.15, overflow: 'hidden' }}>
                  <div style={{ fontSize: 10.5, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tab.label}</div>
                  <div style={{ fontSize: 9, opacity: 0.85, fontWeight: 600 }}>{tab.sub}</div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* SLEEK, COMPACT STORE HERO */}
      <div style={{ background: theme.bg, padding: '16px 14px 18px', color: '#fff' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              background: 'rgba(15,23,42,0.35)', padding: '4px 10px', borderRadius: 999,
              fontSize: 11, fontWeight: 700,
            }}>
              <StatusIcon size={12} /> {liveStatus.statusLabel}
            </span>

            {isManager && (
              <Link
                to="/new-product/"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  background: '#ffffff', color: theme.accent, textDecoration: 'none',
                  fontSize: 11, fontWeight: 800, padding: '4px 11px', borderRadius: 999,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.18)',
                }}
              >
                <Plus size={13} /> Add Product
              </Link>
            )}
          </div>

          <h1 style={{ fontSize: 'clamp(21px, 5vw, 30px)', fontWeight: 900, margin: '0 0 3px', letterSpacing: '-0.01em' }}>
            {theme.title}
          </h1>
          <p style={{ fontSize: 12.5, opacity: 0.9, margin: '0 0 12px' }}>{theme.tagline}</p>

          {/* CLEAN SEARCH BAR */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: '#ffffff', borderRadius: 12, padding: '9px 12px',
            maxWidth: 680, boxShadow: '0 8px 20px rgba(0,0,0,0.14)',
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

          {/* SINGLE-LINE TRUST BAR */}
          <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.92, marginTop: 10 }}>
            {theme.trust}
          </div>
        </div>
      </div>

      {/* MAIN PRODUCTS SECTION (IMMEDIATELY VISIBLE) */}
      <div style={{ maxWidth: 1120, margin: '0 auto', padding: '12px 14px' }}>
        {/* CATEGORIES + COMPACT SORT ROW */}
        <div style={{ display: 'flex', gap: 7, overflowX: 'auto', paddingBottom: 8, marginBottom: 8 }}>
          <button
            type="button"
            onClick={() => setCatSlug('')}
            style={{
              flexShrink: 0, borderRadius: 999, padding: '6px 13px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
              border: catSlug === '' ? `1.5px solid ${theme.accent}` : '1px solid #cbd5e1',
              background: catSlug === '' ? theme.accent : '#ffffff',
              color: catSlug === '' ? '#ffffff' : '#334155',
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
                flexShrink: 0, borderRadius: 999, padding: '6px 13px', fontSize: 12, fontWeight: 700, cursor: 'pointer',
                border: catSlug === c.slug ? `1.5px solid ${theme.accent}` : '1px solid #cbd5e1',
                background: catSlug === c.slug ? theme.accent : '#ffffff',
                color: catSlug === c.slug ? '#ffffff' : '#334155',
              }}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* MINIMAL SINGLE-LINE FILTER BAR */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: '#ffffff', padding: '8px 12px', borderRadius: 11,
          border: '1px solid #e2e8f0', marginBottom: 12,
        }}>
          <span style={{ fontSize: 12, fontWeight: 800, color: '#1e293b' }}>
            {list.length} {list.length === 1 ? 'Product' : 'Products'}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => setOnlyInStock(!onlyInStock)}
              style={{
                fontSize: 11, fontWeight: 700, padding: '4px 9px', borderRadius: 8, cursor: 'pointer',
                border: onlyInStock ? `1px solid ${theme.accent}` : '1px solid #cbd5e1',
                background: onlyInStock ? `${theme.accent}15` : '#f8fafc',
                color: onlyInStock ? theme.accent : '#475569',
              }}
            >
              {onlyInStock ? '✓ In Stock' : 'In Stock'}
            </button>

            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              style={{
                fontSize: 11, fontWeight: 700, padding: '4px 8px', borderRadius: 8,
                border: '1px solid #cbd5e1', background: '#f8fafc', color: '#334155',
              }}
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low → High</option>
              <option value="price_desc">Price: High → Low</option>
            </select>
          </div>
        </div>

        {/* PRODUCT CARDS */}
        {loading ? (
          <div className="bg-white rounded-4 p-5 text-center border shadow-sm">
            <div className="spinner-border text-primary mb-2" role="status" />
            <h6 className="fw-bold text-secondary mb-0">Loading {theme.title}...</h6>
          </div>
        ) : list.length === 0 ? (
          <div className="bg-white rounded-4 p-5 text-center border shadow-sm">
            <h5 className="fw-bold text-dark mb-1">No products in {theme.title} yet</h5>
            <p className="text-muted small mb-3">Add products to this store to start selling in Singampunari.</p>
            {isManager && (
              <Link to="/new-product/" className="btn btn-sm btn-primary fw-bold px-4">
                + Add First Product
              </Link>
            )}
          </div>
        ) : bType === 'nightbite' ? (
          /* NIGHTBITE CLOUD KITCHEN CARDS */
          <div className="zm-list">
            {list.map(p => {
              const stock = Number(p.stock || 0)
              return (
                <Link key={p.id} to={`/product/${p.id}/`} className="zm-card">
                  <div className="zm-left">
                    <div className="zm-veg"><div className="zm-veg-dot" /></div>
                    <h3 className="zm-title">{p.name}</h3>
                    <div className="zm-price">₹{Number(p.price).toFixed(0)}</div>
                    <div className="zm-rate">★ 4.6 · Hot in 45–60 Mins</div>
                    <p className="zm-desc">{p.description || 'Freshly prepared hot to order in our Singampunari kitchen.'}</p>
                  </div>
                  <div className="zm-right">
                    <div className="zm-img-box">
                      <ProductArtwork product={p} />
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
          /* SINGAIEXPRESS DAILY NEEDS CARDS */
          <div className="bk-grid">
            {list.map(p => {
              const stock = Number(p.stock || 0)
              return (
                <Link key={p.id} to={`/product/${p.id}/`} className="bk-card">
                  <div>
                    <div className="bk-img-box">
                      <ProductArtwork product={p} />
                    </div>
                    <div className="bk-eta">⚡ 60 MINS</div>
                    <h3 className="bk-title">{p.name}</h3>
                    <div className="bk-unit">{stock > 0 ? `${stock} in stock` : 'Out of stock'}</div>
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
          /* SHOPVERSE MARKETPLACE CARDS */
          <div className="fk-grid">
            {list.map(p => {
              const stock = Number(p.stock || 0)
              return (
                <Link key={p.id} to={`/product/${p.id}/`} className="fk-card">
                  <div className="fk-img-box">
                    <ProductArtwork product={p} />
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
      </div>
    </div>
  )
}

export default ProductsListPage
