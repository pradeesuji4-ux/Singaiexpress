import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import { addToCart, removeFromCart } from '../actions/cartActions'
import { getAllAddress } from '../actions/userActions'
import {
  ShoppingBag, ShoppingBasket, Utensils, Trash2, Zap,
  MapPin, ShieldCheck, CheckCircle2, Layers
} from 'lucide-react'
import { STORE_CONFIGS, getStoreStatus } from '../utils/storeTiming'
import { getDeliveryAreas } from '../utils/deliveryAreas'
import { AuthAlertPopup } from '../utils/authAlert'
import { ProductArtwork } from '../components/ProductArtwork'

function CartPage() {
  const dispatch = useDispatch()
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const allCartItems = useSelector(state => state.cartReducer?.cartItems || [])
  const { addresses } = useSelector(state => state.getAllAddressesOfUserReducer || {})

  const initialStore = localStorage.getItem('sv_active_store') || 'standard'
  const [selectedStore, setSelectedStore] = useState(initialStore)
  const [sameAddressCombo, setSameAddressCombo] = useState(true)
  const [alert, setAlert] = useState(null)

  const availableAreas = getDeliveryAreas()
  const [selectedArea, setSelectedArea] = useState(() => {
    const saved = localStorage.getItem('sv_delivery_area')
    return (saved && availableAreas.includes(saved)) ? saved : availableAreas[0]
  })

  useEffect(() => {
    if (userInfo?.token) {
      dispatch(getAllAddress())
    }
  }, [dispatch, userInfo])

  const defaultAddr = Array.isArray(addresses) && addresses.length > 0
    ? (addresses.find(a => a.is_default) || addresses[0])
    : null

  const isExpress1HrStore = selectedStore === 'daily_needs' || selectedStore === 'nightbite'

  // Rule: ShopVerse (24/7, 2 Days) is ALWAYS separate.
  // Daily Needs + NightBite (both 1 Hour) can combine ONLY when delivering to the SAME address!
  const visibleItems = allCartItems.filter(item => {
    const bt = item.business_type || 'standard'
    if (selectedStore === 'standard') return bt === 'standard'
    if (sameAddressCombo) return bt === 'daily_needs' || bt === 'nightbite'
    return bt === selectedStore
  })

  const storeCfg = STORE_CONFIGS[selectedStore] || STORE_CONFIGS.standard
  const storeStatus = getStoreStatus(selectedStore)

  useEffect(() => {
    if (visibleItems.length === 0 && allCartItems.length > 0) {
      setSelectedStore(allCartItems[0].business_type || 'standard')
    }
  }, [allCartItems, visibleItems.length])

  const subtotal = visibleItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0)
  const totalQty = visibleItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)

  const hasBoth1HrStores =
    allCartItems.some(i => i.business_type === 'daily_needs') &&
    allCartItems.some(i => i.business_type === 'nightbite')

  const handlePlaceOrder = () => {
    if (!storeStatus.isOpen) {
      setAlert({ type: 'error', title: `${storeCfg.name} Closed`, message: `Opens: ${storeStatus.nextOpenLabel}`, id: Date.now() })
      return
    }
    if (isExpress1HrStore && sameAddressCombo && hasBoth1HrStores) {
      const dnOpen = getStoreStatus('daily_needs').isOpen
      const nbOpen = getStoreStatus('nightbite').isOpen
      if (!dnOpen || !nbOpen) {
        setAlert({
          type: 'error',
          title: 'One Express Store is Closed',
          message: 'Switch off Same-Address Combo to order from the open store separately.',
          id: Date.now(),
        })
        return
      }
    }
    const targetMode = (isExpress1HrStore && sameAddressCombo && hasBoth1HrStores) ? 'express_combo' : selectedStore
    localStorage.setItem('sv_active_store', selectedStore)
    history.push(`/checkout/cart/?business=${targetMode}`)
  }

  const handleBuySingleNow = (item) => {
    const bt = item.business_type || selectedStore
    const st = getStoreStatus(bt)
    if (!st.isOpen) {
      setAlert({ type: 'error', title: 'Store Closed', message: `Opens: ${st.nextOpenLabel}`, id: Date.now() })
      return
    }
    history.push(`/checkout/${item.product}/?quantity=${item.qty || 1}`)
  }

  const tabs = [
    { id: 'standard', label: 'ShopVerse', sub: '24/7 · 2 Days', icon: ShoppingBag, color: '#4f46e5' },
    { id: 'daily_needs', label: 'Daily Needs', sub: '1 Hr Express', icon: ShoppingBasket, color: '#059669' },
    { id: 'nightbite', label: 'NightBite', sub: '1 Hr Hot', icon: Utensils, color: '#e11d48' },
  ]

  return (
    <div style={{ background: '#f1f3f6', minHeight: '100vh', paddingBottom: 118, fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* FLIPKART-STYLE MY CART HEADER */}
      <div style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: 760, margin: '0 auto', padding: '12px 72px 10px 14px' }}>
          <h4 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: '#0f172a' }}>
            My Cart {totalQty > 0 ? `(${totalQty})` : ''}
          </h4>
        </div>

        {/* Flipkart-style Deliver to: Name, Pincode [Change] */}
        <div style={{ background: '#ffffff', borderTop: '1px solid #f1f5f9', padding: '9px 14px' }}>
          <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12.5, color: '#0f172a' }}>
                <MapPin size={14} color="#2874f0" style={{ flexShrink: 0 }} />
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Deliver to: <strong>{defaultAddr ? `${defaultAddr.name}, ${defaultAddr.pin_code}` : `${userInfo?.username || 'Customer'} · ${selectedArea}`}</strong>
                </span>
                <span style={{ fontSize: 9.5, fontWeight: 800, background: '#f1f5f9', color: '#475569', padding: '1.5px 6px', borderRadius: 4 }}>
                  HOME
                </span>
              </div>
              <div style={{ fontSize: 11, color: '#64748b', marginLeft: 19, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {defaultAddr ? `${defaultAddr.house_no}, ${defaultAddr.city || selectedArea}` : `${selectedArea}, Singampunari`}
              </div>
            </div>

            <Link
              to="/all-addresses/"
              style={{
                flexShrink: 0,
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#2874f0',
                fontWeight: 800,
                fontSize: 12,
                padding: '5px 12px',
                borderRadius: 6,
                textDecoration: 'none',
              }}
            >
              Change
            </Link>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 760, margin: '0 auto', padding: '10px 12px' }}>
        {/* 3-STORE CART TABS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 10 }}>
          {tabs.map(t => {
            const Icon = t.icon
            const count = allCartItems.filter(i => (i.business_type || 'standard') === t.id).reduce((s, i) => s + Number(i.qty || 0), 0)
            const active = selectedStore === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedStore(t.id)}
                style={{
                  background: active ? '#ffffff' : '#e2e8f0',
                  border: active ? `2px solid ${t.color}` : '1px solid #cbd5e1',
                  borderRadius: 12,
                  padding: '8px',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                  <Icon size={15} color={t.color} />
                  <span style={{ background: count > 0 ? t.color : '#94a3b8', color: '#fff', fontSize: 10, fontWeight: 800, padding: '1px 6px', borderRadius: 999 }}>
                    {count}
                  </span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#0f172a' }}>{t.label}</div>
                <div style={{ fontSize: 9.5, color: '#64748b', fontWeight: 600 }}>{t.sub}</div>
              </button>
            )
          })}
        </div>

        {/* SAME-ADDRESS vs DIFFERENT-ADDRESS RULE FOR DAILY NEEDS + NIGHTBITE */}
        {isExpress1HrStore && (
          <div style={{
            background: sameAddressCombo ? '#ecfdf5' : '#fffbeb',
            border: sameAddressCombo ? '1px solid #a7f3d0' : '1px solid #fde68a',
            borderRadius: 12,
            padding: '10px 12px',
            marginBottom: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}>
            <div style={{ fontSize: 11.5, color: sameAddressCombo ? '#065f46' : '#92400e', lineHeight: 1.35 }}>
              <div className="fw-bold d-flex align-items-center gap-1">
                <Layers size={13} />
                <span>{sameAddressCombo ? 'Same Address: Daily Needs + NightBite Combined (1-Hr)' : 'Different Address Mode: Separate Store Order'}</span>
              </div>
              <small>
                {sameAddressCombo
                  ? 'Both 1-hour stores combine into one single order & payment for the same delivery address.'
                  : 'Delivering to different addresses? Each store will be ordered separately.'}
              </small>
            </div>

            <button
              type="button"
              onClick={() => setSameAddressCombo(!sameAddressCombo)}
              className="btn btn-sm fw-bold"
              style={{
                flexShrink: 0,
                background: sameAddressCombo ? '#059669' : '#d97706',
                color: '#ffffff',
                fontSize: 10.5,
                borderRadius: 8,
              }}
            >
              {sameAddressCombo ? 'Same Addr ✓' : 'Diff Addr'}
            </button>
          </div>
        )}

        {/* FLIPKART CART ITEMS */}
        {visibleItems.length === 0 ? (
          <div className="bg-white rounded-4 border p-5 text-center shadow-sm">
            <h5 className="fw-bold mb-1">Your {storeCfg.name} cart is empty</h5>
            <p className="text-muted small mb-3">Add items from {storeCfg.name} to place an order.</p>
            <Link to={`/home?business=${selectedStore}`} className="btn btn-primary fw-bold px-4 rounded-pill">
              Shop {storeCfg.shortName}
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {visibleItems.map(item => {
              const itemStore = STORE_CONFIGS[item.business_type || 'standard'] || STORE_CONFIGS.standard
              return (
                <div
                  key={`${item.product}-${item.business_type}`}
                  style={{
                    background: '#ffffff',
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    overflow: 'hidden',
                    boxShadow: '0 2px 8px rgba(15,23,42,0.04)',
                  }}
                >
                  <div style={{ padding: '12px', display: 'flex', gap: 12 }}>
                    <div style={{ width: 84, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 84, height: 84, borderRadius: 10, overflow: 'hidden', border: '1px solid #f1f5f9' }}>
                        <ProductArtwork product={item} />
                      </div>
                      <select
                        value={item.qty}
                        onChange={(e) => dispatch(addToCart({
                          id: item.product,
                          name: item.name,
                          image: item.image,
                          price: item.price,
                          stock: item.stock,
                          business_type: item.business_type || selectedStore,
                        }, Number(e.target.value)))}
                        style={{
                          width: '100%',
                          padding: '4px 6px',
                          borderRadius: 6,
                          border: '1px solid #cbd5e1',
                          fontSize: 12,
                          fontWeight: 800,
                          background: '#f8fafc',
                        }}
                      >
                        {[...Array(Math.min(Number(item.stock || 10), 10)).keys()].map(x => (
                          <option key={x + 1} value={x + 1}>Qty: {x + 1}</option>
                        ))}
                      </select>
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <span style={{
                        display: 'inline-block',
                        fontSize: 9.5,
                        fontWeight: 800,
                        background: itemStore.badgeBg,
                        color: itemStore.badgeColor,
                        padding: '2px 7px',
                        borderRadius: 5,
                        marginBottom: 4,
                      }}>
                        {itemStore.shortName} · {itemStore.deliveryEta}
                      </span>

                      <Link
                        to={`/product/${item.product}/`}
                        style={{
                          display: 'block',
                          fontSize: 14.5,
                          fontWeight: 700,
                          color: '#0f172a',
                          textDecoration: 'none',
                          marginBottom: 4,
                        }}
                      >
                        {item.name}
                      </Link>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        <span style={{ fontSize: 11, fontWeight: 800, color: '#2874f0', background: '#eff6ff', padding: '1px 6px', borderRadius: 4 }}>
                          <CheckCircle2 size={10} className="me-1" />Assured
                        </span>
                        <span style={{ fontSize: 11, color: '#64748b' }}>₹{Number(item.price).toFixed(0)} each</span>
                      </div>

                      <div style={{ fontSize: 18, fontWeight: 900, color: '#0f172a', marginBottom: 4 }}>
                        ₹{(Number(item.price) * Number(item.qty)).toLocaleString('en-IN')}
                      </div>

                      <div style={{ fontSize: 11.5, color: '#059669', fontWeight: 700 }}>
                        {itemStore.deliveryEta} · {defaultAddr?.city || selectedArea}
                      </div>
                    </div>
                  </div>

                  {/* Remove | Buy this now */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    borderTop: '1px solid #e2e8f0',
                    background: '#fafafa',
                  }}>
                    <button
                      type="button"
                      onClick={() => dispatch(removeFromCart(item.product))}
                      style={{
                        border: 'none',
                        borderRight: '1px solid #e2e8f0',
                        background: 'transparent',
                        padding: '10px',
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: '#475569',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={14} /> Remove
                    </button>

                    <button
                      type="button"
                      onClick={() => handleBuySingleNow(item)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: '10px',
                        fontSize: 12.5,
                        fontWeight: 800,
                        color: '#2874f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        cursor: 'pointer',
                      }}
                    >
                      <Zap size={14} /> Buy this now
                    </button>
                  </div>
                </div>
              )
            })}

            <div style={{ padding: '10px 12px', textAlign: 'center', fontSize: 11.5, color: '#64748b' }}>
              <ShieldCheck size={15} className="me-1 text-success" />
              Safe and Secure Payments · 100% Authentic Products · Singampunari Local Express
            </div>
          </div>
        )}
      </div>

      {/* FLIPKART-STYLE STICKY BOTTOM PRICE + YELLOW PLACE ORDER BAR */}
      {visibleItems.length > 0 && (
        <div style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: '#ffffff',
          borderTop: '1px solid #cbd5e1',
          padding: '10px 16px',
          zIndex: 30,
          boxShadow: '0 -6px 20px rgba(15,23,42,0.08)',
        }}>
          <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 19, fontWeight: 900, color: '#0f172a', lineHeight: 1.1 }}>
                ₹{subtotal.toLocaleString('en-IN')}
              </div>
              <small style={{ fontSize: 11, color: '#2874f0', fontWeight: 700 }}>
                {totalQty} {totalQty === 1 ? 'item' : 'items'} · {(isExpress1HrStore && sameAddressCombo && hasBoth1HrStores) ? '1-Hr Express Combo' : storeCfg.shortName}
              </small>
            </div>

            <button
              type="button"
              onClick={handlePlaceOrder}
              style={{
                background: '#ffc200',
                color: '#0f172a',
                border: 'none',
                borderRadius: 10,
                padding: '11px 28px',
                fontSize: 15,
                fontWeight: 900,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(255, 194, 0, 0.4)',
              }}
            >
              Place Order
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default CartPage
