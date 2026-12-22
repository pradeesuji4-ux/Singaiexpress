import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { useLocation, Link } from 'react-router-dom'
import { addToCart } from '../actions/cartActions'
import { Search, Clock, Zap, Flame, ShoppingBag, Plus, Sparkles } from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { AuthAlertPopup } from '../utils/authAlert'

const STORE_THEMES = {
  standard: {
    title: 'ShopVerse Marketplace',
    subtitle: 'Fashion, Electronics, Home Appliances & Rentals · 24/7 Open · 2 Days Delivery',
    heroBg: 'from-slate-900 via-indigo-950 to-slate-900',
    pillActive: 'bg-indigo-600 text-white border-indigo-600 shadow-sm',
    btnClass: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    badgeClass: 'bg-indigo-50 text-indigo-700',
    etaTag: '2 DAYS DELIVERY',
    placeholder: 'Search electronics, fashion, appliances, rentals...',
    Icon: Clock,
  },
  daily_needs: {
    title: 'SingaiExpress Daily Needs',
    subtitle: 'Fresh Milk, Farm Eggs, Bread & Groceries · 8:00 AM – 8:00 PM · 1 Hour Delivery',
    heroBg: 'from-emerald-950 via-teal-900 to-emerald-950',
    pillActive: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
    btnClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    badgeClass: 'bg-emerald-50 text-emerald-700',
    etaTag: '1 HR EXPRESS',
    placeholder: 'Search milk, eggs, bread, rice, vegetables...',
    Icon: Zap,
  },
  nightbite: {
    title: 'NightBite Cravings',
    subtitle: 'Burgers, Grilled Sandwiches, Shakes & Desserts · 4:00 PM – 10:00 PM · 1 Hour Delivery',
    heroBg: 'from-rose-950 via-orange-950 to-stone-900',
    pillActive: 'bg-rose-600 text-white border-rose-600 shadow-sm',
    btnClass: 'bg-rose-600 hover:bg-rose-700 text-white',
    badgeClass: 'bg-rose-50 text-rose-700',
    etaTag: 'HOT IN 1 HR',
    placeholder: 'Craving burgers, sandwiches, shakes, desserts...',
    Icon: Flame,
  },
}

function ProductsListPage() {
  const dispatch = useDispatch()
  const location = useLocation()

  const queryParams = new URLSearchParams(location.search)
  const businessType = queryParams.get('business') || localStorage.getItem('sv_active_store') || 'standard'
  const theme = STORE_THEMES[businessType] || STORE_THEMES.standard
  const StatusIcon = theme.Icon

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

  return (
    <div className="w-full min-h-screen bg-[#f4f5f7] pb-12">
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* FULL-BLEED STORE HERO HEADER */}
      <div className={`w-full bg-gradient-to-br ${theme.heroBg} text-white px-3 sm:px-6 pt-4 pb-6 shadow-md`}>
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 pr-14 mb-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-bold">
              <StatusIcon size={13} />
              <span>{liveStatus.statusLabel}</span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-1">
            {theme.title}
          </h1>
          <p className="text-xs sm:text-sm text-white/80 mb-4 max-w-2xl">
            {theme.subtitle}
          </p>

          {/* CRISP SEARCH INPUT */}
          <div className="w-full max-w-2xl flex items-center bg-white rounded-2xl px-3.5 h-11 shadow-sm">
            <Search size={18} className="text-slate-400 shrink-0 mr-2.5" />
            <input
              type="text"
              className="w-full bg-transparent border-0 outline-none text-sm text-slate-900 placeholder-slate-400"
              placeholder={theme.placeholder}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* FULL-BLEED BENTO CATEGORY STRIP & PRODUCT GRID */}
      <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 pt-4">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-3">
          <button
            type="button"
            onClick={() => setSelectedCategory('')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border shrink-0 transition-all ${selectedCategory === '' ? theme.pillActive : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
          >
            <Sparkles size={13} className="inline mr-1" /> All Items
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border shrink-0 transition-all ${selectedCategory === cat.slug ? theme.pillActive : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="w-full rounded-3xl bg-white border border-slate-200 p-12 text-center shadow-xs">
            <p className="text-base font-bold text-slate-700 mb-0">Loading {theme.title}...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="w-full rounded-3xl bg-white border border-slate-200 p-10 text-center shadow-xs">
            <ShoppingBag size={36} className="mx-auto text-slate-400 mb-2" />
            <h3 className="text-lg font-extrabold text-slate-900 mb-1">No items in this category yet</h3>
            <p className="text-sm text-slate-500 mb-0">New items added in SuperAdmin will appear here immediately.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {filteredProducts.map(prod => (
              <Link
                key={prod.id}
                to={`/product/${prod.id}/`}
                className="group rounded-2xl bg-white border border-slate-200/90 p-3 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between no-underline text-slate-900"
              >
                <div>
                  <div className="w-full h-36 sm:h-44 rounded-xl bg-slate-100 mb-2.5 overflow-hidden flex items-center justify-center">
                    {prod.image ? (
                      <img src={prod.image} alt={prod.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <ShoppingBag size={32} className="text-slate-300" />
                    )}
                  </div>

                  <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide mb-1 ${theme.badgeClass}`}>
                    {theme.etaTag}
                  </span>

                  <h3 className="text-sm font-bold text-slate-900 truncate mb-0.5">
                    {prod.name}
                  </h3>
                  <p className="text-xs text-slate-500 truncate mb-2">
                    {prod.category_name || theme.title}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-1 pt-2 border-t border-slate-100">
                  <span className="text-base font-extrabold text-slate-900">
                    ₹{Number(prod.price).toFixed(0)}
                  </span>

                  {prod.stock > 0 ? (
                    <button
                      type="button"
                      onClick={e => handleQuickAdd(e, prod)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shadow-xs active:scale-95 transition-transform ${theme.btnClass}`}
                    >
                      <Plus size={13} /> Add
                    </button>
                  ) : (
                    <span className="px-2 py-1 rounded-lg bg-slate-200 text-slate-600 text-[11px] font-bold">
                      Sold Out
                    </span>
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
