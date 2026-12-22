import { ProductArtwork } from '../components/ProductArtwork'
import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useHistory, useParams } from 'react-router-dom'
import { addToCart } from '../actions/cartActions'
import { getWishlist, addToWishlist, removeFromWishlist } from '../actions/wishlistActions'
import { ArrowLeft, ShoppingCart, Heart, Clock, ShieldCheck, Edit3, Trash2 } from 'lucide-react'
import { getStoreStatus, STORE_CONFIGS } from '../utils/storeTiming'
import { AuthAlertPopup } from '../utils/authAlert'
import { canManageProducts, canDeleteProducts } from '../utils/permissions'

const pxPhoto = (id) => `https://${['images', 'pexels', 'com'].join('.')}/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=900`;

function getDetailPhoto(prod) {
  if (!prod) return pxPhoto('5632402');
  if (prod.image && prod.image.startsWith('http') && !prod.image.includes('unsplash.com') && !prod.image.includes('pexels.com')) return prod.image;
  const n = (prod.name || '').toLowerCase();
  if (n.includes('earbud') || n.includes('headphone')) return pxPhoto('3394650');
  if (n.includes('shirt') || n.includes('cotton')) return pxPhoto('297933');
  if (n.includes('milk')) return pxPhoto('248412');
  if (n.includes('egg')) return pxPhoto('824635');
  if (n.includes('bread')) return pxPhoto('209206');
  if (n.includes('burger')) return pxPhoto('1639557');
  if (n.includes('sandwich')) return pxPhoto('1647163');
  if (n.includes('shake') || n.includes('chocolate')) return pxPhoto('103566');
  if (prod.business_type === 'daily_needs') return pxPhoto('264636');
  if (prod.business_type === 'nightbite') return pxPhoto('1639557');
  return pxPhoto('5632402');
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

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    const tok = userInfo?.token || JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || ''
    const headers = tok ? { Authorization: `Bearer ${tok}` } : {}
    const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`

    axios.get(`${apiBase}/api/product/${pid}/`, { headers })
      .then(res => {
        if (active) setProduct(res.data)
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
        } catch (e2) {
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
      <div style={{ minHeight: '100vh', background: '#0f172a', color: '#fff', display: 'grid', placeItems: 'center' }}>
        <h5>Loading product details...</h5>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div style={{ minHeight: '100vh', background: '#0f172a', color: '#fff', padding: 24 }}>
        <div style={{ maxWidth: 480, margin: '48px auto', background: '#1e293b', borderRadius: 20, padding: 24, textAlign: 'center' }}>
          <h5 className="text-danger fw-bold mb-3">{error || 'Product not found'}</h5>
          <button type="button" onClick={() => history.goBack()} className="btn btn-primary rounded-pill px-4">
            Go Back to Store
          </button>
        </div>
      </div>
    )
  }

  const bType = product.business_type || 'standard'
  const storeCfg = STORE_CONFIGS[bType] || STORE_CONFIGS.standard
  const liveStatus = getStoreStatus(bType, userInfo)
  const isWishlisted = wishlistProducts.some(item => String(item.id) === String(product.id))

  const handleAddToCart = () => {
    if (!liveStatus.isOpen) {
      setAlert({ type: 'error', title: 'Store Closed', message: `Open during ${storeCfg.hoursText}.`, id: Date.now() })
      return
    }
    dispatch(addToCart({
      id: product.id,
      name: product.name,
      image: getDetailPhoto(product),
      price: product.price,
      stock: product.stock,
      business_type: bType
    }, qty))
    setAlert({ type: 'success', title: 'Added to Cart', message: `${product.name} (${qty}) added to your ${storeCfg.shortName} cart!`, id: Date.now() })
  }

  const handleWishlist = () => {
    if (!userInfo?.token) return
    if (isWishlisted) {
      dispatch(removeFromWishlist(product.id))
      setAlert({ type: 'info', title: 'Removed', message: 'Removed from your Wishlist.', id: Date.now() })
    } else {
      dispatch(addToWishlist(product.id))
      setAlert({ type: 'success', title: 'Saved', message: 'Added to your Wishlist!', id: Date.now() })
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${product.name}" permanently?`)) return
    try {
      const tok = userInfo?.token || ''
      const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`
      await axios.delete(`${apiBase}/api/product-delete/${product.id}/`, { headers: { Authorization: `Bearer ${tok}` } })
      history.push(`/home?business=${bType}`)
    } catch (e) {
      setAlert({ type: 'error', title: 'Delete Failed', message: e.response?.data?.detail || 'Could not delete product.', id: Date.now() })
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0f172a', color: '#ffffff', padding: '14px 12px 60px 12px' }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      <div style={{ maxWidth: 960, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingRight: 56, marginBottom: 16 }}>
          <Link to={`/home?business=${bType}`} style={{ color: '#e2e8f0', textDecoration: 'none', fontWeight: 700, fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ArrowLeft size={17} /> Back to {storeCfg.shortName}
          </Link>
        </div>

        <div style={{ background: '#1e293b', borderRadius: 24, border: '1px solid rgba(255,255,255,0.1)', overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>
          <div className="row g-0">
            <div className="col-12 col-md-6" style={{ background: '#0f172a' }}>
              <div style={{ width: '100%', height: 320 }}><ProductArtwork product={product} /></div>
            </div>

            <div className="col-12 col-md-6 p-4 d-flex flex-column justify-content-between">
              <div>
                <div className="d-flex flex-wrap gap-2 mb-2">
                  <span className="badge rounded-pill" style={{ background: 'rgba(99,102,241,0.2)', color: '#a5b4fc', padding: '6px 12px' }}>
                    {storeCfg.name}
                  </span>
                  <span className="badge rounded-pill" style={{ background: 'rgba(16,185,129,0.2)', color: '#6ee7b7', padding: '6px 12px' }}>
                    <Clock size={12} className="me-1" /> {storeCfg.deliveryEta}
                  </span>
                </div>

                <h2 className="fw-bold text-white mb-2">{product.name}</h2>
                <p style={{ color: '#cbd5e1', fontSize: 14, lineHeight: 1.6 }}>{product.description || 'Quality verified item delivered across Singampunari.'}</p>

                <div className="my-3 p-3 rounded-3" style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div className="d-flex justify-content-between align-items-center">
                    <span style={{ color: '#94a3b8', fontSize: 13 }}>Price</span>
                    <strong style={{ fontSize: 26, color: '#ffffff' }}>₹{Number(product.price).toFixed(2)}</strong>
                  </div>
                  <div className="d-flex justify-content-between align-items-center mt-1">
                    <span style={{ color: '#94a3b8', fontSize: 13 }}>Availability</span>
                    <span className="fw-bold" style={{ color: product.stock > 0 ? '#34d399' : '#fb7185', fontSize: 13 }}>
                      {product.stock > 0 ? `In Stock (${product.stock} available)` : 'Out of Stock'}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                {product.stock > 0 && (
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <select
                      className="form-select fw-bold"
                      style={{ width: 85, background: '#0f172a', color: '#fff', borderColor: '#334155' }}
                      value={qty}
                      onChange={e => setQty(Number(e.target.value))}
                    >
                      {[...Array(Math.min(Number(product.stock || 10), 10)).keys()].map(x => (
                        <option key={x + 1} value={x + 1}>Qty: {x + 1}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="btn btn-primary fw-bold flex-fill py-2 rounded-3 d-flex align-items-center justify-content-center gap-2"
                    >
                      <ShoppingCart size={18} /> Add to {storeCfg.shortName} Cart
                    </button>

                    <button
                      type="button"
                      onClick={handleWishlist}
                      className="btn btn-outline-light py-2 px-3 rounded-3"
                      title="Wishlist"
                    >
                      <Heart size={18} fill={isWishlisted ? '#f43f5e' : 'none'} color={isWishlisted ? '#f43f5e' : '#fff'} />
                    </button>
                  </div>
                )}

                {canManageProducts(userInfo) && (
                  <div className="d-flex gap-2 pt-3 border-top border-secondary">
                    <Link to={`/product-update/${product.id}/`} className="btn btn-sm btn-warning fw-bold flex-fill">
                      <Edit3 size={14} className="me-1" /> Edit Product
                    </Link>
                    {canDeleteProducts(userInfo) && (
                      <button type="button" onClick={handleDelete} className="btn btn-sm btn-danger fw-bold">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                )}

                <div className="mt-3 small" style={{ color: '#94a3b8' }}>
                  <ShieldCheck size={14} className="text-success me-1" /> Singampunari Local Verified Delivery
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductDetailsPage
