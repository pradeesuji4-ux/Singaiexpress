import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, Link } from 'react-router-dom'
import { addToCart } from '../actions/cartActions'
import { Search, Clock, Zap, Flame, ShoppingBag, Plus, Sparkles } from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { AuthAlertPopup } from '../utils/authAlert'
import './ProductsListPage.css'

function ProductsListPage() {
  const dispatch = useDispatch()
  const location = useLocation()

  const queryParams = new URLSearchParams(location.search)
  const businessType = queryParams.get('business') || localStorage.getItem('sv_active_store') || 'standard'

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
  // STORE 2: SINGAIEXPRESS DAILY NEEDS (1 HOUR EXPRESS UI)
  // =========================================================
  if (businessType === 'daily_needs') {
    return (
      <div className="container pb-5" style={{ maxWidth: 1060 }}>
        <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

        <div className="rounded-4 p-3 p-md-4 mb-4 text-white shadow-sm" style={{ background: 'linear-gradient(135deg, #064e3b 0%, #047857 65%, #0d9488 100%)' }}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3" style={{ paddingRight: 52 }}>
            <span className="badge rounded-pill px-3 py-2 fw-bold" style={{ background: 'rgba(255,255,255,0.16)', fontSize: 11.5 }}>
              <Zap size={13} className="me-1" /> {liveStatus.statusLabel}
            </span>
          </div>
          <h2 className="fw-bold mb-1" style={{ fontSize: 'clamp(1.45rem, 4vw, 2.1rem)' }}>SingaiExpress Daily Needs</h2>
          <p className="mb-3 small opacity-90">Fresh milk, eggs, bread & groceries delivered across Singampunari in 1 Hour.</p>

          <div className="d-flex align-items-center bg-white rounded-pill px-3" style={{ height: 44 }}>
            <Search size={17} className="text-muted flex-shrink-0 me-2" />
            <input
              type="text"
              className="form-control border-0 shadow-none bg-transparent p-0"
              style={{ fontSize: 14 }}
              placeholder="Search milk, eggs, bread, groceries..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="d-flex gap-2 overflow-auto pb-2 mb-3">
          <button type="button" onClick={() => setSelectedCategory('')} className={`btn rounded-pill px-4 py-2 fw-bold flex-shrink-0 ${selectedCategory === '' ? 'btn-success' : 'bg-white border text-dark'}`}>
            All Essentials
          </button>
          {categories.map(cat => (
            <button key={cat.id} type="button" onClick={() => setSelectedCategory(cat.slug)} className={`btn rounded-pill px-4 py-2 fw-bold flex-shrink-0 ${selectedCategory === cat.slug ? 'btn-success' : 'bg-white border text-dark'}`}>
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? <div className="text-center py-5"><h5>Loading fresh essentials...</h5></div> : filteredProducts.length === 0 ? (
          <div className="sv-lux-card rounded-4 p-5 text-center">
            <h5 className="fw-bold">No daily essentials listed yet</h5>
            <p className="text-muted mb-0">Fresh milk, eggs & groceries will appear here shortly.</p>
          </div>
        ) : (
          <div className="row g-3">
            {filteredProducts.map(prod => (
              <div className="col-6 col-md-4 col-lg-3" key={prod.id}>
                <Link to={`/product/${prod.id}/`} className="text-decoration-none text-dark">
                  <div className="sv-lux-card rounded-4 p-3 h-100 d-flex flex-column justify-content-between">
                    <div>
                      <div className="rounded-3 bg-light mb-2 overflow-hidden d-flex align-items-center justify-content-center" style={{ height: 145 }}>
                        {prod.image ? <img src={prod.image} alt={prod.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <ShoppingBag size={36} className="text-success opacity-50" />}
                      </div>
                      <span className="badge bg-success-subtle text-success mb-1" style={{ fontSize: 10 }}>1 HR DELIVERY</span>
                      <h6 className="fw-bold mb-1 text-truncate">{prod.name}</h6>
                    </div>
                    <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top">
                      <strong className="text-dark">₹{Number(prod.price).toFixed(0)}</strong>
                      {prod.stock > 0 ? (
                        <button type="button" onClick={e => handleQuickAdd(e, prod)} className="btn btn-sm btn-success fw-bold rounded-pill px-3">
                          <Plus size={14} /> Add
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
  // STORE 3: NIGHTBITE CRAVINGS (EVENING KITCHEN UI)
  // =========================================================
  if (businessType === 'nightbite') {
    return (
      <div className="container pb-5" style={{ maxWidth: 1060 }}>
        <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

        <div className="rounded-4 p-3 p-md-4 mb-4 text-white shadow-sm" style={{ background: 'linear-gradient(135deg, #7c2d12 0%, #9a3412 60%, #c2410c 100%)' }}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3" style={{ paddingRight: 52 }}>
            <span className="badge rounded-pill px-3 py-2 fw-bold" style={{ background: 'rgba(255,255,255,0.16)', fontSize: 11.5 }}>
              <Flame size={13} className="me-1" /> {liveStatus.statusLabel}
            </span>
          </div>
          <h2 className="fw-bold mb-1" style={{ fontSize: 'clamp(1.45rem, 4vw, 2.1rem)' }}>NightBite Cravings</h2>
          <p className="mb-3 small opacity-90">Evening to Night Kitchen (4:00 PM – 10:00 PM) · Hot delivery in 1 Hour.</p>

          <div className="d-flex align-items-center bg-white rounded-pill px-3" style={{ height: 44 }}>
            <Search size={17} className="text-muted flex-shrink-0 me-2" />
            <input
              type="text"
              className="form-control border-0 shadow-none bg-transparent p-0"
              style={{ fontSize: 14 }}
              placeholder="Search burgers, sandwiches, shakes, desserts..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="d-flex gap-2 overflow-auto pb-2 mb-3">
          <button type="button" onClick={() => setSelectedCategory('')} className={`btn rounded-pill px-4 py-2 fw-bold flex-shrink-0 ${selectedCategory === '' ? 'btn-danger' : 'bg-white border text-dark'}`}>
            Full Menu
          </button>
          {categories.map(cat => (
            <button key={cat.id} type="button" onClick={() => setSelectedCategory(cat.slug)} className={`btn rounded-pill px-4 py-2 fw-bold flex-shrink-0 ${selectedCategory === cat.slug ? 'btn-danger' : 'bg-white border text-dark'}`}>
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? <div className="text-center py-5"><h5>Loading NightBite menu...</h5></div> : filteredProducts.length === 0 ? (
          <div className="sv-lux-card rounded-4 p-5 text-center">
            <h5 className="fw-bold">NightBite menu items coming soon</h5>
            <p className="text-muted mb-0">Burgers, sandwiches, shakes & evening snacks will appear here.</p>
          </div>
        ) : (
          <div className="row g-3">
            {filteredProducts.map(prod => (
              <div className="col-12 col-md-6" key={prod.id}>
                <Link to={`/product/${prod.id}/`} className="text-decoration-none text-dark">
                  <div className="sv-lux-card rounded-4 p-3 d-flex align-items-center justify-content-between gap-3 h-100">
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <span className="badge bg-danger-subtle text-danger mb-1" style={{ fontSize: 10 }}>HOT IN 1 HR</span>
                      <h6 className="fw-bold mb-1 text-truncate">{prod.name}</h6>
                      <p className="small text-muted mb-2 text-truncate">{prod.description || 'Freshly prepared to order'}</p>
                      <strong className="fs-6 text-dark">₹{Number(prod.price).toFixed(0)}</strong>
                    </div>
                    <div className="text-center flex-shrink-0" style={{ width: 104 }}>
                      <div className="rounded-3 bg-light mb-2 overflow-hidden d-flex align-items-center justify-content-center" style={{ height: 84 }}>
                        {prod.image ? <img src={prod.image} alt={prod.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <ShoppingBag size={30} className="text-danger opacity-50" />}
                      </div>
                      {prod.stock > 0 ? (
                        <button type="button" onClick={e => handleQuickAdd(e, prod)} className="btn btn-sm btn-danger fw-bold rounded-pill w-100">
                          + Add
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
  // STORE 1: SHOPVERSE MARKETPLACE (EDITORIAL FLAGSHIP UI)
  // =========================================================
  return (
    <div className="container pb-5" style={{ maxWidth: 1060 }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      <div className="rounded-4 p-3 p-md-4 mb-4 text-white shadow-sm" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 65%, #334155 100%)' }}>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3" style={{ paddingRight: 52 }}>
          <span className="badge rounded-pill px-3 py-2 fw-bold" style={{ background: 'rgba(255,255,255,0.16)', fontSize: 11.5 }}>
            <Clock size={13} className="me-1" /> {liveStatus.statusLabel}
          </span>
        </div>
        <h2 className="fw-bold mb-1" style={{ fontSize: 'clamp(1.45rem, 4vw, 2.1rem)' }}>ShopVerse Marketplace</h2>
        <p className="mb-3 small opacity-90">Fashion, Electronics, Home Appliances & Rentals · Open 24/7 · 2 Days Delivery.</p>

        <div className="d-flex align-items-center bg-white rounded-pill px-3" style={{ height: 44 }}>
          <Search size={17} className="text-muted flex-shrink-0 me-2" />
          <input
            type="text"
            className="form-control border-0 shadow-none bg-transparent p-0"
            style={{ fontSize: 14 }}
            placeholder="Search fashion, electronics, appliances, rentals..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="d-flex gap-2 overflow-auto pb-2 mb-3">
        <button type="button" onClick={() => setSelectedCategory('')} className={`btn rounded-pill px-4 py-2 fw-bold flex-shrink-0 ${selectedCategory === '' ? 'btn-dark' : 'bg-white border text-dark'}`}>
          <Sparkles size={14} className="me-1" /> All Collections
        </button>
        {categories.map(cat => (
          <button key={cat.id} type="button" onClick={() => setSelectedCategory(cat.slug)} className={`btn rounded-pill px-4 py-2 fw-bold flex-shrink-0 ${selectedCategory === cat.slug ? 'btn-dark' : 'bg-white border text-dark'}`}>
            {cat.name}
          </button>
        ))}
      </div>

      {loading ? <div className="text-center py-5"><h5>Loading ShopVerse Marketplace...</h5></div> : filteredProducts.length === 0 ? (
        <div className="sv-lux-card rounded-4 p-5 text-center">
          <ShoppingBag size={38} className="text-dark mb-2 opacity-75" />
          <h5 className="fw-bold">No products in this collection yet</h5>
          <p className="text-muted mb-0">New items added by Admin will appear here immediately.</p>
        </div>
      ) : (
        <div className="row g-3">
          {filteredProducts.map(prod => (
            <div className="col-6 col-md-4 col-lg-3" key={prod.id}>
              <Link to={`/product/${prod.id}/`} className="text-decoration-none text-dark">
                <div className="sv-lux-card rounded-4 p-3 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="rounded-3 bg-light mb-2 overflow-hidden d-flex align-items-center justify-content-center" style={{ height: 165 }}>
                      {prod.image ? <img src={prod.image} alt={prod.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <ShoppingBag size={38} className="text-dark opacity-40" />}
                    </div>
                    <span className="badge bg-dark-subtle text-dark mb-1" style={{ fontSize: 10 }}>2 DAYS DELIVERY</span>
                    <h6 className="fw-bold mb-1 text-truncate">{prod.name}</h6>
                    <small className="text-muted d-block text-truncate">{prod.category_name || 'ShopVerse'}</small>
                  </div>
                  <div className="d-flex justify-content-between align-items-center mt-3 pt-2 border-top">
                    <strong className="fs-6 text-dark">₹{Number(prod.price).toFixed(0)}</strong>
                    {prod.stock > 0 ? (
                      <button type="button" onClick={e => handleQuickAdd(e, prod)} className="btn btn-sm btn-dark fw-bold rounded-pill px-3">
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
