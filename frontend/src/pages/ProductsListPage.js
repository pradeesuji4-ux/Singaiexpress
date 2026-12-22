import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, Link } from 'react-router-dom'
import { addToCart } from '../actions/cartActions'
import { getWishlist, addToWishlist, removeFromWishlist } from '../actions/wishlistActions'
import { Search, Clock, Zap, Flame, Plus, Check, Sparkles, Heart } from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { AuthAlertPopup } from '../utils/authAlert'
import { ProductArtwork } from '../components/ProductArtwork'
import './ProductsListPage.css'

const VISUALS = {
  standard: { title: 'ShopVerse Marketplace', subtitle: 'Fashion, Electronics, Home Appliances & Rentals · 24/7 Open · 2 Days Delivery', heroGradient: 'linear-gradient(135deg,#1e1b4b,#3730a3,#4f46e5)', accent: '#4f46e5', eta: '🚚 2 DAYS', placeholder: 'Search electronics, fashion, appliances...', Icon: Clock },
  daily_needs: { title: 'SingaiExpress Daily Needs', subtitle: 'Fresh Milk, Farm Eggs, Bread & Groceries · 8:00 AM – 8:00 PM · 1 Hour Delivery', heroGradient: 'linear-gradient(135deg,#064e3b,#047857,#059669)', accent: '#059669', eta: '⚡ 1 HR', placeholder: 'Search milk, eggs, bread, groceries...', Icon: Zap },
  nightbite: { title: 'NightBite Cravings', subtitle: 'Burgers, Grilled Sandwiches, Shakes & Desserts · 4:00 PM – 10:00 PM · 1 Hour Delivery', heroGradient: 'linear-gradient(135deg,#881337,#be123c,#e11d48)', accent: '#e11d48', eta: '🔥 1 HR', placeholder: 'Craving burgers, sandwiches, shakes...', Icon: Flame },
}

function ProductsListPage() {
  const dispatch = useDispatch()
  const location = useLocation()
  const businessType = new URLSearchParams(location.search).get('business') || localStorage.getItem('sv_active_store') || 'standard'
  const vis = VISUALS[businessType] || VISUALS.standard
  const StatusIcon = vis.Icon

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const wishlistProducts = useSelector(state => state.wishlistReducer?.products || [])
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [justAddedId, setJustAddedId] = useState(null)
  const [alert, setAlert] = useState(null)

  const getToken = () => userInfo?.token || (() => { try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' } })()
  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`

  useEffect(() => { if (getToken()) dispatch(getWishlist()) }, [dispatch, userInfo?.token])
  useEffect(() => { localStorage.setItem('sv_active_store', businessType); setSelectedCategory(''); setSearchTerm('') }, [businessType])

  useEffect(() => {
    const tok = getToken()
    axios.get(`${apiBase}/api/categories/?business_type=${encodeURIComponent(businessType)}`, tok ? { headers: { Authorization: `Bearer ${tok}` } } : {})
      .then(res => setCategories(Array.isArray(res.data) ? res.data : (res.data?.results || [])))
      .catch(() => setCategories([]))
  }, [businessType, userInfo?.token])

  useEffect(() => {
    setLoading(true)
    const tok = getToken()
    const catQ = selectedCategory ? `&category=${encodeURIComponent(selectedCategory)}` : ''
    axios.get(`${apiBase}/api/products/?business_type=${encodeURIComponent(businessType)}${catQ}`, tok ? { headers: { Authorization: `Bearer ${tok}` } } : {})
      .then(res => setProducts(Array.isArray(res.data) ? res.data : (res.data?.results || [])))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false))
  }, [businessType, selectedCategory, userInfo?.token])

  const liveStatus = getStoreStatus(businessType, userInfo)
  const filteredProducts = products.filter(p => !searchTerm.trim() || (p.name || '').toLowerCase().includes(searchTerm.toLowerCase()))

  const handleToggleWishlist = async (e, prod) => {
    e.preventDefault(); e.stopPropagation()
    if (!getToken()) return
    const exists = wishlistProducts.some(w => String(w.id) === String(prod.id))
    if (exists) {
      await dispatch(removeFromWishlist(prod.id)); dispatch(getWishlist())
      setAlert({ type: 'info', title: 'Removed', message: `${prod.name} removed from Wishlist.`, id: Date.now() })
    } else {
      await dispatch(addToWishlist(prod.id)); dispatch(getWishlist())
      setAlert({ type: 'success', title: 'Wishlisted ❤️', message: `${prod.name} saved to Wishlist!`, id: Date.now() })
    }
  }

  const handleQuickAdd = (e, prod) => {
    e.preventDefault(); e.stopPropagation()
    if (!liveStatus.isOpen) {
      setAlert({ type: 'error', title: 'Store Closed', message: `Open during ${liveStatus.config.hoursText}.`, id: Date.now() })
      return
    }
    dispatch(addToCart({ id: prod.id, name: prod.name, image: prod.image || '', price: prod.price, stock: prod.stock, business_type: businessType }, 1))
    setJustAddedId(prod.id); setTimeout(() => setJustAddedId(null), 1200)
    setAlert({ type: 'success', title: 'Added to Cart', message: `${prod.name} added to ${liveStatus.config.shortName} cart!`, id: Date.now() })
  }

  return (
    <div className="sv-shop-shell">
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />
      <div className="sv-shop-hero" style={{ background: vis.heroGradient }}>
        <div className="sv-shop-hero-inner">
          <div className="sv-shop-status"><StatusIcon size={13} /><span>{liveStatus.statusLabel}</span></div>
          <h1>{vis.title}</h1>
          <p>{vis.subtitle}</p>
          <div className="sv-shop-search">
            <Search size={18} color="#64748b" />
            <input type="text" placeholder={vis.placeholder} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="sv-shop-main">
        <div className="sv-cat-strip">
          <button type="button" onClick={() => setSelectedCategory('')} className="sv-cat-chip" style={selectedCategory === '' ? { background: vis.accent, color: '#fff', borderColor: vis.accent } : {}}>
            <Sparkles size={13} style={{ marginRight: 4 }} /> All Items
          </button>
          {categories.map(cat => (
            <button key={cat.id} type="button" onClick={() => setSelectedCategory(cat.slug)} className="sv-cat-chip" style={selectedCategory === cat.slug ? { background: vis.accent, color: '#fff', borderColor: vis.accent } : {}}>
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? <div className="p-5 text-center"><h5>Loading {vis.title}...</h5></div> : filteredProducts.length === 0 ? (
          <div className="p-5 text-center"><h5>No items in this category yet</h5></div>
        ) : (
          <div className="sv-prod-grid">
            {filteredProducts.map(prod => {
              const isWished = wishlistProducts.some(w => String(w.id) === String(prod.id))
              const stockNum = Number(prod.stock || 0)
              const justAdded = justAddedId === prod.id
              return (
                <Link key={prod.id} to={`/product/${prod.id}/`} className="sv-pro-card">
                  <div className="sv-pro-media">
                    <ProductArtwork product={prod} />
                    <span className="sv-pro-eta-pill">{vis.eta}</span>
                    <button type="button" onClick={e => handleToggleWishlist(e, prod)} className="sv-pro-wish-btn">
                      <Heart size={16} fill={isWished ? '#f43f5e' : 'none'} color={isWished ? '#f43f5e' : '#fff'} />
                    </button>
                  </div>
                  <div className="sv-pro-body">
                    <div>
                      <div className="sv-pro-meta">
                        <span className="sv-pro-cat">{prod.category_name || vis.title}</span>
                        <span className="sv-pro-stock" style={{ color: stockNum > 5 ? '#34d399' : stockNum > 0 ? '#fbbf24' : '#fb7185' }}>
                          {stockNum > 5 ? '● In Stock' : stockNum > 0 ? `● ${stockNum} left` : '● Out'}
                        </span>
                      </div>
                      <h3 className="sv-pro-title">{prod.name}</h3>
                    </div>
                    <div className="sv-pro-footer">
                      <span className="sv-pro-price">₹{Number(prod.price).toFixed(0)}</span>
                      {stockNum > 0 ? (
                        <button type="button" onClick={e => handleQuickAdd(e, prod)} className="sv-pro-add-btn" style={{ background: justAdded ? '#10b981' : vis.accent }}>
                          {justAdded ? <><Check size={14} /> Added</> : <><Plus size={14} /> Add</>}
                        </button>
                      ) : <span className="badge bg-secondary">Out</span>}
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
