import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import { addToCart, removeFromCart } from '../actions/cartActions'
import { getAllAddress } from '../actions/userActions'
import {
  ShoppingBag, ShoppingBasket, Utensils, Trash2, Zap,
  MapPin, ShieldCheck, CheckCircle2, Bookmark, Flame, Clock,
  Home, LayoutGrid, User, ShoppingCart, ArrowLeft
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
  const [savedLaterIds, setSavedLaterIds] = useState([])
  const [alert, setAlert] = useState(null)

  const availableAreas = getDeliveryAreas()
  const [selectedArea] = useState(() => {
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

  const storePool = allCartItems.filter(item => {
    const bt = item.business_type || 'standard'
    if (selectedStore === 'standard') return bt === 'standard'
    if (sameAddressCombo) return bt === 'daily_needs' || bt === 'nightbite'
    return bt === selectedStore
  })

  const visibleItems = storePool.filter(it => !savedLaterIds.includes(String(it.product)))
  const savedItems = storePool.filter(it => savedLaterIds.includes(String(it.product)))

  const storeCfg = STORE_CONFIGS[selectedStore] || STORE_CONFIGS.standard
  const storeStatus = getStoreStatus(selectedStore)

  useEffect(() => {
    if (storePool.length === 0 && allCartItems.length > 0) {
      setSelectedStore(allCartItems[0].business_type || 'standard')
    }
  }, [allCartItems, storePool.length])

  const subtotal = visibleItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0)
  const totalQty = visibleItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)
  const allCartBadge = allCartItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)

  const hasBoth1HrStores =
    visibleItems.some(i => i.business_type === 'daily_needs') &&
    visibleItems.some(i => i.business_type === 'nightbite')

  const toggleSaveForLater = (prodId) => {
    const key = String(prodId)
    if (savedLaterIds.includes(key)) {
      setSavedLaterIds(savedLaterIds.filter(id => id !== key))
    } else {
      setSavedLaterIds([...savedLaterIds, key])
    }
  }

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
    { id: 'standard', label: 'ShopVerse', sub: '24/7 · 2 Days', icon: ShoppingBag, color: '#2874f0' },
    { id: 'daily_needs', label: 'Daily Needs', sub: '1 Hr Express', icon: ShoppingBasket, color: '#059669' },
    { id: 'nightbite', label: 'NightBite', sub: '1 Hr Hot', icon: Utensils, color: '#e11d48' },
  ]

  return (
    <div style={{ background: '#f1f3f6', minHeight: '100vh', paddingBottom: 155, fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* TOP FLIPKART-STYLE MY CART BAR */}
      <div style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: 760, margin: '0 auto', padding: '11px 72px 10px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => history.push(`/home?business=${selectedStore}`)}
            style={{ border: 'none', background: 'transparent', padding: 4, display: 'flex', cursor: 'pointer', color: '#0f172a' }}
          >
            <ArrowLeft size={20} />
          </button>
          <h4 style={{ fontSize: 17.5, fontWeight: 800, margin: 0, color: '#0f172a' }}>
            My Cart {totalQty > 0 ? `(${totalQty})` : ''}
          </h4>
        </div>

        {/* Deliver to: Name, Pincode [HOME]  [Change] */}
        <div style={{ background: '#ffffff', borderTop: '1px solid #f1f5f9', padding: '9px 14px' }}>
          <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12.5, color: '#0f172a' }}>
                <MapPin size={14} color="#2874f0" style={{ flexShrink: 0 }} />
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Deliver to: <strong>{defaultAddr ? `${defaultAddr.name}, ${defaultAddr.pin_code}` : `${userInfo?.username || 'Customer'}, 630502`}</strong>
                </span>
                <span style={{ fontSize: 9.5, fontWeight: 800, background: '#f1f5f9', color: '#475569', padding: '1.5px 6px', borderRadius: 4 }}>
                  HOME
                </span>
              </div>
              <div style={{ fontSize: 11, color: '#64748b', marginLeft: 19, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {defaultAddr ? `${defaultAddr.house_no}, ${defaultAddr.city || selectedArea}` : `${selectedArea}, Kannamangalapatti`}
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
                padding: '5px 13px',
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
        {/* 3-STORE TABS */}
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

        {/* STORE-CUSTOMIZED BANNER (Basic Flipkart Strip Layout) */}
        {selectedStore === 'standard' ? (
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: '9px 12px',
            marginBottom: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 12,
          }}>
            <span style={{ color: '#0f172a' }}><strong>ShopVerse 24/7</strong> · Add more items for 2-Day Express</span>
            <Link to="/home?business=standard" style={{ border: '1px solid #cbd5e1', padding: '3px 10px', borderRadius: 6, fontWeight: 800, color: '#2874f0', textDecoration: 'none', fontSize: 11.5 }}>
              Add
            </Link>
          </div>
        ) : (
          <div style={{
            background: selectedStore === 'daily_needs' ? '#ecfdf5' : '#fff1f2',
            border: selectedStore === 'daily_needs' ? '1px solid #a7f3d0' : '1px solid #fecdd3',
            borderRadius: 10,
            padding: '9px 12px',
            marginBottom: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}>
            <div style={{ fontSize: 11.5, color: selectedStore === 'daily_needs' ? '#065f46' : '#881337' }}>
              <strong>{selectedStore === 'daily_needs' ? '⚡ 60-Min Express Grocery' : '🔥 45-Min Hot Kitchen'}</strong> ·{' '}
              {sameAddressCombo ? 'Same Address: Daily Needs + NightBite Combined' : 'Single Store Order'}
            </div>
            <button
              type="button"
              onClick={() => setSameAddressCombo(!sameAddressCombo)}
              style={{
                flexShrink: 0,
                border: 'none',
                borderRadius: 6,
                padding: '4px 9px',
                fontSize: 10.5,
                fontWeight: 800,
                background: sameAddressCombo ? '#059669' : '#e11d48',
                color: '#ffffff',
                cursor: 'pointer',
              }}
            >
              {sameAddressCombo ? 'Same Addr ✓' : 'Separate'}
            </button>
          </div>
        )}

        {/* CART ITEM CARDS */}
        {visibleItems.length === 0 ? (
          <div className="bg-white rounded-4 border p-5 text-center shadow-sm">
            <h5 className="fw-bold mb-1">Your {storeCfg.name} cart is empty</h5>
            <p className="text-muted small mb-3">Browse items with {storeCfg.deliveryEta}.</p>
            <Link to={`/home?business=${selectedStore}`} className="btn btn-primary fw-bold px-4 rounded-pill">
              Shop {storeCfg.shortName}
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {visibleItems.map(item => {
              const bt = item.business_type || 'standard'
              const itemStore = STORE_CONFIGS[bt] || STORE_CONFIGS.standard
              return (
                <div
                  key={`${item.product}-${bt}`}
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
                          business_type: bt,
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
                      <Link
                        to={`/product/${item.product}/`}
                        style={{
                          display: 'block',
                          fontSize: 14.5,
                          fontWeight: 700,
                          color: '#0f172a',
                          textDecoration: 'none',
                          marginBottom: 3,
                        }}
                      >
                        {item.name}
                      </Link>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        {bt === 'standard' ? (
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#2874f0', background: '#eff6ff', padding: '1.5px 6px', borderRadius: 4 }}>
                            <CheckCircle2 size={10} className="me-1" />Assured
                          </span>
                        ) : bt === 'daily_needs' ? (
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#059669', background: '#ecfdf5', padding: '1.5px 6px', borderRadius: 4 }}>
                            <Zap size={10} className="me-1" />Fresh 60m
                          </span>
                        ) : (
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#e11d48', background: '#fff1f2', padding: '1.5px 6px', borderRadius: 4 }}>
                            <Flame size={10} className="me-1" />Hot Kitchen
                          </span>
                        )}
                        <span style={{ fontSize: 11, color: '#64748b' }}>₹{Number(item.price).toFixed(0)} / unit</span>
                      </div>

                      <div style={{ fontSize: 18, fontWeight: 900, color: '#0f172a', marginBottom: 4 }}>
                        ₹{(Number(item.price) * Number(item.qty)).toLocaleString('en-IN')}
                      </div>

                      <div style={{ fontSize: 11.5, color: '#0f172a', fontWeight: 600 }}>
                        <Clock size={12} className="me-1 text-success" />
                        {itemStore.deliveryEta} · {defaultAddr?.city || selectedArea}
                      </div>
                    </div>
                  </div>

                  {/* Save for later | Remove | Buy this now */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr',
                    borderTop: '1px solid #e2e8f0',
                    background: '#fafafa',
                  }}>
                    <button
                      type="button"
                      onClick={() => toggleSaveForLater(item.product)}
                      style={{
                        border: 'none',
                        borderRight: '1px solid #e2e8f0',
                        background: 'transparent',
                        padding: '10px 4px',
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: '#475569',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 4,
                        cursor: 'pointer',
                      }}
                    >
                      <Bookmark size={13} /> Save for later
                    </button>

                    <button
                      type="button"
                      onClick={() => dispatch(removeFromCart(item.product))}
                      style={{
                        border: 'none',
                        borderRight: '1px solid #e2e8f0',
                        background: 'transparent',
                        padding: '10px 4px',
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: '#475569',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 4,
                        cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={13} /> Remove
                    </button>

                    <button
                      type="button"
                      onClick={() => handleBuySingleNow(item)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: '10px 4px',
                        fontSize: 11.5,
                        fontWeight: 800,
                        color: '#2874f0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 4,
                        cursor: 'pointer',
                      }}
                    >
                      <Zap size={13} /> Buy this now
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* SAVED FOR LATER */}
        {savedItems.length > 0 && (
          <div className="mt-3 bg-white rounded-3 border p-3">
            <div className="fw-bold small text-muted mb-2">SAVED FOR LATER ({savedItems.length})</div>
            {savedItems.map(it => (
              <div key={it.product} className="d-flex align-items-center justify-content-between py-2 border-top">
                <span className="fw-bold small text-dark">{it.name} · ₹{Number(it.price).toFixed(0)}</span>
                <button type="button" onClick={() => toggleSaveForLater(it.product)} className="btn btn-sm btn-outline-primary fw-bold">
                  Move to Cart
                </button>
              </div>
            ))}
          </div>
        )}

        <div style={{ padding: '12px', textAlign: 'center', fontSize: 11.5, color: '#64748b' }}>
          <ShieldCheck size={15} className="me-1 text-success" />
          Safe and Secure Payments · 100% Authentic Products
        </div>
      </div>

      {/* FLIPKART-STYLE STICKY PLACE ORDER + 4-TAB BOTTOM BAR */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: '#ffffff',
        borderTop: '1px solid #cbd5e1',
        zIndex: 30,
        boxShadow: '0 -6px 20px rgba(15,23,42,0.08)',
      }}>
        {visibleItems.length > 0 && (
          <div style={{ maxWidth: 760, margin: '0 auto', padding: '9px 14px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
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
                borderRadius: 9,
                padding: '10px 26px',
                fontSize: 14.5,
                fontWeight: 900,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(255, 194, 0, 0.4)',
              }}
            >
              Place Order
            </button>
          </div>
        )}

        {/* 4-Tab Flipkart Bottom Nav: Home | Stores | Account | Cart */}
        <div style={{ maxWidth: 760, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', padding: '6px 0' }}>
          <Link to={`/home?business=${selectedStore}`} style={{ textDecoration: 'none', color: '#475569', display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 10.5, fontWeight: 700 }}>
            <Home size={18} />
            <span>Home</span>
          </Link>
          <Link to="/home?business=daily_needs" style={{ textDecoration: 'none', color: '#475569', display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 10.5, fontWeight: 700 }}>
            <LayoutGrid size={18} />
            <span>3 Stores</span>
          </Link>
          <Link to="/account" style={{ textDecoration: 'none', color: '#475569', display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 10.5, fontWeight: 700 }}>
            <User size={18} />
            <span>Account</span>
          </Link>
          <div style={{ color: '#2874f0', display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 10.5, fontWeight: 800, position: 'relative' }}>
            <div style={{ position: 'relative' }}>
              <ShoppingCart size={18} />
              {allCartBadge > 0 && (
                <span style={{ position: 'absolute', top: -5, right: -9, background: '#e11d48', color: '#fff', fontSize: 9, fontWeight: 900, padding: '0 4px', borderRadius: 999 }}>
                  {allCartBadge}
                </span>
              )}
            </div>
            <span>Cart</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CartPage
