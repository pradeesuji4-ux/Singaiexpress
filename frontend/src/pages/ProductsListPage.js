import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, Link } from 'react-router-dom'
import { addToCart } from '../actions/cartActions'
import { getWishlist, addToWishlist, removeFromWishlist } from '../actions/wishlistActions'
import { Search, Clock, Zap, Flame, Sparkles, Heart } from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { AuthAlertPopup } from '../utils/authAlert'
import { ProductArtwork } from '../components/ProductArtwork'
import './ProductsListPage.css'

const HERO = {
  standard: { title: 'ShopVerse Marketplace', sub: 'Fashion, Electronics, Home & Rentals · 24/7 Open · 2 Days Delivery', bg: 'linear-gradient(135deg,#1d4ed8,#2874f0)', pillBg: '#2874f0', ph: 'Search for products, brands and more...', Icon: Clock },
  daily_needs: { title: 'SingaiExpress Daily Needs', sub: 'Fresh Milk, Eggs, Bread & Groceries · 8:00 AM – 8:00 PM · 1 Hour Delivery', bg: 'linear-gradient(135deg,#065f46,#0c831f)', pillBg: '#0c831f', ph: 'Search milk, eggs, bread, groceries...', Icon: Zap },
  nightbite: { title: 'NightBite Cravings', sub: 'Burgers, Sandwiches, Shakes & Desserts · 4:00 PM – 10:00 PM · 1 Hour Delivery', bg: 'linear-gradient(135deg,#9f1239,#e23744)', pillBg: '#e23744', ph: 'Search burgers, sandwiches, shakes...', Icon: Flame },
}

function ProductsListPage() {
  const dispatch = useDispatch()
  const location = useLocation()
  const bType = new URLSearchParams(location.search).get('business') || localStorage.getItem('sv_active_store') || 'standard'
  const h = HERO[bType] || HERO.standard
  const StatusIcon = h.Icon

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const reduxWish = useSelector(state => state.wishlistReducer?.products || [])
  const [wishIds, setWishIds] = useState([])
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [catSlug, setCatSlug] = useState('')
  const [q, setQ] = useState('')
  const [addedId, setAddedId] = useState(null)
  const [alert, setAlert] = useState(null)

  const getTok = () => userInfo?.token || (() => { try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' } })()
  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`

  useEffect(() => { setWishIds(reduxWish.map(w => String(w.id))) }, [reduxWish])
  useEffect(() => { if (getTok()) dispatch(getWishlist()) }, [dispatch, userInfo?.token])
  useEffect(() => { localStorage.setItem('sv_active_store', bType); setCatSlug(''); setQ('') }, [bType])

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

  const liveStatus = getStoreStatus(bType, userInfo)
  const list = products.filter(p => !q.trim() || (p.name || '').toLowerCase().includes(q.toLowerCase()))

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
    <div className="sv-app">
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />
      <div className="sv-hero" style={{ background: h.bg }}>
        <div className="sv-hero-in">
          <div className="sv-pill-live"><StatusIcon size={13} /><span>{liveStatus.statusLabel}</span></div>
          <h1>{h.title}</h1>
          <p>{h.sub}</p>
          <div className="sv-search">
            <Search size={18} color="#6b7280" />
            <input type="text" placeholder={h.ph} value={q} onChange={e => setQ(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="sv-body">
        <div className="sv-cats">
          <button type="button" onClick={() => setCatSlug('')} className="sv-cat" style={catSlug === '' ? { background: h.pillBg, color: '#fff', borderColor: h.pillBg } : {}}>
            <Sparkles size={13} style={{ marginRight: 4 }} /> All Items
          </button>
          {categories.map(c => (
            <button key={c.id} type="button" onClick={() => setCatSlug(c.slug)} className="sv-cat" style={catSlug === c.slug ? { background: h.pillBg, color: '#fff', borderColor: h.pillBg } : {}}>
              {c.name}
            </button>
          ))}
        </div>

        {loading ? <div className="bg-white rounded-3 p-5 text-center border"><h5>Loading {h.title}...</h5></div> : list.length === 0 ? (
          <div className="bg-white rounded-3 p-5 text-center border"><h5>No products in this category yet</h5></div>
        ) : bType === 'nightbite' ? (
          /* ZOMATO REAL MENU CARDS */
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
                    <div className="zm-rate">★ 4.5 · Hot in 1 Hr</div>
                    <p className="zm-desc">{p.description || 'Freshly prepared hot to order in our NightBite kitchen.'}</p>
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
          /* BLINKIT REAL QUICK-COMMERCE CARDS */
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
                    <div className="bk-eta">⚡ 1 HR</div>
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
          /* FLIPKART REAL MARKETPLACE CARDS */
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
                      <div className="fk-rating">4.4 ★</div>
                    </div>
                    <div>
                      <div className="fk-price">₹{Number(p.price).toFixed(0)}</div>
                      <div className="fk-deliv">{stock > 0 ? 'Free delivery · 2 Days' : 'Currently unavailable'}</div>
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
