import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import { addToCart, removeFromCart } from '../actions/cartActions'
import { getAllAddress } from '../actions/userActions'
import {
  ShoppingBag, Zap, Trash2, MapPin, ShieldCheck,
  CheckCircle2, Bookmark, Flame, Clock, ArrowLeft, Layers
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

  const initialTab = (() => {
    const saved = localStorage.getItem('sv_active_store') || 'standard'
    return saved === 'standard' ? 'standard' : 'express'
  })()

  // Two clean cart modes:
  // 1) 'standard' -> ShopVerse (24/7, 2 Days) ALWAYS separate
  // 2) 'express'  -> Daily Needs + NightBite (1 Hr Express, combined for SAME address)
  const [cartTab, setCartTab] = useState(initialTab)
  const [expressSubFilter, setExpressSubFilter] = useState('same_address') // 'same_address' | 'daily_needs' | 'nightbite'
  const [savedLaterIds, setSavedLaterIds] = useState([])
  const [alert, setAlert] = useState(null)

  const availableAreas = getDeliveryAreas()
  const selectedArea = (() => {
    const saved = localStorage.getItem('sv_delivery_area')
    return (saved && availableAreas.includes(saved)) ? saved : availableAreas[0]
  })()

  useEffect(() => {
    if (userInfo?.token) {
      dispatch(getAllAddress())
    }
  }, [dispatch, userInfo])

  const defaultAddr = Array.isArray(addresses) && addresses.length > 0
    ? (addresses.find(a => a.is_default) || addresses[0])
    : null

  const shopVerseItems = allCartItems.filter(i => (i.business_type || 'standard') === 'standard')
  const allExpressItems = allCartItems.filter(i => i.business_type === 'daily_needs' || i.business_type === 'nightbite')

  const activePool = cartTab === 'standard'
    ? shopVerseItems
    : allExpressItems.filter(i => {
        if (expressSubFilter === 'same_address') return true
        return i.business_type === expressSubFilter
      })

  const visibleItems = activePool.filter(it => !savedLaterIds.includes(String(it.product)))
  const savedItems = activePool.filter(it => savedLaterIds.includes(String(it.product)))

  useEffect(() => {
    if (shopVerseItems.length === 0 && allExpressItems.length > 0 && cartTab === 'standard') {
      setCartTab('express')
    }
  }, [shopVerseItems.length, allExpressItems.length, cartTab])

  const subtotal = visibleItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0)
  const totalQty = visibleItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)

  const shopVerseCount = shopVerseItems.reduce((s, i) => s + Number(i.qty || 0), 0)
  const expressCount = allExpressItems.reduce((s, i) => s + Number(i.qty || 0), 0)

  const toggleSaveForLater = (prodId) => {
    const key = String(prodId)
    if (savedLaterIds.includes(key)) {
      setSavedLaterIds(savedLaterIds.filter(id => id !== key))
    } else {
      setSavedLaterIds([...savedLaterIds, key])
    }
  }

  const handlePlaceOrder = () => {
    if (cartTab === 'standard') {
      localStorage.setItem('sv_active_store', 'standard')
      history.push('/checkout/cart/?business=standard')
      return
    }

    // Express 1-Hr Cart validation
    const hasDn = visibleItems.some(i => i.business_type === 'daily_needs')
    const hasNb = visibleItems.some(i => i.business_type === 'nightbite')

    if (hasDn && !getStoreStatus('daily_needs').isOpen) {
      setAlert({ type: 'error', title: 'Daily Needs Closed', message: `Opens: ${getStoreStatus('daily_needs').nextOpenLabel}`, id: Date.now() })
      return
    }
    if (hasNb && !getStoreStatus('nightbite').isOpen) {
      setAlert({ type: 'error', title: 'NightBite Closed', message: `Opens: ${getStoreStatus('nightbite').nextOpenLabel}`, id: Date.now() })
      return
    }

    const mode = (hasDn && hasNb) ? 'express_combo' : (hasDn ? 'daily_needs' : 'nightbite')
    localStorage.setItem('sv_active_store', hasDn ? 'daily_needs' : 'nightbite')
    history.push(`/checkout/cart/?business=${mode}`)
  }

  const handleBuySingleNow = (item) => {
    const bt = item.business_type || 'standard'
    const st = getStoreStatus(bt)
    if (!st.isOpen) {
      setAlert({ type: 'error', title: 'Store Closed', message: `Opens: ${st.nextOpenLabel}`, id: Date.now() })
      return
    }
    history.push(`/checkout/${item.product}/?quantity=${item.qty || 1}`)
  }

  return (
    <div style={{ background: '#f1f3f6', minHeight: '100vh', paddingBottom: 92, fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* 1. CLEAN TOP HEADER */}
      <header style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: 760, margin: '0 auto', padding: '13px 76px 13px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => history.push(cartTab === 'standard' ? '/home?business=standard' : expressSubFilter === 'nightbite' ? '/home?business=nightbite' : '/home?business=daily_needs')}
            style={{
              width: 34, height: 34, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc',
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#0f172a', flexShrink: 0,
            }}
            aria-label="Back to store"
          >
            <ArrowLeft size={18} />
          </button>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: '#0f172a', lineHeight: 1.2 }}>
              My Cart {totalQty > 0 ? `(${totalQty})` : ''}
            </h1>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>
              {cartTab === 'standard' ? 'ShopVerse Marketplace (Separate Cart)' : '1-Hr Express (Daily Needs + NightBite)'}
            </div>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 760, margin: '0 auto', padding: '12px' }}>
        {/* 2. TWO SEPARATE CART TABS: [ShopVerse 24/7] vs [1-Hr Express (Daily Needs + NightBite)] */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
          <button
            type="button"
            onClick={() => setCartTab('standard')}
            style={{
              background: cartTab === 'standard' ? '#ffffff' : '#e2e8f0',
              border: cartTab === 'standard' ? '2px solid #2874f0' : '1px solid #cbd5e1',
              borderRadius: 12,
              padding: '10px 12px',
              textAlign: 'left',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <ShoppingBag size={17} color="#2874f0" />
              <span style={{ background: shopVerseCount > 0 ? '#2874f0' : '#94a3b8', color: '#fff', fontSize: 10.5, fontWeight: 800, padding: '1px 8px', borderRadius: 999 }}>
                {shopVerseCount}
              </span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>ShopVerse (24/7)</div>
            <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>2-Day Delivery · Always Separate</div>
          </button>

          <button
            type="button"
            onClick={() => setCartTab('express')}
            style={{
              background: cartTab === 'express' ? '#ffffff' : '#e2e8f0',
              border: cartTab === 'express' ? '2px solid #059669' : '1px solid #cbd5e1',
              borderRadius: 12,
              padding: '10px 12px',
              textAlign: 'left',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <Zap size={17} color="#059669" />
              <span style={{ background: expressCount > 0 ? '#059669' : '#94a3b8', color: '#fff', fontSize: 10.5, fontWeight: 800, padding: '1px 8px', borderRadius: 999 }}>
                {expressCount}
              </span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>1-Hr Express Cart</div>
            <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Daily Needs + NightBite (Same Addr)</div>
          </button>
        </div>

        {/* 3. DELIVERY LOCATION CARD */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          padding: '12px 14px',
          marginBottom: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          boxShadow: '0 2px 6px rgba(15,23,42,0.03)',
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minWidth: 0, flex: 1 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 10, background: '#eff6ff', color: '#2874f0',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1,
            }}>
              <MapPin size={17} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 2 }}>
                <span style={{ fontSize: 13, color: '#0f172a', fontWeight: 600 }}>
                  Deliver to: <strong>{defaultAddr ? `${defaultAddr.name}, ${defaultAddr.pin_code}` : `${userInfo?.username || 'Customer'}, 630502`}</strong>
                </span>
                <span style={{ fontSize: 9.5, fontWeight: 800, background: '#f1f5f9', color: '#475569', padding: '2px 6px', borderRadius: 4 }}>
                  HOME
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {defaultAddr
                  ? `${defaultAddr.house_no}${defaultAddr.landmark ? `, ${defaultAddr.landmark}` : ''}, ${defaultAddr.city || selectedArea}`
                  : `${selectedArea}, Singampunari`}
              </div>
            </div>
          </div>

          <Link
            to="/all-addresses/"
            style={{
              flexShrink: 0, border: '1px solid #cbd5e1', background: '#ffffff', color: '#2874f0',
              fontWeight: 800, fontSize: 12, padding: '6px 14px', borderRadius: 8, textDecoration: 'none',
            }}
          >
            Change
          </Link>
        </div>

        {/* 4. STORE STRIP OR SAME-ADDRESS / DIFFERENT-ADDRESS EXPRESS SELECTOR */}
        {cartTab === 'standard' ? (
          <div style={{
            background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '10px 14px',
            marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
          }}>
            <span style={{ fontSize: 12, color: '#0f172a' }}>
              <strong>ShopVerse 24/7</strong> · Assured 2-Day Doorstep Delivery
            </span>
            <Link
              to="/home?business=standard"
              style={{
                flexShrink: 0, border: '1px solid #cbd5e1', padding: '4px 12px', borderRadius: 7,
                fontWeight: 800, color: '#2874f0', textDecoration: 'none', fontSize: 11.5,
              }}
            >
              + Add
            </Link>
          </div>
        ) : (
          <div style={{
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            borderRadius: 12,
            padding: '10px 12px',
            marginBottom: 12,
          }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#065f46', marginBottom: 7, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Layers size={14} />
              <span>1-Hour Express Delivery Mode (Daily Needs & NightBite)</span>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { id: 'same_address', label: 'Same Address (Combine Both)' },
                { id: 'daily_needs', label: 'Daily Needs Only' },
                { id: 'nightbite', label: 'NightBite Only' },
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setExpressSubFilter(opt.id)}
                  style={{
                    border: expressSubFilter === opt.id ? '1.5px solid #059669' : '1px solid #cbd5e1',
                    background: expressSubFilter === opt.id ? '#059669' : '#ffffff',
                    color: expressSubFilter === opt.id ? '#ffffff' : '#0f172a',
                    fontSize: 11,
                    fontWeight: 800,
                    padding: '4px 10px',
                    borderRadius: 999,
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 5. CART ITEM CARDS */}
        {visibleItems.length === 0 ? (
          <div style={{ background: '#ffffff', borderRadius: 14, border: '1px solid #e2e8f0', padding: '40px 20px', textAlign: 'center' }}>
            <h5 style={{ fontWeight: 800, color: '#0f172a', marginBottom: 6 }}>
              {cartTab === 'standard' ? 'Your ShopVerse cart is empty' : 'Your 1-Hr Express cart is empty'}
            </h5>
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>
              {cartTab === 'standard'
                ? 'Add items from ShopVerse 24/7 Marketplace.'
                : 'Add items from Daily Needs or NightBite for 1-hour delivery.'}
            </p>
            {cartTab === 'standard' ? (
              <Link
                to="/home?business=standard"
                style={{
                  display: 'inline-block',
                  background: '#2874f0',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: 13,
                  padding: '10px 24px',
                  borderRadius: 999,
                  textDecoration: 'none',
                }}
              >
                Shop ShopVerse
              </Link>
            ) : expressSubFilter === 'nightbite' ? (
              <Link
                to="/home?business=nightbite"
                style={{
                  display: 'inline-block',
                  background: '#e11d48',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: 13,
                  padding: '10px 24px',
                  borderRadius: 999,
                  textDecoration: 'none',
                }}
              >
                Browse NightBite Menu →
              </Link>
            ) : expressSubFilter === 'daily_needs' ? (
              <Link
                to="/home?business=daily_needs"
                style={{
                  display: 'inline-block',
                  background: '#059669',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: 13,
                  padding: '10px 24px',
                  borderRadius: 999,
                  textDecoration: 'none',
                }}
              >
                Browse Daily Needs →
              </Link>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Link
                  to="/home?business=daily_needs"
                  style={{
                    display: 'inline-block',
                    background: '#059669',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: 12.5,
                    padding: '9px 18px',
                    borderRadius: 999,
                    textDecoration: 'none',
                  }}
                >
                  + Daily Needs
                </Link>
                <Link
                  to="/home?business=nightbite"
                  style={{
                    display: 'inline-block',
                    background: '#e11d48',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: 12.5,
                    padding: '9px 18px',
                    borderRadius: 999,
                    textDecoration: 'none',
                  }}
                >
                  + NightBite
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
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
                  <div style={{ padding: '14px', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                    <div style={{ width: 84, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ width: 84, height: 84, borderRadius: 10, overflow: 'hidden', border: '1px solid #e2e8f0', background: '#f8fafc' }}>
                        <ProductArtwork product={item} />
                      </div>
                      <select
                        value={item.qty}
                        onChange={(e) => dispatch(addToCart({
                          id: item.product, name: item.name, image: item.image,
                          price: item.price, stock: item.stock, business_type: bt,
                        }, Number(e.target.value)))}
                        style={{
                          width: 84, padding: '5px 6px', borderRadius: 6, border: '1px solid #cbd5e1',
                          fontSize: 12, fontWeight: 800, color: '#0f172a', background: '#f8fafc', textAlign: 'center',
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
                          display: 'block', fontSize: 15, fontWeight: 700, color: '#0f172a',
                          textDecoration: 'none', lineHeight: 1.3, marginBottom: 6,
                        }}
                      >
                        {item.name}
                      </Link>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        {bt === 'standard' ? (
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#2874f0', background: '#eff6ff', padding: '2px 7px', borderRadius: 4, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <CheckCircle2 size={11} /> Assured
                          </span>
                        ) : bt === 'daily_needs' ? (
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#059669', background: '#ecfdf5', padding: '2px 7px', borderRadius: 4, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Zap size={11} /> Daily Needs · 60m
                          </span>
                        ) : (
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#e11d48', background: '#fff1f2', padding: '2px 7px', borderRadius: 4, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Flame size={11} /> NightBite · 45m
                          </span>
                        )}
                        <span style={{ fontSize: 11.5, color: '#64748b' }}>₹{Number(item.price).toFixed(0)} each</span>
                      </div>

                      <div style={{ fontSize: 18, fontWeight: 900, color: '#0f172a', marginBottom: 5 }}>
                        ₹{(Number(item.price) * Number(item.qty)).toLocaleString('en-IN')}
                      </div>

                      <div style={{ fontSize: 12, color: '#059669', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={13} />
                        <span>{itemStore.deliveryEta} · {defaultAddr?.city || selectedArea}</span>
                      </div>
                    </div>
                  </div>

                  {/* Save for later | Remove | Buy this now */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderTop: '1px solid #e2e8f0', background: '#fafafa' }}>
                    <button
                      type="button"
                      onClick={() => toggleSaveForLater(item.product)}
                      style={{
                        border: 'none', borderRight: '1px solid #e2e8f0', background: 'transparent', padding: '11px 4px',
                        fontSize: 12, fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, cursor: 'pointer',
                      }}
                    >
                      <Bookmark size={13} /> Save for later
                    </button>

                    <button
                      type="button"
                      onClick={() => dispatch(removeFromCart(item.product))}
                      style={{
                        border: 'none', borderRight: '1px solid #e2e8f0', background: 'transparent', padding: '11px 4px',
                        fontSize: 12, fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={13} /> Remove
                    </button>

                    <button
                      type="button"
                      onClick={() => handleBuySingleNow(item)}
                      style={{
                        border: 'none', background: 'transparent', padding: '11px 4px',
                        fontSize: 12, fontWeight: 800, color: '#2874f0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, cursor: 'pointer',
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
          <div style={{ marginTop: 14, background: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0', padding: '12px 14px' }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#64748b', marginBottom: 8 }}>
              SAVED FOR LATER ({savedItems.length})
            </div>
            {savedItems.map(it => (
              <div key={it.product} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderTop: '1px solid #f1f5f9' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                  {it.name} · ₹{Number(it.price).toFixed(0)}
                </span>
                <button
                  type="button"
                  onClick={() => toggleSaveForLater(it.product)}
                  style={{
                    border: '1px solid #2874f0', background: '#ffffff', color: '#2874f0',
                    fontSize: 11.5, fontWeight: 800, padding: '4px 10px', borderRadius: 6, cursor: 'pointer',
                  }}
                >
                  Move to Cart
                </button>
              </div>
            ))}
          </div>
        )}

        <div style={{ padding: '14px', textAlign: 'center', fontSize: 11.5, color: '#64748b' }}>
          <ShieldCheck size={15} className="me-1 text-success" />
          Safe and Secure Payments · 100% Authentic Products
        </div>
      </main>

      {/* CLEAN STICKY BOTTOM PLACE ORDER BAR */}
      {visibleItems.length > 0 && (
        <div style={{
          position: 'fixed', bottom: 0, left: 0, right: 0, background: '#ffffff',
          borderTop: '1px solid #cbd5e1', padding: '10px 16px', zIndex: 30,
          boxShadow: '0 -4px 16px rgba(15,23,42,0.08)',
        }}>
          <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 19, fontWeight: 900, color: '#0f172a', lineHeight: 1.15 }}>
                ₹{subtotal.toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: 11, color: cartTab === 'standard' ? '#2874f0' : '#059669', fontWeight: 700 }}>
                {totalQty} {totalQty === 1 ? 'item' : 'items'} · {cartTab === 'standard' ? 'ShopVerse (2 Days)' : '1-Hr Express Delivery'}
              </div>
            </div>

            <button
              type="button"
              onClick={handlePlaceOrder}
              style={{
                background: '#ffc200', color: '#0f172a', border: 'none', borderRadius: 9,
                padding: '11px 28px', fontSize: 15, fontWeight: 900, cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(255, 194, 0, 0.35)',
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
