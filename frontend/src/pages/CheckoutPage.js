import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useParams, useLocation, useHistory } from 'react-router-dom'
import { getProductDetails } from '../actions/productActions'
import { removeFromCart } from '../actions/cartActions'
import { getAllAddress } from '../actions/userActions'
import { CheckCircle2, Package, MessageCircle, ArrowLeft, MapPin } from 'lucide-react'
import { STORE_CONFIGS } from '../utils/storeTiming'
import { getPaymentSettings } from '../utils/paymentSettings'
import DirectPaymentBox from '../components/DirectPaymentBox'
import { ProductArtwork } from '../components/ProductArtwork'

function CheckoutPage() {
  const { id } = useParams()
  const location = useLocation()
  const history = useHistory()
  const dispatch = useDispatch()

  const queryParams = new URLSearchParams(location.search)
  const qty = Math.max(1, Number(queryParams.get('quantity') || 1))

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const { product, loading } = useSelector(state => state.productDetailsReducer || {})
  const { addresses } = useSelector(state => state.getAllAddressesOfUserReducer || {})

  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [placedOrder, setPlacedOrder] = useState(null)

  useEffect(() => {
    if (!userInfo) {
      history.replace('/login')
      return
    }
    dispatch(getProductDetails(id))
    dispatch(getAllAddress())
  }, [dispatch, id, userInfo, history])

  useEffect(() => {
    if (Array.isArray(addresses) && addresses.length > 0 && !selectedAddressId) {
      const def = addresses.find(a => a.is_default) || addresses[0]
      setSelectedAddressId(def.id)
    }
  }, [addresses, selectedAddressId])

  if (placedOrder) {
    const payCfg = getPaymentSettings()
    const waAdmin = payCfg.adminWhatsapp || '917845090255'
    const waText = encodeURIComponent(
      `🛎️ *NEW ORDER #${placedOrder.order_id}*\n` +
      `🏪 *Shop:* ${placedOrder.shop_name}\n` +
      `👤 *Customer:* ${placedOrder.customerName}\n` +
      `📍 *Address:* ${String(placedOrder.deliveryArea || '').split('|')[0].trim()}\n` +
      `🛍️ *Items:* ${placedOrder.items_summary}\n` +
      `💰 *Amount:* ₹${Number(placedOrder.amount).toFixed(2)}\n` +
      `💳 *Payment:* ${placedOrder.payment_method}` +
      (placedOrder.mapsRouteUrl ? `\n🗺️ *Location Route:* ${placedOrder.mapsRouteUrl}` : '')
    )

    return (
      <div style={{ minHeight: '100vh', background: '#f1f3f6', padding: '24px 12px 90px' }}>
        <div className="container" style={{ maxWidth: 520 }}>
          <div className="bg-white rounded-4 border p-4 shadow-sm text-center">
            <div className="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle" style={{ width: 64, height: 64, background: '#ecfdf5', color: '#059669' }}>
              <CheckCircle2 size={38} />
            </div>
            <h4 className="fw-bold text-dark mb-1">Order Placed Successfully!</h4>
            <p className="text-muted small mb-3">
              Order <strong>#{placedOrder.order_id}</strong> sent to <strong>{placedOrder.shop_name}</strong>
            </p>

            <div className="p-3 rounded-3 bg-light border text-start small mb-3">
              <div className="d-flex justify-content-between mb-1">
                <span className="text-muted">Item:</span>
                <strong className="text-dark">{placedOrder.items_summary}</strong>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span className="text-muted">Total Paid:</span>
                <strong className="text-success">₹{Number(placedOrder.amount).toFixed(2)}</strong>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-muted">Payment Mode:</span>
                <strong>{placedOrder.payment_method}</strong>
              </div>
            </div>

            <div className="d-flex flex-column gap-2">
              <div className="p-3 rounded-3 mb-2 text-start" style={{ background: '#eff6ff', border: '1px solid #bfdbfe' }}>
                <div className="small fw-bold text-primary mb-1">⏳ Sent Directly to Store Dashboard</div>
                <div className="small text-muted" style={{ fontSize: 12 }}>
                  Track store acceptance & live delivery timer on the next screen.
                </div>
              </div>
              <Link to="/all-orders/" className="btn btn-primary fw-bold py-2 d-flex align-items-center justify-content-center gap-2">
                <Package size={18} />
                <span>Track My Order</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const bType = product?.business_type || 'standard'
  const storeCfg = STORE_CONFIGS[bType] || STORE_CONFIGS.standard
  const singleItemList = product?.id ? [{
    product: product.id,
    id: product.id,
    name: product.name,
    price: product.price,
    qty,
    business_type: bType,
  }] : []

  const totalAmount = Number(product?.price || 0) * qty

  return (
    <div style={{ minHeight: '100vh', background: '#f1f3f6', padding: '16px 12px 90px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div className="container" style={{ maxWidth: 680 }}>
        <div className="d-flex align-items-center gap-2 mb-3">
          <button type="button" onClick={() => history.goBack()} className="btn btn-sm btn-light border">
            <ArrowLeft size={16} />
          </button>
          <div>
            <h5 className="fw-bold mb-0">Instant Buy Now Checkout</h5>
            <small className="text-muted">{storeCfg.name} · {storeCfg.deliveryEta}</small>
          </div>
        </div>

        {loading || !product?.id ? (
          <div className="bg-white rounded-4 border p-4 text-center">Loading item...</div>
        ) : (
          <>
            {/* 1. Single Item Summary */}
            <div className="bg-white rounded-4 border p-3 shadow-sm mb-3">
              <h6 className="fw-bold mb-2">1. Item Summary</h6>
              <div className="d-flex align-items-center gap-3">
                <div style={{ width: 64, height: 64, borderRadius: 10, overflow: 'hidden', border: '1px solid #e2e8f0', flexShrink: 0 }}>
                  <ProductArtwork product={product} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong className="d-block text-dark">{product.name}</strong>
                  <small className="text-muted">Qty: {qty} × ₹{Number(product.price).toFixed(0)}</small>
                </div>
                <strong style={{ fontSize: 16 }}>₹{totalAmount.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            {/* 2. Delivery Address */}
            <div className="bg-white rounded-4 border p-3 shadow-sm mb-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="fw-bold mb-0"><MapPin size={15} className="me-1 text-primary" />2. Delivery Address</h6>
                <Link to="/all-addresses/" className="small fw-bold text-primary text-decoration-none">+ Add / Edit Address</Link>
              </div>
              {Array.isArray(addresses) && addresses.length > 0 ? (
                <div className="d-flex flex-column gap-2">
                  {addresses.map(addr => (
                    <label
                      key={addr.id}
                      className="p-2.5 rounded-3 border d-flex align-items-start gap-2"
                      style={{
                        cursor: 'pointer',
                        background: Number(selectedAddressId) === Number(addr.id) ? '#eff6ff' : '#ffffff',
                        borderColor: Number(selectedAddressId) === Number(addr.id) ? '#2874f0' : '#e2e8f0',
                      }}
                    >
                      <input
                        type="radio"
                        name="single_checkout_addr"
                        checked={Number(selectedAddressId) === Number(addr.id)}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="mt-1"
                      />
                      <div className="small">
                        <strong className="d-block">{addr.name} ({addr.phone_number})</strong>
                        <span className="text-muted">{addr.house_no}, {addr.landmark ? `${addr.landmark}, ` : ''}{addr.city}, {addr.state} - {addr.pin_code}</span>
                      </div>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="p-3 rounded-3 bg-light border text-center small">
                  No delivery address found. <Link to="/all-addresses/?autoGps=1" className="fw-bold">Add Address Now →</Link>
                </div>
              )}
            </div>

            {/* 3. Payment Method (UPI QR pradeesuji4-2@okaxis & COD) */}
            <div className="bg-white rounded-4 border p-3 shadow-sm">
              <h6 className="fw-bold mb-2">3. Payment Method</h6>
              <DirectPaymentBox
                items={singleItemList}
                businessType={bType}
                selectedAddressId={selectedAddressId}
                onSuccess={(orderData) => { dispatch(removeFromCart(product.id, bType)); setPlacedOrder(orderData); }}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default CheckoutPage
