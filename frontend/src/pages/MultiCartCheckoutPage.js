import React, { useEffect, useState } from 'react'
import { Link, useHistory, useLocation } from 'react-router-dom'
import { Container, Row, Col, Card } from 'react-bootstrap'
import { useDispatch, useSelector } from 'react-redux'
import { checkTokenValidation } from '../actions/userActions'
import { removeFromCart } from '../actions/cartActions'
import UserAddressComponent from '../components/UserAddressComponent'
import DirectPaymentBox from '../components/DirectPaymentBox'
import { STORE_CONFIGS } from '../utils/storeTiming'
import { getPaymentSettings } from '../utils/paymentSettings'
import { ProductArtwork } from '../components/ProductArtwork'
import { CheckCircle2, MessageCircle, Package } from 'lucide-react'

const money = (value) => Number(value || 0).toLocaleString('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 2
})

const MultiCartCheckoutPage = () => {
  const history = useHistory()
  const location = useLocation()
  const dispatch = useDispatch()
  const [selectedAddressId, setSelectedAddressId] = useState(null)
  const [placedOrder, setPlacedOrder] = useState(null)

  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const allCartItems = useSelector(state => state.cartReducer?.cartItems || [])

  const bType = new URLSearchParams(location.search).get('business') || localStorage.getItem('sv_active_store') || 'standard'
  const storeCfg = STORE_CONFIGS[bType] || STORE_CONFIGS.standard
  const storeItems = allCartItems.filter(item => (item.business_type || 'standard') === bType)

  const totalQty = storeItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)
  const subtotal = storeItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0)

  useEffect(() => {
    if (!userInfo) {
      history.push('/login')
      return
    }
    dispatch(checkTokenValidation())
  }, [dispatch, history, userInfo])

  const handleOrderSuccess = (orderData) => {
    storeItems.forEach(it => dispatch(removeFromCart(it.product || it.id, it.business_type || 'standard')))
    setPlacedOrder(orderData)
  }

  if (placedOrder) {
    const payCfg = getPaymentSettings()
    const waMsg = encodeURIComponent(
      `🛎️ *New Order #${placedOrder.order_id}*\n` +
      `🏪 *Shop:* ${placedOrder.shop_name}\n` +
      `👤 *Customer:* ${placedOrder.customerName}\n` +
      `📍 *Address:* ${String(placedOrder.deliveryArea || '').split('|')[0].trim()}\n` +
      `🛍️ *Items:* ${placedOrder.items_summary}\n` +
      `💰 *Amount:* ₹${Number(placedOrder.amount).toFixed(2)}\n` +
      `💳 *Payment:* ${placedOrder.payment_method}` + (placedOrder.mapsRouteUrl ? `\n🗺️ *Location Route:* ${placedOrder.mapsRouteUrl}` : '')
    )
    const waUrl = `https://wa.me{payCfg.adminWhatsapp}?text=${waMsg}`

    return (
      <Container className="my-4 pb-5" style={{ maxWidth: 620 }}>
        <div className="bg-white rounded-4 border shadow-sm p-4 text-center">
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#dcfce7', color: '#15803d', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            <CheckCircle2 size={36} />
          </div>
          <h3 className="fw-bold text-dark mb-1">Order Placed Successfully!</h3>
          <p className="text-muted small mb-3">Order #{placedOrder.order_id} · {placedOrder.shop_name}</p>

          <div className="p-3 rounded-3 bg-light border text-start mb-3 small">
            <div className="mb-1"><strong>Shop:</strong> {placedOrder.shop_name}</div>
            <div className="mb-1"><strong>Items & Qty:</strong> {placedOrder.items_summary}</div>
            <div className="mb-1"><strong>Total Amount:</strong> <span className="text-success fw-bold">₹{Number(placedOrder.amount).toFixed(2)}</span></div>
            <div className="mb-1"><strong>Payment Method:</strong> {placedOrder.payment_method}</div>
            <div><strong>Delivery Area:</strong> {placedOrder.deliveryArea}</div>
          </div>

          <div className="d-flex flex-column gap-2">
            <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn btn-success fw-bold py-2 d-flex align-items-center justify-content-center gap-2">
              <MessageCircle size={18} />
              <span>Notify Shop on WhatsApp</span>
            </a>
            <Link to="/all-orders/" className="btn btn-primary fw-bold py-2 d-flex align-items-center justify-content-center gap-2">
              <Package size={18} />
              <span>Track My Order</span>
            </Link>
          </div>
        </div>
      </Container>
    )
  }

  if (!storeItems.length) {
    return (
      <Container className="py-5 text-center">
        <h4>Your {storeCfg.name} cart is empty</h4>
        <Link to={`/home?business=${bType}`} className="btn btn-primary mt-2">Browse {storeCfg.shortName}</Link>
      </Container>
    )
  }

  return (
    <Container className="my-3 pb-5" style={{ maxWidth: 960 }}>
      <Link to="/cart/" className="text-decoration-none fw-bold">← Back to Cart</Link>
      <div className="d-flex flex-wrap align-items-center justify-content-between mt-2 mb-3">
        <div>
          <h3 className="fw-bold mb-0">{storeCfg.name} Checkout</h3>
          <small className="text-muted">{storeCfg.deliveryEta} · Singampunari & Nearby</small>
        </div>
        <span className="badge bg-primary px-3 py-2">{totalQty} Item(s) · {money(subtotal)}</span>
      </div>

      <Row>
        <Col lg={7}>
          <Card className="mb-3 rounded-4 border shadow-sm">
            <Card.Body>
              <h5 className="fw-bold mb-3">1. Order Items ({totalQty})</h5>
              {storeItems.map(item => (
                <div className="d-flex align-items-center justify-content-between border-bottom py-2 gap-2" key={item.product}>
                  <div className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
                    <div style={{ width: 48, height: 48, borderRadius: 10, overflow: 'hidden', flexShrink: 0 }}>
                      <ProductArtwork product={item} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <strong className="d-block text-truncate">{item.name}</strong>
                      <small className="text-muted">Qty: {item.qty} × {money(item.price)}</small>
                    </div>
                  </div>
                  <strong className="text-dark">{money(Number(item.price) * Number(item.qty))}</strong>
                </div>
              ))}
              <div className="d-flex justify-content-between mt-3 pt-1">
                <strong>Grand Total</strong>
                <h5 className="fw-bold text-primary mb-0">{money(subtotal)}</h5>
              </div>
            </Card.Body>
          </Card>

          <Card className="mb-3 rounded-4 border shadow-sm">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h5 className="fw-bold mb-0">2. Delivery Address</h5>
                <Link to="/all-addresses/" className="btn btn-sm btn-outline-primary fw-bold">+ Add / Edit Address</Link>
              </div>
              <UserAddressComponent handleAddressId={(id) => setSelectedAddressId(id || null)} />
            </Card.Body>
          </Card>
        </Col>

        <Col lg={5}>
          <Card className="p-3 rounded-4 border shadow-sm">
            <h5 className="fw-bold mb-3">3. Choose Payment Method</h5>
            <DirectPaymentBox
              items={storeItems}
              businessType={bType}
              selectedAddressId={selectedAddressId}
              onSuccess={handleOrderSuccess}
            />
          </Card>
        </Col>
      </Row>
    </Container>
  )
}

export default MultiCartCheckoutPage
