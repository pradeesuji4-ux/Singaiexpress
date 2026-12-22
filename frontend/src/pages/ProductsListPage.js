import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, useHistory, Link } from 'react-router-dom'
import axios from 'axios'
import { getProductsList } from '../actions/productActions'
import { addToCart } from '../actions/cartActions'
import { Search, Clock, Zap, Flame, ShoppingBag, ArrowLeft, Plus, Sparkles } from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { AuthAlertPopup } from '../utils/authAlert'
import './ProductsListPage.css'

const DAILY_ICONS = {
  'milk-dairy': '🥛',
  'eggs-bread': '🥚',
  'groceries-staples': '🌾',
  'fruits-vegetables': '🥬',
  'beverages-snacks': '🧃',
}

const FOOD_ICONS = {
  'burgers': '🍔',
  'sandwiches': '🥪',
  'snacks-sides': '🍟',
  'egg-specials': '🍳',
  'chaat-street-bites': '🥙',
  'cool-drinks': '🥤',
  'milkshakes': '🧋',
  'desserts': '🍰',
}

function ProductsListPage() {
  const dispatch = useDispatch()
  const location = useLocation()
  const history = useHistory()

  const queryParams = new URLSearchParams(location.search)
  const businessType = queryParams.get('business') || localStorage.getItem('sv_active_store') || 'standard'

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const { products = [], loading, error } = useSelector(state => state.productsListReducer || {})
  const [categories, setCategories] = useState([])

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
    axios.get(`/api/categories/?business_type=${businessType}`, token ? { headers: { Authorization: `Bearer ${token}` } } : {})
      .then(res => setCategories(Array.isArray(res.data) ? res.data : (res.data?.results || [])))
      .catch(() => setCategories([]))
  }, [businessType, userInfo?.token])

  useEffect(() => {
    dispatch(getProductsList({ business_type: businessType, category: selectedCategory }))
  }, [dispatch, businessType, selectedCategory])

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
      image: prod.image,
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

  // =========================================================
  // STORE 2: SINGAIEXPRESS DAILY NEEDS (BLINKIT / ZEPTO STYLE)
  // =========================================================
  if (businessType === 'daily_needs') {
    return (
      <div className="container pb-5" style={{ maxWidth: 980 }}>
        <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

        <div className="rounded-4 p-4 mb-4 text-white shadow-sm" style={{ background: 'linear-gradient(135deg, #064e3b 0%, #059669 60%, #10b981 100%)' }}>
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3" style={{ paddingRight: 44 }}>
            <button type="button" onClick={() => history.push('/stores/')} className="btn btn-sm btn-light fw-bold rounded-pill px-3">
              <ArrowLeft size={15} className="me-1" /> All Stores
            </button>
            <span className="badge rounded-pill px-3 py-2 fw-bold" style={{ background: 'rgba(255,255,255,0.2)', fontSize: 12 }}>
              <Zap size={13} className="me-1" /> {liveStatus.statusLabel}
            </span>
          </div>
          <h2 className="fw-bold mb-1">SingaiExpress Daily Needs 🛒</h2>
          <p className="mb-3 opacity-90">Milk, eggs, bread & fresh groceries delivered in 1 Hour across Singampunari.</p>

          <div className="position-relative">
            <Search size={18} className="position-absolute top-50 translate-middle-y ms-3 text-muted" />
            <input
              type="text"
              className="form-control rounded-pill ps-5 py-2 border-0 shadow-sm"
              placeholder="Search milk, eggs, bread, rice, vegetables..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* BLINKIT-STYLE EMOJI ESSENTIALS TILES */}
        <div className="mb-4">
          <h6 className="fw-bold text-dark mb-2">Shop Daily Essentials</h6>
          <div className="d-flex gap-2 overflow-auto pb-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('')}
              className={`btn rounded-4 px-3 py-2 fw-bold flex-shrink-0 ${selectedCategory === '' ? 'btn-success' : 'btn-white border bg-white'}`}
            >
              🧺 All Essentials
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`btn rounded-4 px-3 py-2 fw-bold flex-shrink-0 ${selectedCategory === cat.slug ? 'btn-success' : 'btn-white border bg-white'}`}
              >
                {DAILY_ICONS[cat.slug] || '🥬'} {cat.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? <div className="text-center py-5"><h5>Loading fresh essentials...</h5></div> : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-4 border p-5 text-center shadow-sm">
            <h5 className="fw-bold">No daily essentials listed yet</h5>
            <p className="text-muted mb-0">Fresh milk, eggs & groceries will appear here shortly.</p>
          </div>
        ) : (
          <div className="row g-3">
            {filteredProducts.map(prod => (
              <div className="col-6 col-md-3" key={prod.id}>
                <Link to={`/product/${prod.id}/`} className="text-decoration-none text-dark">
                  <div className="bg-white rounded-4 border p-3 h-100 d-flex flex-column justify-content-between shadow-sm">
                    <div>
                      <div className="rounded-3 bg-light mb-2 overflow-hidden d-flex align-items-center justify-content-center" style={{ height: 135 }}>
                        {prod.image ? <img src={prod.image} alt={prod.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 42 }}>🥛</span>}
                      </div>
                      <span className="badge bg-success-subtle text-success mb-1" style={{ fontSize: 10 }}>⚡ 1 HR DELIVERY</span>
                      <h6 className="fw-bold mb-1 text-truncate">{prod.name}</h6>
                    </div>
                    <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top">
                      <strong className="text-dark">₹{Number(prod.price).toFixed(0)}</strong>
                      {prod.stock > 0 ? (
                        <button type="button" onClick={e => handleQuickAdd(e, prod)} className="btn btn-sm btn-outline-success fw-bold rounded-pill px-3">
                          <Plus size={14} /> ADD
                        </button>
                      ) : <span className="badge bg-secondary">Out</span>}
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  // =========================================================
  // STORE 3: NIGHTBITE CRAVINGS (ZOMATO / SWIGGY FOOD STYLE)
  // =========================================================
  if (businessType === 'nightbite') {
    return (
      <div className="container pb-5" style={{ maxWidth: 980 }}>
        <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

        <div className="rounded-4 p-4 mb-4 text-white shadow-sm" style={{ background: 'linear-gradient(135deg, #881337 0%, #e11d48 60%, #f97316 100%)' }}>
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3" style={{ paddingRight: 44 }}>
            <button type="button" onClick={() => history.push('/stores/')} className="btn btn-sm btn-light fw-bold rounded-pill px-3">
              <ArrowLeft size={15} className="me-1" /> All Stores
            </button>
            <span className="badge rounded-pill px-3 py-2 fw-bold" style={{ background: 'rgba(255,255,255,0.2)', fontSize: 12 }}>
              <Flame size={13} className="me-1" /> {liveStatus.statusLabel}
            </span>
          </div>
          <h2 className="fw-bold mb-1">NightBite Cravings 🍔</h2>
          <p className="mb-3 opacity-90">Evening to Night Kitchen (4:00 PM – 10:00 PM) · Hot delivery in 1 Hour.</p>

          <div className="position-relative">
            <Search size={18} className="position-absolute top-50 translate-middle-y ms-3 text-muted" />
            <input
              type="text"
              className="form-control rounded-pill ps-5 py-2 border-0 shadow-sm"
              placeholder="Craving burgers, sandwiches, shakes, desserts..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* SWIGGY-STYLE FOOD MENU CHIPS */}
        <div className="mb-4">
          <h6 className="fw-bold text-dark mb-2">What are you craving tonight?</h6>
          <div className="d-flex gap-2 overflow-auto pb-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('')}
              className={`btn rounded-pill px-3 py-2 fw-bold flex-shrink-0 ${selectedCategory === '' ? 'btn-danger' : 'btn-white border bg-white'}`}
            >
              🍽️ Full Menu
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`btn rounded-pill px-3 py-2 fw-bold flex-shrink-0 ${selectedCategory === cat.slug ? 'btn-danger' : 'btn-white border bg-white'}`}
              >
                {FOOD_ICONS[cat.slug] || '🍔'} {cat.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? <div className="text-center py-5"><h5>Heating up the NightBite menu...</h5></div> : filteredProducts.length === 0 ? (
          <div className="bg-white rounded-4 border p-5 text-center shadow-sm">
            <h5 className="fw-bold">NightBite menu items coming soon</h5>
            <p className="text-muted mb-0">Burgers, sandwiches, shakes & evening snacks will appear here.</p>
          </div>
        ) : (
          <div className="row g-3">
            {filteredProducts.map(prod => (
              <div className="col-12 col-md-6" key={prod.id}>
                <Link to={`/product/${prod.id}/`} className="text-decoration-none text-dark">
                  <div className="bg-white rounded-4 border p-3 d-flex align-items-center justify-content-between gap-3 shadow-sm h-100">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <span className="badge bg-danger-subtle text-danger mb-1" style={{ fontSize: 10 }}>🔥 HOT IN 1 HR</span>
                      <h6 className="fw-bold mb-1 text-truncate">{prod.name}</h6>
                      <p className="small text-muted mb-2 text-truncate">{prod.description || 'Freshly prepared to order'}</p>
                      <strong className="fs-6 text-dark">₹{Number(prod.price).toFixed(0)}</strong>
                    </div>
                    <div className="text-center flex-shrink-0" style={{ width: 105 }}>
                      <div className="rounded-3 bg-light mb-2 overflow-hidden d-flex align-items-center justify-content-center" style={{ height: 85 }}>
                        {prod.image ? <img src={prod.image} alt={prod.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 36 }}>🍔</span>}
                      </div>
                      {prod.stock > 0 ? (
                        <button type="button" onClick={e => handleQuickAdd(e, prod)} className="btn btn-sm btn-danger fw-bold rounded-pill w-100">
                          + ADD
                        </button>
                      ) : <span className="badge bg-secondary w-100">Sold Out</span>}
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  // =========================================================
  // STORE 1: SHOPVERSE MARKETPLACE (FLIPKART / AMAZON STYLE)
  // =========================================================
  return (
    <div className="container pb-5" style={{ maxWidth: 1060 }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      <div className="rounded-4 p-4 mb-4 text-white shadow-sm" style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #4338ca 60%, #0284c7 100%)' }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3" style={{ paddingRight: 44 }}>
          <button type="button" onClick={() => history.push('/stores/')} className="btn btn-sm btn-light fw-bold rounded-pill px-3">
            <ArrowLeft size={15} className="me-1" /> All Stores
          </button>
          <span className="badge rounded-pill px-3 py-2 fw-bold" style={{ background: 'rgba(255,255,255,0.2)', fontSize: 12 }}>
            <Clock size={13} className="me-1" /> {liveStatus.statusLabel}
          </span>
        </div>
        <h2 className="fw-bold mb-1">ShopVerse Marketplace 🛍️</h2>
        <p className="mb-3 opacity-90">Fashion, Electronics, Home Appliances & Rentals · Open 24/7 · 2 Days Delivery.</p>

        <div className="position-relative">
          <Search size={18} className="position-absolute top-50 translate-middle-y ms-3 text-muted" />
          <input
            type="text"
            className="form-control rounded-pill ps-5 py-2 border-0 shadow-sm"
            placeholder="Search fashion, electronics, appliances, rentals..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* CLEAN CATEGORY PILLS (NO CLUTTERED PRICE/SORT FILTERS) */}
      <div className="d-flex gap-2 overflow-auto pb-3 mb-3">
        <button
          type="button"
          onClick={() => setSelectedCategory('')}
          className={`btn rounded-pill px-4 py-2 fw-bold flex-shrink-0 ${selectedCategory === '' ? 'btn-primary' : 'btn-white border bg-white'}`}
        >
          <Sparkles size={14} className="me-1" /> All Collections
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.slug)}
            className={`btn rounded-pill px-4 py-2 fw-bold flex-shrink-0 ${selectedCategory === cat.slug ? 'btn-primary' : 'btn-white border bg-white'}`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {error && <div className="alert alert-danger">{String(error)}</div>}

      {loading ? <div className="text-center py-5"><h5>Loading ShopVerse Marketplace...</h5></div> : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-4 border p-5 text-center shadow-sm">
          <ShoppingBag size={40} className="text-primary mb-2" />
          <h5 className="fw-bold">No products in this collection yet</h5>
          <p className="text-muted mb-0">New items added by Admin will appear here immediately.</p>
        </div>
      ) : (
        <div className="row g-3">
          {filteredProducts.map(prod => (
            <div className="col-6 col-md-4 col-lg-3" key={prod.id}>
              <Link to={`/product/${prod.id}/`} className="text-decoration-none text-dark">
                <div className="bg-white rounded-4 border p-3 h-100 d-flex flex-column justify-content-between shadow-sm">
                  <div>
                    <div className="rounded-3 bg-light mb-2 overflow-hidden d-flex align-items-center justify-content-center" style={{ height: 165 }}>
                      {prod.image ? <img src={prod.image} alt={prod.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: 44 }}>🛍️</span>}
                    </div>
                    <span className="badge bg-primary-subtle text-primary mb-1" style={{ fontSize: 10 }}>🚚 2 DAYS DELIVERY</span>
                    <h6 className="fw-bold mb-1 text-truncate">{prod.name}</h6>
                    <small className="text-muted d-block text-truncate">{prod.category_name || 'ShopVerse'}</small>
                  </div>
                  <div className="d-flex justify-content-between align-items-center mt-3 pt-2 border-top">
                    <strong className="fs-6 text-primary">₹{Number(prod.price).toFixed(0)}</strong>
                    {prod.stock > 0 ? (
                      <button type="button" onClick={e => handleQuickAdd(e, prod)} className="btn btn-sm btn-primary fw-bold rounded-pill px-3">
                        + Cart
                      </button>
                    ) : <span className="badge bg-secondary">Sold Out</span>}
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default ProductsListPage
