import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, Link } from 'react-router-dom'
import { addToCart } from '../actions/cartActions'
import { Search, Clock, Zap, Flame, Plus, Sparkles } from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { AuthAlertPopup } from '../utils/authAlert'
import './ProductsListPage.css'

const STORE_VISUALS = {
  standard: {
    title: 'ShopVerse Marketplace',
    subtitle: 'Fashion, Electronics, Home Appliances & Rentals · 24/7 Open · 2 Days Delivery',
    heroGradient: 'linear-gradient(135deg, #1e1b4b 0%, #3730a3 55%, #4f46e5 100%)',
    heroPhoto: 'https://unsplash.com',
    accent: '#4f46e5',
    badgeBg: '#eef2ff',
    badgeColor: '#4338ca',
    eta: '2 DAYS DELIVERY',
    placeholder: 'Search electronics, fashion, appliances, rentals...',
    fallbackImg: 'https://unsplash.com',
    Icon: Clock,
  },
  daily_needs: {
    title: 'SingaiExpress Daily Needs',
    subtitle: 'Fresh Milk, Farm Eggs, Bread & Groceries · 8:00 AM – 8:00 PM · 1 Hour Delivery',
    heroGradient: 'linear-gradient(135deg, #064e3b 0%, #047857 55%, #059669 100%)',
    heroPhoto: 'https://unsplash.com',
    accent: '#059669',
    badgeBg: '#ecfdf5',
    badgeColor: '#047857',
    eta: '1 HR EXPRESS',
    placeholder: 'Search milk, eggs, bread, rice, vegetables...',
    fallbackImg: 'https://unsplash.com',
    Icon: Zap,
  },
  nightbite: {
    title: 'NightBite Cravings',
    subtitle: 'Burgers, Grilled Sandwiches, Shakes & Desserts · 4:00 PM – 10:00 PM · 1 Hour Delivery',
    heroGradient: 'linear-gradient(135deg, #881337 0%, #be123c 55%, #e11d48 100%)',
    heroPhoto: 'https://unsplash.com',
    accent: '#e11d48',
    badgeBg: '#fff1f2',
    badgeColor: '#be123c',
    eta: 'HOT IN 1 HR',
    placeholder: 'Craving burgers, sandwiches, shakes, desserts...',
    fallbackImg: 'https://unsplash.com',
    Icon: Flame,
  },
}

function getSmartProductImage(prod, fallback) {
  if (prod.image) return prod.image
  const n = (prod.name || '').toLowerCase()
  if (n.includes('earbud') || n.includes('headphone') || n.includes('audio')) return 'https://unsplash.com'
  if (n.includes('shirt') || n.includes('cotton') || n.includes('wear')) return 'https://unsplash.com'
  if (n.includes('milk')) return 'https://unsplash.com'
  if (n.includes('egg')) return 'https://unsplash.com'
  if (n.includes('bread')) return 'https://unsplash.com'
  if (n.includes('burger')) return 'https://unsplash.com'
  if (n.includes('sandwich')) return 'https://unsplash.com'
  if (n.includes('shake') || n.includes('chocolate')) return 'https://unsplash.com'
  return fallback
}

function ProductsListPage() {
  const dispatch = useDispatch()
  const location = useLocation()

  const queryParams = new URLSearchParams(location.search)
  const businessType = queryParams.get('business') || localStorage.getItem('sv_active_store') || 'standard'
  const vis = STORE_VISUALS[businessType] || STORE_VISUALS.standard
  const StatusIcon = vis.Icon

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [alert, setAlert] = useState(null)

  useEffect(() => {
    localStorage.setItem('sv_active_store', businessType)
    setSelectedCategory('')
    setSearchTerm('')
  }, [businessType])

  useEffect(() => {
    const token = userInfo?.token
    const cfg = token ? { headers: { Authorization: `Bearer ${token}` } } : {}
    axios.get(`/api/categories/?business_type=${encodeURIComponent(businessType)}`, cfg)
      .then(res => setCategories(Array.isArray(res.data) ? res.data : (res.data?.results || [])))
      .catch(() => setCategories([]))
  }, [businessType, userInfo?.token])

  useEffect(() => {
    setLoading(true)
    const token = userInfo?.token
    const cfg = token ? { headers: { Authorization: `Bearer ${token}` } } : {}
    const catQ = selectedCategory ? `&category=${encodeURIComponent(selectedCategory)}` : ''
    axios.get(`/api/products/?business_type=${encodeURIComponent(businessType)}${catQ}`, cfg)
      .then(res => setProducts(Array.isArray(res.data) ? res.data : (res.data?.results || [])))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false))
  }, [businessType, selectedCategory, userInfo?.token])

  const liveStatus = getStoreStatus(businessType, userInfo)

  const filteredProducts = products.filter(p =>
    !searchTerm.trim() ||
    (p.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.description || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleQuickAdd = (e, prod) => {
    e.preventDefault()
    e.stopPropagation()
    if (!liveStatus.isOpen) {
      setAlert({
        type: 'error',
        title: 'Store Currently Closed',
        message: `${liveStatus.config.name} accepts orders during ${liveStatus.config.hoursText}.`,
        id: Date.now()
      })
      return
    }
    dispatch(addToCart({
      id: prod.id,
      name: prod.name,
      image: getSmartProductImage(prod, vis.fallbackImg),
      price: prod.price,
      stock: prod.stock,
      business_type: businessType
    }, 1))
    setAlert({
      type: 'success',
      title: 'Added to Cart',
      message: `${prod.name} added to your ${liveStatus.config.shortName} cart!`,
      id: Date.now()
    })
  }

  return (
    <div className="sv-shop-shell">
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      <div className="sv-shop-hero" style={{ background: vis.heroGradient }}>
        <img src={vis.heroPhoto} alt={vis.title} className="sv-shop-hero-bg" />
        <div className="sv-shop-hero-inner">
          <div className="sv-shop-status">
            <StatusIcon size={13} />
            <span>{liveStatus.statusLabel}</span>
          </div>

          <h1>{vis.title}</h1>
          <p>{vis.subtitle}</p>

          <div className="sv-shop-search">
            <Search size={18} color="#64748b" />
            <input
              type="text"
              placeholder={vis.placeholder}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="sv-shop-main">
        <div className="sv-cat-strip">
          <button
            type="button"
            onClick={() => setSelectedCategory('')}
            className="sv-cat-chip"
            style={selectedCategory === '' ? { background: vis.accent, color: '#fff', borderColor: vis.accent } : {}}
          >
            <Sparkles size={13} style={{ marginRight: 4 }} /> All Items
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className="sv-cat-chip"
              style={selectedCategory === cat.slug ? { background: vis.accent, color: '#fff', borderColor: vis.accent } : {}}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="bg-white rounded-4 p-5 text-center border"><h5>Loading {vis.title}...</h5></div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-4 p-5 text-center border">
            <h5 className="fw-bold mb-1">No items in this category yet</h5>
            <p className="text-muted small mb-0">New items added in SuperAdmin will appear here immediately.</p>
          </div>
        ) : (
          <div className="sv-prod-grid">
            {filteredProducts.map(prod => (
              <Link key={prod.id} to={`/product/${prod.id}/`} className="sv-prod-card">
                <div>
                  <div className="sv-prod-img-wrap">
                    <img src={getSmartProductImage(prod, vis.fallbackImg)} alt={prod.name} />
                  </div>
                  <span className="sv-prod-eta" style={{ background: vis.badgeBg, color: vis.badgeColor }}>
                    {vis.eta}
                  </span>
                  <h3 className="sv-prod-title">{prod.name}</h3>
                  <p className="sv-prod-cat">{prod.category_name || vis.title}</p>
                </div>

                <div className="sv-prod-bottom">
                  <span className="sv-prod-price">₹{Number(prod.price).toFixed(0)}</span>
                  {prod.stock > 0 ? (
                    <button type="button" onClick={e => handleQuickAdd(e, prod)} className="sv-prod-add" style={{ background: vis.accent }}>
                      <Plus size={14} /> Add
                    </button>
                  ) : (
                    <span className="badge bg-secondary">Sold Out</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default ProductsListPage
