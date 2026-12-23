import React, { useEffect, useState } from 'react'
import { Link, useHistory, useLocation } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { checkTokenValidation } from '../actions/userActions'
import { removeFromCart } from '../actions/cartActions'
import UserAddressComponent from '../components/UserAddressComponent'
import DirectPaymentBox from '../components/DirectPaymentBox'
import { STORE_CONFIGS } from '../utils/storeTiming'
import { getPaymentSettings } from '../utils/paymentSettings'
import { ProductArtwork } from '../components/ProductArtwork'
import { CheckCircle2, MessageCircle, Package, ArrowLeft, ShieldCheck, MapPin, ShoppingBag } from 'lucide-react'
import './ProductsListPage.css'

const CHECKOUT_THEMES = {
  standard: {
    name: 'ShopVerse Marketplace',
    eta: '2-Day Delivery',
    grad: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #2874f0 100%)',
    accent: '#2874f0',
    softBg: '#eff6ff',
  },
  daily_needs: {
    name: 'SingaiExpress Daily Needs',
    eta: '60-Min Express',
    grad: 'linear-gradient(135deg, #052e16 0%, #065f46 55%, #0c831f 100%)',
    accent: '#0c831f',
    softBg: '#ecfdf5',
  },
  nightbite: {
    name: 'NightBite Cravings',
    eta: 'Hot 45m Delivery',
    grad: 'linear-gradient(135deg, #1c050a 0%, #9f1239 55%, #e23744 100%)',
    accent: '#e23744',
    softBg: '#fff1f2',
  },
  express_combo: {
    name: '1-Hr Express Combo',
    eta: 'Daily Needs + NightBite',
    grad: 'linear-gradient(135deg, #052e16 0%, #047857 50%, #e23744 100%)',
    accent: '#059669',
    softBg: '#ecfdf5',
  },
}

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
  const theme = CHECKOUT_THEMES[bType] || CHECKOUT_THEMES.standard
  const storeCfg = STORE_CONFIGS[bType === 'express_combo' ? 'daily_needs' : bType] || STORE_CONFIGS.standard

  const storeItems = bType === 'express_combo'
    ? allCartItems.filter(item => item.business_type === 'daily_needs' || item.business_type === 'nightbite')
    : allCartItems.filter(item => (item.business_type || 'standard') === bType)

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
    const cleanPhone = String(payCfg.adminWhatsapp || '').replace(/\D/g, '')
    const waMsg = encodeURIComponent(
      `🛎️ *New Order #${placedOrder.order_id}*\n` +
      `🏪 *Shop:* ${placedOrder.shop_name}\n` +
      `👤 *Customer:* ${placedOrder.customerName}\n` +
      `📍 *Address:* ${String(placedOrder.deliveryArea || '').split('|')[0].trim()}\n` +
      `🛍️ *Items:* ${placedOrder.items_summary}\n` +
      `💰 *Amount:* ₹${Number(placedOrder.amount).toFixed(2)}\n` +
      `💳 *Payment:* ${placedOrder.payment_method}` + (placedOrder.mapsRouteUrl ? `\n🗺️ *Location Route:* ${placedOrder.mapsRouteUrl}` : '')
    )
    const waUrl = `https://wa.me{cleanPhone}?text=${waMsg}`

    return (
      <div className="sv-smooth-reveal" style={{ minHeight: '100vh', background: '#f1f5f9', padding: '68px 14px 40px', fontFamily: 'Inter, system-ui, sans-serif' }}>
        <div style={{ maxWidth: 560, margin: '0 auto', background: '#ffffff', borderRadius: 22, border: '1px solid #e2e8f0', padding: '24px 18px', textAlign: 'center', boxShadow: '0 12px 32px rgba(15,23,42,0.08)' }}>
          <div style={{ width: 66, height: 66, borderRadius: '50%', background: '#dcfce7', color: '#15803d', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            <CheckCircle2 size={38} />
          </div>
          <h3 style={{ fontWeight: 900, fontSize: 21, color: '#0f172a', margin: '0 0 4px' }}>Order Placed Successfully!</h3>
          <p style={{ fontSize: 12.5, color: '#64748b', marginBottom: 16 }}>Order #{placedOrder.order_id} · {placedOrder.shop_name}</p>

          <div style={{ background: '#f8fafc', borderRadius: 14, border: '1px solid #e2e8f0', padding: '12px 14px', textAlign: 'left', fontSize: 12.5, lineHeight: 1.65, marginBottom: 18 }}>
            <div><strong>Shop:</strong> {placedOrder.shop_name}</div>
            <div><strong>Items:</strong> {placedOrder.items_summary}</div>
            <div><strong>Total Paid / Payable:</strong> <span style={{ color: '#059669', fontWeight: 900 }}>₹{Number(placedOrder.amount).toFixed(2)}</span></div>
            <div><strong>Payment:</strong> {placedOrder.payment_method}</div>
            <div><strong>Delivery To:</strong> {placedOrder.deliveryArea}</div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sv-btn-tap"
              style={{
                background: '#16a34a', color: '#ffffff', textDecoration: 'none',
                padding: '12px 16px', borderRadius: 12, fontWeight: 800, fontSize: 14,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}
            >
              <MessageCircle size={18} />
              <span>Send Order Details on WhatsApp</span>
            </a>
            <Link
              to="/all-orders/"
              className="sv-btn-tap"
              style={{
                background: theme.grad, color: '#ffffff', textDecoration: 'none',
                padding: '12px 16px', borderRadius: 12, fontWeight: 800, fontSize: 14,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              }}
            >
              <Package size={18} />
              <span>Track Live Order Status</span>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!storeItems.length) {
    return (
      <div style={{ minHeight: '100vh', background: '#f1f5f9', display: 'grid', placeItems: 'center', padding: 20, fontFamily: 'Inter, system-ui, sans-serif' }}>
        <div style={{ background: '#ffffff', borderRadius: 20, border: '1px solid #e2e8f0', padding: '32px 24px', textAlign: 'center', maxWidth: 400 }}>
          <ShoppingBag size={36} color={theme.accent} style={{ marginBottom: 10 }} />
          <h5 style={{ fontWeight: 900, color: '#0f172a', marginBottom: 6 }}>Your {theme.name} cart is empty</h5>
          <p style={{ fontSize: 12.5, color: '#64748b', marginBottom: 16 }}>Add items to proceed with fast doorstep checkout.</p>
          <Link to={`/home?business=${bType === 'express_combo' ? 'daily_needs' : bType}`} className="btn btn-primary fw-bold px-4 rounded-pill">
            Browse {storeCfg.shortName}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="sv-smooth-reveal" style={{ minHeight: '100vh', background: '#f1f3f6', paddingBottom: 60, fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}>
      {/* STICKY CHECKOUT HEADER (Safe right padding for floating menu button) */}
      <header style={{ background: theme.grad, color: '#ffffff', padding: '12px 76px 12px 14px', position: 'sticky', top: 0, zIndex: 25, boxShadow: '0 4px 16px rgba(15,23,42,0.16)' }}>
        <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
            <Link
              to="/cart/"
              className="sv-btn-tap"
              style={{
                width: 34, height: 34, borderRadius: 10, background: 'rgba(255,255,255,0.16)',
                color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', flexShrink: 0,
              }}
            >
              <ArrowLeft size={17} />
            </Link>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ fontSize: 16, fontWeight: 900, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {theme.name}
              </h1>
              <div style={{ fontSize: 10.5, opacity: 0.88 }}>{theme.eta} · Secure Checkout</div>
            </div>
          </div>

          <span style={{ background: 'rgba(255,255,255,0.18)', padding: '5px 10px', borderRadius: 999, fontSize: 11, fontWeight: 900, whiteSpace: 'nowrap', flexShrink: 0 }}>
            {totalQty} · {money(subtotal)}
          </span>
        </div>
      </header>

      <main style={{ maxWidth: 960, margin: '14px auto 0', padding: '0 12px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* 1. ORDER SUMMARY */}
            <div style={{ background: '#ffffff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 15, boxShadow: '0 4px 14px rgba(15,23,42,0.04)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontSize: 13.5, fontWeight: 900, color: '#0f172a' }}>1. Order Summary ({totalQty})</span>
                <span style={{ fontSize: 11, fontWeight: 800, color: theme.accent, background: theme.softBg, padding: '2px 8px', borderRadius: 999 }}>
                  {theme.eta}
                </span>
              </div>

              {storeItems.map(item => (
                <div key={`${item.product}-${item.business_type}`} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', padding: '9px 0', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <div style={{ width: 46, height: 46, borderRadius: 10, overflow: 'hidden', background: '#f8fafc', border: '1px solid #e2e8f0', flexShrink: 0 }}>
                      <ProductArtwork product={item} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>
                        Qty: {item.qty} × {money(item.price)}
                      </div>
                    </div>
                  </div>
                  <strong style={{ fontSize: 14, fontWeight: 900, color: '#0f172a', flexShrink: 0 }}>
                    {money(Number(item.price) * Number(item.qty))}
                  </strong>
                </div>
              ))}

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, marginTop: 4 }}>
                <span style={{ fontSize: 14, fontWeight: 800, color: '#334155' }}>Grand Total</span>
                <span style={{ fontSize: 19, fontWeight: 900, color: theme.accent }}>{money(subtotal)}</span>
              </div>
            </div>

            {/* 2. DELIVERY ADDRESS */}
            <div style={{ background: '#ffffff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 15, boxShadow: '0 4px 14px rgba(15,23,42,0.04)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                <span style={{ fontSize: 13.5, fontWeight: 900, color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <MapPin size={15} color={theme.accent} /> 2. Delivery Address
                </span>
                <Link
                  to="/all-addresses/"
                  style={{
                    fontSize: 11.5, fontWeight: 800, color: theme.accent, background: theme.softBg,
                    padding: '5px 10px', borderRadius: 8, textDecoration: 'none', whiteSpace: 'nowrap',
                  }}
                >
                  + Add / Edit
                </Link>
              </div>
              <UserAddressComponent handleAddressId={(id) => setSelectedAddressId(id || null)} />
            </div>
          </div>

          {/* 3. PAYMENT METHOD */}
          <div style={{ background: '#ffffff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 15, boxShadow: '0 4px 14px rgba(15,23,42,0.04)' }}>
            <h5 style={{ fontSize: 14, fontWeight: 900, color: '#0f172a', marginBottom: 12 }}>3. Payment Method</h5>
            <DirectPaymentBox
              items={storeItems}
              businessType={bType === 'express_combo' ? 'daily_needs' : bType}
              selectedAddressId={selectedAddressId}
              onSuccess={handleOrderSuccess}
            />
            <div style={{ marginTop: 12, textAlign: 'center', fontSize: 11, color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              <ShieldCheck size={14} color="#059669" />
              <span>100% Safe & Encrypted Singampunari Local Checkout</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default MultiCartCheckoutPage
