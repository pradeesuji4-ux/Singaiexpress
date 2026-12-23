import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useHistory, useParams } from 'react-router-dom'
import { addToCart } from '../actions/cartActions'
import { getWishlist, addToWishlist, removeFromWishlist } from '../actions/wishlistActions'
import {
  ArrowLeft, ShoppingCart, Heart, ShieldCheck,
  Zap, Flame, Truck, RotateCcw, MapPin, CheckCircle2, Sparkles, Star
} from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import { AuthAlertPopup } from '../utils/authAlert'
import { ProductArtwork } from '../components/ProductArtwork'
import './ProductsListPage.css'

const DETAIL_THEMES = {
  standard: {
    storeName: 'ShopVerse',
    badge: '✓ PLUS ASSURED',
    bg: 'linear-gradient(135deg, #172337 0%, #1d4ed8 55%, #2874f0 100%)',
    accent: '#2874f0',
    softBg: '#eff6ff',
    btnText: 'Add to Cart',
    buyText: 'Buy Now',
    etaText: 'Free 2-Day Delivery',
    highlights: [
      { icon: Truck, title: '2-Day Singampunari Delivery', sub: 'Doorstep delivery across Singampunari & nearby villages' },
      { icon: ShieldCheck, title: '100% Genuine & Verified', sub: 'Quality checked before dispatch' },
      { icon: RotateCcw, title: 'Easy Local Replacement', sub: 'Hassle-free support on damaged items' },
    ],
  },
  daily_needs: {
    storeName: 'Daily Needs',
    badge: '⚡ 60-MIN EXPRESS',
    bg: 'linear-gradient(135deg, #052e16 0%, #065f46 52%, #0c831f 100%)',
    accent: '#0c831f',
    softBg: '#ecfdf5',
    btnText: 'Add to Basket',
    buyText: 'Order in 60m',
    etaText: 'Express 60-Min Delivery',
    highlights: [
      { icon: Zap, title: 'Delivered in 60 Minutes', sub: 'Superfast doorstep delivery in Singampunari & nearby areas' },
      { icon: CheckCircle2, title: 'Farm Fresh Morning Stock', sub: 'Handpicked daily essentials & fresh groceries' },
      { icon: ShieldCheck, title: 'Hygienic Sealed Packing', sub: 'Safe handling from store to your kitchen' },
    ],
  },
  nightbite: {
    storeName: 'NightBite',
    badge: '🔥 HOT KITCHEN',
    bg: 'linear-gradient(135deg, #1c050a 0%, #9f1239 50%, #e23744 100%)',
    accent: '#e23744',
    softBg: '#fff1f2',
    btnText: 'Add Dish',
    buyText: 'Order Hot Now',
    etaText: 'Hot 45-Min Delivery',
    highlights: [
      { icon: Flame, title: 'Cooked Fresh to Order', sub: 'Prepared hot in our kitchen only after you place order' },
      { icon: Zap, title: 'Hot 45–60 Min Delivery', sub: 'Insulated thermal packing keeps food piping hot' },
      { icon: ShieldCheck, title: '100% Hygienic Kitchen', sub: 'Fresh ingredients & clean preparation standards' },
    ],
  },
}

const findCachedProduct = (pid) => {
  try {
    for (const bt of ['standard', 'daily_needs', 'nightbite']) {
      const raw = sessionStorage.getItem(`sv_p_${bt}_all`)
      if (raw) {
        const arr = JSON.parse(raw)
        const hit = arr.find(x => String(x.id) === String(pid))
        if (hit) return hit
      }
    }
  } catch {}
  return null
}

function ProductDetailsPage() {
  const { id } = useParams()
  const history = useHistory()
  const dispatch = useDispatch()
  const pid = id || window.location.pathname.split('/').filter(Boolean).pop()

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const wishlistProducts = useSelector(state => state.wishlistReducer?.products || [])

  const [product, setProduct] = useState(() => findCachedProduct(pid))
  const [loading, setLoading] = useState(() => !findCachedProduct(pid))
  const [error, setError] = useState('')
  const [qty, setQty] = useState(1)
  const [alert, setAlert] = useState(null)

  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`
  const getTok = () => userInfo?.token || (() => { try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' } })()

  useEffect(() => {
    let active = true
    const cached = findCachedProduct(pid)
    if (cached) {
      setProduct(cached)
      setLoading(false)
    } else {
      setLoading(true)
    }
    setError('')
    const tok = getTok()
    const headers = tok ? { Authorization: `Bearer ${tok}` } : {}

    axios.get(`${apiBase}/api/product/${pid}/`, { headers })
      .then(res => {
        if (active) {
          const item = res.data?.product || res.data
          if (item) setProduct(item)
        }
      })
      .catch(async () => {
        try {
          const allRes = await axios.get(`${apiBase}/api/products/`, { headers })
          const arr = Array.isArray(allRes.data) ? allRes.data : (allRes.data?.results || [])
          const found = arr.find(p => String(p.id) === String(pid))
          if (active) {
            if (found) setProduct(found)
            else if (!cached) setError('Product could not be loaded.')
          }
        } catch {
          if (active && !cached) setError('Unable to load product details.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    if (tok) dispatch(getWishlist())
    return () => { active = false }
  }, [pid, userInfo?.token, dispatch])

  if (loading && !product) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', padding: 16 }}>
        <div className="sv-skel-box" style={{ height: 48, borderRadius: 12, marginBottom: 16 }} />
        <div className="sv-skel-box" style={{ height: 280, borderRadius: 18, marginBottom: 16 }} />
        <div className="sv-skel-box" style={{ height: 28, width: '70%', borderRadius: 8, marginBottom: 10 }} />
        <div className="sv-skel-box" style={{ height: 22, width: '40%', borderRadius: 8 }} />
      </div>
    )
  }

  if (error || !product) {
    return (
      <div style={{ minHeight: '100vh', background: '#f1f5f9', display: 'grid', placeItems: 'center', padding: 20 }}>
        <div className="bg-white p-4 rounded-4 shadow-sm text-center" style={{ maxWidth: 400 }}>
          <h5 className="fw-bold text-danger mb-2">Item Not Found</h5>
          <p className="text-muted small mb-3">{error || 'This product may have been removed.'}</p>
          <Link to="/home" className="btn btn-primary btn-sm px-4">Back to Store</Link>
        </div>
      </div>
    )
  }

  const bType = product.business_type || 'standard'
  const theme = DETAIL_THEMES[bType] || DETAIL_THEMES.standard
  const liveStatus = getStoreStatus(bType, userInfo)
  const cleanStatus = (liveStatus.statusLabel || '').replace(/^Force\s+/i, '')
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
      image: product.image_data || product.image || '',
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

  return (
    <div className="sv-page-enter" style={{ minHeight: '100vh', background: '#f1f5f9', paddingBottom: 110, fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* STICKY TOP HEADER (Safe right padding for floating menu button) */}
      <div style={{ background: theme.bg, color: '#fff', padding: '12px 76px 12px 14px', position: 'sticky', top: 0, zIndex: 25, boxShadow: '0 4px 16px rgba(15,23,42,0.16)' }}>
        <div style={{ maxWidth: 1020, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Link
            to={`/home?business=${bType}`}
            className="sv-btn-tap"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              color: '#fff', textDecoration: 'none', fontWeight: 800, fontSize: 12.5,
              background: 'rgba(255,255,255,0.16)', padding: '6px 12px', borderRadius: 999,
              whiteSpace: 'nowrap', flexShrink: 0,
            }}
          >
            <ArrowLeft size={14} /> {theme.storeName}
          </Link>

          <span style={{ fontSize: 10.5, fontWeight: 900, background: 'rgba(15,23,42,0.42)', padding: '5px 10px', borderRadius: 999, whiteSpace: 'nowrap', flexShrink: 0 }}>
            {theme.badge}
          </span>
        </div>
      </div>

      {/* MAIN PRODUCT CARD */}
      <div style={{ maxWidth: 1020, margin: '14px auto', padding: '0 12px' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 18,
          background: '#ffffff',
          borderRadius: 20,
          padding: 16,
          border: '1px solid #e2e8f0',
          boxShadow: '0 10px 28px rgba(15,23,42,0.06)',
        }}>
          {/* IMAGE CONTAINER */}
          <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', background: '#f8fafc', border: '1px solid #e2e8f0', minHeight: 260, maxHeight: 380 }}>
            <ProductArtwork product={product} />

            <button
              type="button"
              onClick={handleWishlist}
              className="sv-btn-tap"
              style={{
                position: 'absolute', top: 12, right: 12,
                width: 38, height: 38, borderRadius: '50%',
                border: '1px solid #e2e8f0', background: 'rgba(255,255,255,0.92)',
                display: 'grid', placeItems: 'center', cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
              }}
              aria-label="Wishlist"
            >
              <Heart size={18} color={isWishlisted ? '#e11d48' : '#64748b'} fill={isWishlisted ? '#e11d48' : 'none'} />
            </button>

            <span style={{
              position: 'absolute', bottom: 12, left: 12,
              background: stock > 0 ? '#0f172a' : '#dc2626',
              color: '#fff', fontSize: 11, fontWeight: 800,
              padding: '5px 11px', borderRadius: 999,
            }}>
              {stock > 0 ? `✓ In Stock (${stock} left)` : 'Out of Stock'}
            </span>
          </div>

          {/* PRODUCT INFO */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                <span style={{
                  fontSize: 11, fontWeight: 800, color: theme.accent,
                  background: theme.softBg, padding: '3px 10px', borderRadius: 999,
                }}>
                  {product.category_name || theme.storeName}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, background: '#16a34a', color: '#fff', fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 6 }}>
                  4.6 <Star size={10} fill="#fff" />
                </span>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#059669' }}>{theme.etaText}</span>
              </div>

              <h1 style={{ fontSize: 'clamp(21px, 4.5vw, 27px)', fontWeight: 900, color: '#0f172a', margin: '0 0 8px', lineHeight: 1.25 }}>
                {product.name}
              </h1>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 14 }}>
                <span style={{ fontSize: 30, fontWeight: 900, color: '#0f172a' }}>
                  ₹{Number(product.price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </span>
                <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Inclusive of all taxes</span>
              </div>

              <div style={{
                background: '#f8fafc', borderRadius: 12, padding: '10px 12px',
                border: '1px solid #e2e8f0', marginBottom: 14,
                display: 'flex', alignItems: 'center', gap: 8,
              }}>
                <MapPin size={16} color={theme.accent} style={{ flexShrink: 0 }} />
                <div style={{ fontSize: 12 }}>
                  <strong style={{ color: '#0f172a' }}>Singampunari Delivery:</strong>{' '}
                  <span style={{ color: liveStatus.isOpen ? '#059669' : '#dc2626', fontWeight: 700 }}>
                    {cleanStatus}
                  </span>
                </div>
              </div>

              <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.6, marginBottom: 16 }}>
                {product.description || `Freshly stocked at ${theme.storeName} for fast doorstep delivery across Singampunari.`}
              </p>

              {stock > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#334155' }}>Quantity:</span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', border: '1.5px solid #cbd5e1', borderRadius: 10, overflow: 'hidden' }}>
                    <button
                      type="button"
                      onClick={() => setQty(q => Math.max(1, q - 1))}
                      className="sv-btn-tap"
                      style={{ width: 36, height: 36, border: 'none', background: '#f8fafc', fontWeight: 900, fontSize: 16, cursor: 'pointer' }}
                    >
                      −
                    </button>
                    <span style={{ padding: '0 16px', fontWeight: 900, fontSize: 14.5 }}>{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty(q => Math.min(stock, q + 1))}
                      className="sv-btn-tap"
                      style={{ width: 36, height: 36, border: 'none', background: '#f8fafc', fontWeight: 900, fontSize: 16, cursor: 'pointer' }}
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, paddingTop: 14, borderTop: '1px solid #e2e8f0' }}>
              {theme.highlights.map((h) => {
                const HIcon = h.icon
                return (
                  <div key={h.title} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 34, height: 34, borderRadius: 10,
                      background: theme.softBg, color: theme.accent,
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

      {/* STICKY BOTTOM ACTION BAR */}
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        background: '#ffffff', borderTop: '1px solid #e2e8f0',
        padding: '10px 14px', zIndex: 30,
        boxShadow: '0 -6px 20px rgba(15,23,42,0.08)',
      }}>
        <div style={{ maxWidth: 1020, margin: '0 auto' }}>
          {!liveStatus.isOpen ? (
            <div style={{ padding: '11px 14px', borderRadius: 12, background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', fontWeight: 800, fontSize: 13, textAlign: 'center' }}>
              🔒 Store Currently Closed · Opens during {liveStatus.config.hoursText}
            </div>
          ) : stock > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                onClick={() => handleAddToCart(false)}
                className="sv-btn-tap"
                style={{
                  padding: '12px 14px', borderRadius: 12,
                  border: `2px solid ${theme.accent}`, background: '#ffffff', color: theme.accent,
                  fontWeight: 900, fontSize: 14, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                }}
              >
                <ShoppingCart size={16} /> {theme.btnText}
              </button>

              <button
                type="button"
                onClick={() => handleAddToCart(true)}
                className="sv-btn-tap"
                style={{
                  padding: '12px 14px', borderRadius: 12,
                  border: 'none', background: theme.bg, color: '#ffffff',
                  fontWeight: 900, fontSize: 14, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  boxShadow: '0 6px 16px rgba(15,23,42,0.18)',
                }}
              >
                <Sparkles size={16} /> {theme.buyText}
              </button>
            </div>
          ) : (
            <button type="button" disabled style={{ width: '100%', padding: 12, borderRadius: 12, border: 'none', background: '#94a3b8', color: '#fff', fontWeight: 800 }}>
              Currently Out of Stock
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default ProductDetailsPage
