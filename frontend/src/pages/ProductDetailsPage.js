import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useHistory, useParams } from 'react-router-dom'
import { addToCart } from '../actions/cartActions'
import { getWishlist, addToWishlist, removeFromWishlist } from '../actions/wishlistActions'
import {
  ArrowLeft, ShoppingCart, Heart, Clock, ShieldCheck, Edit3, Trash2,
  Zap, Flame, Truck, RotateCcw, MapPin, CheckCircle2, Sparkles
} from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { AuthAlertPopup } from '../utils/authAlert'
import { ProductArtwork } from '../components/ProductArtwork'
import { canManageProducts, canDeleteProducts } from '../utils/permissions'

const DETAIL_THEMES = {
  standard: {
    storeName: 'ShopVerse Marketplace',
    badge: '24/7 ONLINE MEGA STORE',
    bg: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4f46e5 100%)',
    accent: '#4f46e5',
    btnText: 'Add to Cart',
    buyText: 'Buy Now (2-Day Delivery)',
    highlights: [
      { icon: Truck, title: '2-Day Singampunari Delivery', sub: 'Doorstep delivery across Singampunari & nearby villages' },
      { icon: ShieldCheck, title: '100% Genuine & Verified', sub: 'Quality checked before dispatch' },
      { icon: RotateCcw, title: 'Easy Local Replacement', sub: 'Hassle-free support on damaged items' },
    ],
  },
  daily_needs: {
    storeName: 'SingaiExpress Daily Needs',
    badge: '⚡ 60-MIN EXPRESS DELIVERY',
    bg: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #10b981 100%)',
    accent: '#059669',
    btnText: 'Add to Express Cart',
    buyText: 'Order Now (1-Hr Delivery)',
    highlights: [
      { icon: Zap, title: 'Delivered in 60 Minutes', sub: 'Superfast doorstep delivery in Singampunari & Kannamangalapatti' },
      { icon: CheckCircle2, title: 'Farm Fresh Morning Stock', sub: 'Handpicked daily essentials & fresh groceries' },
      { icon: ShieldCheck, title: 'Hygienic Sealed Packing', sub: 'Safe handling from store to your kitchen' },
    ],
  },
  nightbite: {
    storeName: 'NightBite Cravings',
    badge: '🔥 LIVE CLOUD KITCHEN',
    bg: 'linear-gradient(135deg, #881337 0%, #be123c 50%, #f97316 100%)',
    accent: '#e11d48',
    btnText: 'Add Dish to Order',
    buyText: 'Order Piping Hot Now',
    highlights: [
      { icon: Flame, title: 'Cooked Fresh to Order', sub: 'Prepared hot in our Singampunari kitchen only after you order' },
      { icon: Zap, title: 'Hot 45–60 Min Delivery', sub: 'Insulated thermal packing keeps food hot & fresh' },
      { icon: ShieldCheck, title: '100% Hygienic Preparation', sub: 'Fresh ingredients & clean cloud kitchen standards' },
    ],
  },
}

function ProductDetailsPage() {
  const { id } = useParams()
  const history = useHistory()
  const dispatch = useDispatch()

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const wishlistProducts = useSelector(state => state.wishlistReducer?.products || [])

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [qty, setQty] = useState(1)
  const [alert, setAlert] = useState(null)

  const pid = id || window.location.pathname.split('/').filter(Boolean).pop()
  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`
  const getTok = () => userInfo?.token || (() => { try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' } })()

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    const tok = getTok()
    const headers = tok ? { Authorization: `Bearer ${tok}` } : {}

    axios.get(`${apiBase}/api/product/${pid}/`, { headers })
      .then(res => {
        if (active) {
          const item = res.data?.product || res.data
          setProduct(item)
        }
      })
      .catch(async () => {
        try {
          const allRes = await axios.get(`${apiBase}/api/products/`, { headers })
          const arr = Array.isArray(allRes.data) ? allRes.data : (allRes.data?.results || [])
          const found = arr.find(p => String(p.id) === String(pid))
          if (active) {
            if (found) setProduct(found)
            else setError('Product could not be loaded.')
          }
        } catch {
          if (active) setError('Unable to load product details.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    if (tok) dispatch(getWishlist())
    return () => { active = false }
  }, [pid, userInfo?.token, dispatch])

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#f1f5f9', display: 'grid', placeItems: 'center' }}>
        <div className="text-center">
          <div className="spinner-border text-primary mb-2" role="status" />
          <h6 className="fw-bold text-secondary">Loading item details...</h6>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div style={{ minHeight: '100vh', background: '#f1f5f9', display: 'grid', placeItems: 'center', padding: 20 }}>
        <div className="bg-white p-4 rounded-4 shadow-sm text-center" style={{ maxWidth: 400 }}>
          <h5 className="fw-bold text-danger mb-2">Item Not Found</h5>
          <p className="text-muted small mb-3">{error || 'This product may have been removed.'}</p>
          <Link to="/stores/" className="btn btn-primary btn-sm px-4">Back to Stores</Link>
        </div>
      </div>
    )
  }

  const bType = product.business_type || 'standard'
  const theme = DETAIL_THEMES[bType] || DETAIL_THEMES.standard
  const liveStatus = getStoreStatus(bType, userInfo)
  const stock = Math.max(0, Number(product.stock || 0))
  const isWishlisted = wishlistProducts.some(w => String(w.id) === String(product.id))

  const handleWishlist = async () => {
    if (!getTok()) { history.push('/login'); return }
    if (isWishlisted) {
      await dispatch(removeFromWishlist(product.id))
      setAlert({ type: 'info', title: 'Removed', message: 'Removed from your wishlist.', id: Date.now() })
    } else {
      await dispatch(addToWishlist(product))
      setAlert({ type: 'success', title: 'Saved!', message: 'Added to your wishlist.', id: Date.now() })
    }
  }

  const handleAddToCart = (goCheckout = false) => {
    if (!liveStatus.isOpen) {
      setAlert({ type: 'error', title: 'Store Closed', message: `Open during ${liveStatus.config.hoursText}.`, id: Date.now() })
      return
    }
    if (stock <= 0) return
    dispatch(addToCart({
      id: product.id,
      name: product.name,
      image: product.image || '',
      price: product.price,
      stock: product.stock,
      business_type: bType,
    }, qty))

    if (goCheckout) {
      history.push('/cart/')
    } else {
      setAlert({ type: 'success', title: 'Added to Cart', message: `${qty} × ${product.name} added!`, id: Date.now() })
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${product.name}" permanently?`)) return
    try {
      await axios.delete(`${apiBase}/api/product-delete/${product.id}/`, {
        headers: { Authorization: `Bearer ${getTok()}` }
      })
      alert('Product deleted successfully.')
      history.push(`/home?business=${bType}`)
    } catch (err) {
      setAlert({ type: 'error', title: 'Delete Failed', message: err.response?.data?.detail || 'Could not delete product.', id: Date.now() })
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', paddingBottom: 90 }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* STORE COLOR TOP HEADER */}
      <div style={{ background: theme.bg, color: '#fff', padding: '14px 16px' }}>
        <div style={{ maxWidth: 1020, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Link
            to={`/home?business=${bType}`}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: 13,
              background: 'rgba(255,255,255,0.16)', padding: '6px 12px', borderRadius: 999,
            }}
          >
            <ArrowLeft size={15} /> Back to {theme.storeName}
          </Link>

          <span style={{ fontSize: 11, fontWeight: 800, background: 'rgba(15,23,42,0.45)', padding: '5px 11px', borderRadius: 999 }}>
            {theme.badge}
          </span>
        </div>
      </div>

      {/* MAIN PRODUCT CONTENT */}
      <div style={{ maxWidth: 1020, margin: '16px auto', padding: '0 14px' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 20,
          background: '#ffffff',
          borderRadius: 20,
          padding: 18,
          border: '1px solid #e2e8f0',
          boxShadow: '0 10px 28px rgba(15,23,42,0.06)',
        }}>
          {/* LEFT: PRODUCT IMAGE BOX */}
          <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', background: '#f8fafc', border: '1px solid #e2e8f0', minHeight: 290, maxHeight: 400 }}>
            <ProductArtwork product={product} />

            <button
              type="button"
              onClick={handleWishlist}
              style={{
                position: 'absolute', top: 12, right: 12,
                width: 40, height: 40, borderRadius: '50%',
                background: '#ffffff', border: '1px solid #e2e8f0',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 6px 16px rgba(0,0,0,0.12)', cursor: 'pointer',
              }}
            >
              <Heart size={18} fill={isWishlisted ? '#e11d48' : 'none'} color={isWishlisted ? '#e11d48' : '#64748b'} />
            </button>

            <span style={{
              position: 'absolute', bottom: 12, left: 12,
              background: stock > 0 ? '#0f172a' : '#dc2626',
              color: '#fff', fontSize: 11, fontWeight: 800,
              padding: '5px 11px', borderRadius: 999,
            }}>
              {stock > 0 ? `✓ In Stock (${stock} available)` : 'Out of Stock'}
            </span>
          </div>

          {/* RIGHT: DETAILS & ORDER CONTROLS */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{
                  fontSize: 11, fontWeight: 800, color: theme.accent,
                  background: `${theme.accent}15`, padding: '3px 10px', borderRadius: 999,
                }}>
                  {product.category_name || theme.storeName}
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#16a34a' }}>★ 4.6 Verified</span>
              </div>

              <h1 style={{ fontSize: 'clamp(22px, 4vw, 28px)', fontWeight: 900, color: '#0f172a', margin: '0 0 8px' }}>
                {product.name}
              </h1>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 12 }}>
                <span style={{ fontSize: 30, fontWeight: 900, color: '#0f172a' }}>
                  ₹{Number(product.price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </span>
                <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Inclusive of all taxes</span>
              </div>

              {/* SINGAMPUNARI DELIVERY STATUS BOX */}
              <div style={{
                background: '#f8fafc', borderRadius: 12, padding: '10px 12px',
                border: '1px solid #e2e8f0', marginBottom: 14,
                display: 'flex', alignItems: 'center', gap: 8,
              }}>
                <MapPin size={16} color={theme.accent} style={{ flexShrink: 0 }} />
                <div style={{ fontSize: 12 }}>
                  <strong style={{ color: '#0f172a' }}>Singampunari & Nearby Delivery:</strong>{' '}
                  <span style={{ color: liveStatus.isOpen ? '#059669' : '#dc2626', fontWeight: 700 }}>
                    {liveStatus.statusLabel}
                  </span>
                </div>
              </div>

              <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.6, marginBottom: 16 }}>
                {product.description || `Freshly stocked at ${theme.storeName} for fast doorstep delivery across Singampunari.`}
              </p>

              {/* QUANTITY SELECTOR */}
              {stock > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#334155' }}>Quantity:</span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', border: '1.5px solid #cbd5e1', borderRadius: 10, overflow: 'hidden' }}>
                    <button
                      type="button"
                      onClick={() => setQty(q => Math.max(1, q - 1))}
                      style={{ width: 34, height: 34, border: 'none', background: '#f8fafc', fontWeight: 800, fontSize: 16, cursor: 'pointer' }}
                    >
                      −
                    </button>
                    <span style={{ padding: '0 14px', fontWeight: 800, fontSize: 14 }}>{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty(q => Math.min(stock, q + 1))}
                      style={{ width: 34, height: 34, border: 'none', background: '#f8fafc', fontWeight: 800, fontSize: 16, cursor: 'pointer' }}
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              {/* ACTION BUTTONS */}
              {stock > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
                  <button
                    type="button"
                    onClick={() => handleAddToCart(false)}
                    style={{
                      padding: '13px 14px', borderRadius: 12,
                      border: `2px solid ${theme.accent}`, background: '#ffffff', color: theme.accent,
                      fontWeight: 800, fontSize: 14, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    }}
                  >
                    <ShoppingCart size={16} /> {theme.btnText}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddToCart(true)}
                    style={{
                      padding: '13px 14px', borderRadius: 12,
                      border: 'none', background: theme.bg, color: '#ffffff',
                      fontWeight: 800, fontSize: 14, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                      boxShadow: '0 8px 20px rgba(15,23,42,0.18)',
                    }}
                  >
                    <Sparkles size={16} /> {theme.buyText}
                  </button>
                </div>
              ) : (
                <button type="button" disabled style={{ width: '100%', padding: 13, borderRadius: 12, border: 'none', background: '#94a3b8', color: '#fff', fontWeight: 800, marginBottom: 16 }}>
                  Currently Out of Stock
                </button>
              )}

              {/* ADMIN EDIT / DELETE CONTROLS */}
              {(canManageProducts(userInfo) || canDeleteProducts(userInfo)) && (
                <div style={{ display: 'flex', gap: 8, paddingTop: 12, borderTop: '1px dashed #cbd5e1' }}>
                  {canManageProducts(userInfo) && (
                    <Link to={`/product-update/${product.id}/`} className="btn btn-sm btn-outline-primary fw-bold d-inline-flex align-items-center gap-1">
                      <Edit3 size={14} /> Edit Product
                    </Link>
                  )}
                  {canDeleteProducts(userInfo) && (
                    <button type="button" onClick={handleDelete} className="btn btn-sm btn-outline-danger fw-bold d-inline-flex align-items-center gap-1">
                      <Trash2 size={14} /> Delete
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* STORE-SPECIFIC PROMISES */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16, paddingTop: 14, borderTop: '1px solid #e2e8f0' }}>
              {theme.highlights.map((h) => {
                const HIcon = h.icon
                return (
                  <div key={h.title} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 9,
                      background: `${theme.accent}12`, color: theme.accent,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      <HIcon size={16} />
                    </div>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: '#1e293b' }}>{h.title}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{h.sub}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductDetailsPage
