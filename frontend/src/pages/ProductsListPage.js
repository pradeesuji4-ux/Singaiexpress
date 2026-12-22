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
  standard: { title: 'ShopVerse Marketplace', subtitle: 'Fashion, Electronics, Home Appliances & Rentals · 24/7 Open · 2 Days Delivery', heroGradient: 'linear-gradient(135deg,#1e1b4b,#3730a3,#4f46e5)', accent: '#4f46e5', eta: '2 DAYS DELIVERY', placeholder: 'Search electronics, fashion, appliances...', Icon: Clock },
  daily_needs: { title: 'SingaiExpress Daily Needs', subtitle: 'Fresh Milk, Farm Eggs, Bread & Groceries · 8:00 AM – 8:00 PM · 1 Hour Delivery', heroGradient: 'linear-gradient(135deg,#064e3b,#047857,#059669)', accent: '#059669', eta: '⚡ 1 HR EXPRESS', placeholder: 'Search milk, eggs, bread, groceries...', Icon: Zap },
  nightbite: { title: 'NightBite Cravings', subtitle: 'Burgers, Grilled Sandwiches, Shakes & Desserts · 4:00 PM – 10:00 PM · 1 Hour Delivery', heroGradient: 'linear-gradient(135deg,#881337,#be123c,#e11d48)', accent: '#e11d48', eta: '🔥 HOT IN 1 HR', placeholder: 'Craving burgers, sandwiches, shakes...', Icon: Flame },
}

function ProductsListPage() {
  const dispatch = useDispatch()
  const location = useLocation()
  const businessType = new URLSearchParams(location.search).get('business') || localStorage.getItem('sv_active_store') || 'standard'
  const vis = VISUALS[businessType] || VISUALS.standard
  const StatusIcon = vis.Icon

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const reduxWishlist = useSelector(state => state.wishlistReducer?.products || [])
  const [localWishedIds, setLocalWishedIds] = useState([])
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [justAddedId, setJustAddedId] = useState(null)
  const [alert, setAlert] = useState(null)

  const getToken = () => userInfo?.token || (() => { try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' } })()
  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`

  useEffect(() => { setLocalWishedIds(reduxWishlist.map(w => String(w.id))) }, [reduxWishlist])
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
    const tok = getToken()
    if (!tok) return
    const headers = { Authorization: `Bearer ${tok}` }
    const pidStr = String(prod.id)
    const exists = localWishedIds.includes(pidStr)
    try {
      if (exists) {
        setLocalWishedIds(prev => prev.filter(id => id !== pidStr))
        await axios.delete(`${apiBase}/api/wishlist/${prod.id}/`, { headers })
        await dispatch(getWishlist())
        setAlert({ type: 'info', title: 'Removed', message: `${prod.name} removed from Wishlist.`, id: Date.now() })
      } else {
        setLocalWishedIds(prev => [...prev, pidStr])
        await axios.post(`${apiBase}/api/wishlist/`, { product_id: prod.id, id: prod.id }, { headers })
        await dispatch(getWishlist())
        setAlert({ type: 'success', title: 'Added to Wishlist ❤️', message: `${prod.name} saved to your Wishlist!`, id: Date.now() })
      }
    } catch (err) {
      setAlert({ type: 'error', title: 'Wishlist Error', message: err.response?.data?.detail || 'Could not update wishlist.', id: Date.now() })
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

        {loading ? <div className="bg-white rounded-4 p-5 text-center border"><h5>Loading {vis.title}...</h5></div> : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-4 p-5 text-center border"><h5>No items in this category yet</h5></div>
        ) : (
          <div className={`sv-prod-grid ${businessType === 'nightbite' ? 'sv-zomato-grid' : ''}`}>
            {filteredProducts.map(prod => {
              const isWished = localWishedIds.includes(String(prod.id))
              const stockNum = Number(prod.stock || 0)
              const justAdded = justAddedId === prod.id

              if (businessType === 'nightbite') {
                return (
                  <Link key={prod.id} to={`/product/${prod.id}/`} className="sv-zm-card">
                    <div className="sv-zm-left">
                      <span className="sv-zm-badge">{vis.eta}</span>
                      <h3 className="sv-zm-title">{prod.name}</h3>
                      <div className="sv-zm-price">₹{Number(prod.price).toFixed(0)}</div>
                      <p className="sv-zm-desc">{prod.description || 'Freshly prepared hot to order in our NightBite kitchen.'}</p>
                    </div>
                    <div className="sv-zm-right">
                      <div className="sv-zm-img">
                        <ProductArtwork product={prod} />
                        <button type="button" onClick={e => handleToggleWishlist(e, prod)} className="sv-fk-wish" style={{ width: 28, height: 28, top: 6, right: 6 }}>
                          <Heart size={14} fill={isWished ? '#e11d48' : 'none'} color={isWished ? '#e11d48' : '#64748b'} />
                        </button>
                      </div>
                      {stockNum > 0 ? (
                        <button type="button" onClick={e => handleQuickAdd(e, prod)} className="sv-zm-add" style={justAdded ? { background: '#059669', borderColor: '#059669', color: '#fff' } : {}}>
                          {justAdded ? <><Check size={14} /> ADDED</> : <>ADD <Plus size={14} /></>}
                        </button>
                      ) : <span className="sv-zm-add" style={{ borderColor: '#94a3b8', color: '#64748b' }}>SOLD OUT</span>}
                    </div>
                  </Link>
                )
              }

              return (
                <Link key={prod.id} to={`/product/${prod.id}/`} className="sv-fk-card">
                  <div className="sv-fk-media">
                    <ProductArtwork product={prod} />
                    <span className="sv-fk-eta" style={businessType === 'daily_needs' ? { background: '#059669' } : {}}>{vis.eta}</span>
                    <button type="button" onClick={e => handleToggleWishlist(e, prod)} className="sv-fk-wish">
                      <Heart size={16} fill={isWished ? '#e11d48' : 'none'} color={isWished ? '#e11d48' : '#64748b'} />
                    </button>
                  </div>
                  <div className="sv-fk-body">
                    <div>
                      <div className="sv-fk-cat">{prod.category_name || vis.title}</div>
                      <h3 className="sv-fk-title">{prod.name}</h3>
                    </div>
                    <div>
                      <div className="sv-fk-price-row">
                        <span className="sv-fk-price">₹{Number(prod.price).toFixed(0)}</span>
                        <span className="sv-fk-delivery">{stockNum > 0 ? 'Free Delivery' : 'Out of Stock'}</span>
                      </div>
                      {stockNum > 0 ? (
                        <button type="button" onClick={e => handleQuickAdd(e, prod)} className="sv-fk-btn" style={{ background: justAdded ? '#059669' : vis.accent }}>
                          {justAdded ? <><Check size={15} /> Added to Cart</> : <><Plus size={15} /> {businessType === 'daily_needs' ? 'ADD' : 'Add to Cart'}</>}
                        </button>
                      ) : <button type="button" disabled className="sv-fk-btn" style={{ background: '#cbd5e1', color: '#475569' }}>Out of Stock</button>}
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
