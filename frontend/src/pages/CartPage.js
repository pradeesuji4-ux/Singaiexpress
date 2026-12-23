import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import { addToCart, removeFromCart, clearCart } from '../actions/cartActions'
import { getAllAddress } from '../actions/userActions'
import {
  ShoppingBag, Zap, Trash2, MapPin, ShieldCheck,
  CheckCircle2, Bookmark, Flame, Clock, ArrowLeft, Layers, ShoppingBasket, Utensils
} from 'lucide-react'
import { STORE_CONFIGS, getStoreStatus } from '../utils/storeTiming'
import { checkSingampunariServiceability } from '../utils/singampunariRadius'
import { AuthAlertPopup } from '../utils/authAlert'
import { ProductArtwork } from '../components/ProductArtwork'
import AddressPickerSheet from '../components/AddressPickerSheet'
import './ProductsListPage.css'

function CartPage() {
  const dispatch = useDispatch()
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const allCartItems = useSelector(state => state.cartReducer?.cartItems || [])
  const { addresses } = useSelector(state => state.getAllAddressesOfUserReducer || {})

  const initialTab = (() => {
    const savedTab = localStorage.getItem('sv_last_cart_tab')
    if (savedTab === 'standard' || savedTab === 'express') return savedTab
    const saved = localStorage.getItem('sv_active_store') || 'standard'
    return saved === 'standard' ? 'standard' : 'express'
  })()

  const initialSubFilter = (() => {
    const saved = localStorage.getItem('sv_active_store') || 'daily_needs'
    if (saved === 'nightbite') return 'nightbite'
    if (saved === 'daily_needs') return 'daily_needs'
    return 'same_address'
  })()

  const [cartTab, setCartTab] = useState(initialTab)
  const [expressSubFilter, setExpressSubFilter] = useState(initialSubFilter)
  const [savedLaterIds, setSavedLaterIds] = useState([])
  const [addrSheetOpen, setAddrSheetOpen] = useState(false)
  const [alert, setAlert] = useState(null)

  const [selectedLocation, setSelectedLocation] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('sv_selected_loc_v1') || 'null')
      if (saved && saved.title) return saved
    } catch {}
    return {
      id: 'default-singampunari',
      tag: 'HOME',
      title: 'Singampunari Royal Mobiles, Singampunari',
      subtitle: 'Singampunari & surrounding areasSingampunari 630502',
      deliverable: true,
    }
  })

  useEffect(() => {
    if (userInfo?.token) {
      dispatch(getAllAddress())
    }
  }, [dispatch, userInfo])

  const defaultAddr = Array.isArray(addresses) && addresses.length > 0
    ? (addresses.find(a => a.is_default) || addresses[0])
    : null

  const shopVerseItems = allCartItems.filter(i => (i.business_type || 'standard') === 'standard')
  const dailyNeedsItems = allCartItems.filter(i => i.business_type === 'daily_needs')
  const nightBiteItems = allCartItems.filter(i => i.business_type === 'nightbite')
  const allExpressItems = [...dailyNeedsItems, ...nightBiteItems]

  const activePool = cartTab === 'standard'
    ? shopVerseItems
    : allExpressItems.filter(i => {
        if (expressSubFilter === 'same_address') return true
        return i.business_type === expressSubFilter
      })

  const visibleItems = activePool.filter(it => !savedLaterIds.includes(String(it.product)))
  const savedItems = activePool.filter(it => savedLaterIds.includes(String(it.product)))

  const subtotal = visibleItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0)
  const totalQty = visibleItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)

  const shopVerseCount = shopVerseItems.reduce((s, i) => s + Number(i.qty || 0), 0)
  const dnCount = dailyNeedsItems.reduce((s, i) => s + Number(i.qty || 0), 0)
  const nbCount = nightBiteItems.reduce((s, i) => s + Number(i.qty || 0), 0)
  const expressCount = dnCount + nbCount

  const expressAccent = expressSubFilter === 'nightbite' ? '#e11d48' : '#059669'
  const expressSoftBg = expressSubFilter === 'nightbite' ? '#fff1f2' : '#ecfdf5'
  const expressBorder = expressSubFilter === 'nightbite' ? '#fecdd3' : '#a7f3d0'

  const toggleSaveForLater = (prodId) => {
    const key = String(prodId)
    if (savedLaterIds.includes(key)) {
      setSavedLaterIds(savedLaterIds.filter(id => id !== key))
    } else {
      setSavedLaterIds([...savedLaterIds, key])
    }
  }

  const handleLocationPicked = (locObj) => {
    setSelectedLocation(locObj)
    localStorage.setItem('sv_selected_loc_v1', JSON.stringify(locObj))
    localStorage.setItem('sv_delivery_area', locObj.title)
    if (locObj.deliverable) {
      setAlert({ type: 'success', title: 'Delivery Address Updated', message: locObj.title, id: Date.now() })
    } else {
      setAlert({ type: 'error', title: 'Not Deliverable', message: locObj.warning, id: Date.now() })
    }
  }

  const handlePlaceOrder = () => {
    const locCheck = checkSingampunariServiceability({
      lat: selectedLocation?.lat,
      lng: selectedLocation?.lng,
      addressText: `${selectedLocation?.title || ''} ${selectedLocation?.subtitle || ''} ${defaultAddr?.city || ''} ${defaultAddr?.house_no || ''}`,
      pinCode: String(defaultAddr?.pin_code || ''),
    })
    if (!locCheck.deliverable || selectedLocation?.deliverable === false) {
      setAlert({
        type: 'error',
        title: 'Not Deliverable',
        message: selectedLocation.warning || 'Delivery available only within  of Singampunari Royal Mobiles.',
        id: Date.now(),
      })
      return
    }

    if (cartTab === 'standard') {
      localStorage.setItem('sv_active_store', 'standard'); window.dispatchEvent(new Event('sv-store-changed'))
      history.push('/checkout/cart/?business=standard')
      return
    }

    const hasDn = visibleItems.some(i => i.business_type === 'daily_needs')
    const hasNb = visibleItems.some(i => i.business_type === 'nightbite')

    if (hasDn && !getStoreStatus('daily_needs').isOpen) {
      if (hasNb && getStoreStatus('nightbite').isOpen) {
        setExpressSubFilter('nightbite')
        setAlert({ type: 'info', title: 'Daily Needs Just Closed', message: 'Switched to NightBite items so you can order right now!', id: Date.now() })
        return
      }
      setAlert({ type: 'error', title: 'Daily Needs Closed', message: `Opens: ${getStoreStatus('daily_needs').nextOpenLabel}`, id: Date.now() })
      return
    }
    if (hasNb && !getStoreStatus('nightbite').isOpen) {
      if (hasDn && getStoreStatus('daily_needs').isOpen) {
        setExpressSubFilter('daily_needs')
        setAlert({ type: 'info', title: 'NightBite Just Closed', message: 'Switched to Daily Needs items so you can order right now!', id: Date.now() })
        return
      }
      setAlert({ type: 'error', title: 'NightBite Closed', message: `Opens: ${getStoreStatus('nightbite').nextOpenLabel}`, id: Date.now() })
      return
    }

    const mode = (hasDn && hasNb) ? 'express_combo' : (hasDn ? 'daily_needs' : 'nightbite')
    localStorage.setItem('sv_active_store', hasNb && !hasDn ? 'nightbite' : 'daily_needs')
    history.push(`/checkout/cart/?business=${mode}`)
  }

  const handleBuySingleNow = (item) => {
    if (selectedLocation && selectedLocation.deliverable === false) {
      setAlert({ type: 'error', title: 'Not Deliverable', message: selectedLocation.warning, id: Date.now() })
      return
    }
    const bt = item.business_type || 'standard'
    const st = getStoreStatus(bt)
    if (!st.isOpen) {
      setAlert({ type: 'error', title: 'Store Closed', message: `Opens: ${st.nextOpenLabel}`, id: Date.now() })
      return
    }
    history.push(`/product/${item.product}/checkout/?quantity=${item.qty || 1}&business=${bt}`)
  }

  const backTarget = cartTab === 'standard'
    ? '/home?business=standard'
    : expressSubFilter === 'nightbite'
    ? '/home?business=nightbite'
    : '/home?business=daily_needs'

  const headerSubtitle = cartTab === 'standard'
    ? 'ShopVerse Marketplace (24/7 · Separate Cart)'
    : expressSubFilter === 'nightbite'
    ? 'NightBite Cravings · Hot 45m Delivery'
    : expressSubFilter === 'daily_needs'
    ? 'SingaiExpress Daily Needs · 60m Express'
    : '1-Hr Express Combo (Daily Needs + NightBite)'

  const deliveryName = defaultAddr ? `${defaultAddr.name}, ${defaultAddr.pin_code}` : `${userInfo?.username || 'Customer'}, 630502`
  const deliverySub = selectedLocation?.id !== 'default-singampunari'
    ? selectedLocation.title
    : (defaultAddr ? `${defaultAddr.house_no}, ${defaultAddr.city}` : selectedLocation.title)

  return (
    <div className="sv-page-enter" style={{ background: '#f1f3f6', minHeight: '100vh', paddingBottom: 110, fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />
      <AddressPickerSheet
        open={addrSheetOpen}
        onClose={() => setAddrSheetOpen(false)}
        selectedLocation={selectedLocation}
        onSelectLocation={handleLocationPicked}
      />

      {/* 1. CLEAN TOP HEADER */}
      <header style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: 760, margin: '0 auto', padding: '13px 72px 13px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => history.push(backTarget)}
            style={{
              width: 34, height: 34, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc',
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#0f172a', flexShrink: 0,
            }}
            aria-label="Back to store"
          >
            <ArrowLeft size={18} />
          </button>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h1 style={{ fontSize: 17, fontWeight: 800, margin: 0, color: '#0f172a', lineHeight: 1.2 }}>
              My Cart {totalQty > 0 ? `(${totalQty})` : ''}
            </h1>
            <div style={{ fontSize: 11, color: cartTab === 'standard' ? '#2874f0' : expressAccent, fontWeight: 700 }}>
              {headerSubtitle}
            </div>
          </div>
          {visibleItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Remove all old items from this cart?')) {
                  visibleItems.forEach(it => dispatch(removeFromCart(it.product, it.business_type || 'standard')))
                }
              }}
              style={{
                border: '1px solid #fecaca',
                background: '#fef2f2',
                color: '#dc2626',
                fontSize: 11,
                fontWeight: 800,
                padding: '4px 10px',
                borderRadius: 8,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              Clear All
            </button>
          )}
        </div>
      </header>

      <main style={{ maxWidth: 760, margin: '0 auto', padding: '12px' }}>
        {/* 2. TWO SEPARATE CART TABS */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
          <button
            type="button"
            onClick={() => {
              setCartTab('standard')
              localStorage.setItem('sv_last_cart_tab', 'standard')
              localStorage.setItem('sv_active_store', 'standard'); window.dispatchEvent(new Event('sv-store-changed'))
            }}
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
            onClick={() => {
              setCartTab('express')
              localStorage.setItem('sv_last_cart_tab', 'express')
              localStorage.setItem('sv_active_store', expressSubFilter === 'nightbite' ? 'nightbite' : 'daily_needs'); window.dispatchEvent(new Event('sv-store-changed'))
            }}
            style={{
              background: cartTab === 'express' ? '#ffffff' : '#e2e8f0',
              border: cartTab === 'express' ? `2px solid ${expressAccent}` : '1px solid #cbd5e1',
              borderRadius: 12,
              padding: '10px 12px',
              textAlign: 'left',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <Zap size={17} color={expressAccent} />
              <span style={{ background: expressCount > 0 ? expressAccent : '#94a3b8', color: '#fff', fontSize: 10.5, fontWeight: 800, padding: '1px 8px', borderRadius: 999 }}>
                {expressCount}
              </span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a' }}>1-Hr Express Cart</div>
            <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Daily Needs + NightBite (Same Addr)</div>
          </button>
        </div>

        {/* 3. DELIVERY LOCATION CARD (Opens Flipkart AddressPickerSheet directly on Change) */}
        <div style={{
          background: '#ffffff',
          border: selectedLocation?.deliverable === false ? '1.5px solid #f87171' : '1px solid #e2e8f0',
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
              width: 34, height: 34, borderRadius: 10,
              background: selectedLocation?.deliverable === false ? '#fef2f2' : '#eff6ff',
              color: selectedLocation?.deliverable === false ? '#dc2626' : '#2874f0',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1,
            }}>
              <MapPin size={17} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 2 }}>
                <span style={{ fontSize: 13, color: '#0f172a', fontWeight: 600 }}>
                  Deliver to: <strong>{deliveryName}</strong>
                </span>
                <span style={{
                  fontSize: 9.5, fontWeight: 800,
                  background: selectedLocation?.deliverable === false ? '#fee2e2' : '#f1f5f9',
                  color: selectedLocation?.deliverable === false ? '#dc2626' : '#475569',
                  padding: '2px 6px', borderRadius: 4,
                }}>
                  {selectedLocation?.deliverable === false ? 'Not Deliverable' : ((selectedLocation?.tag === '5 KM ZONE' ? 'HOME' : (selectedLocation?.tag || 'HOME')))}
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {deliverySub}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAddrSheetOpen(true)}
            style={{
              flexShrink: 0, border: '1px solid #cbd5e1', background: '#ffffff', color: '#2874f0',
              fontWeight: 800, fontSize: 12, padding: '6px 14px', borderRadius: 8, cursor: 'pointer',
            }}
          >
            Change
          </button>
        </div>

        {/* 4. STORE STRIP OR 1-HR EXPRESS FILTER PILLS */}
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
            background: expressSoftBg,
            border: `1px solid ${expressBorder}`,
            borderRadius: 12,
            padding: '10px 12px',
            marginBottom: 12,
          }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: expressAccent, marginBottom: 7, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Layers size={14} />
              <span>1-Hour Express Delivery Mode (Daily Needs & NightBite)</span>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { id: 'same_address', label: `Same Address (Both · ${expressCount})`, activeBg: '#059669' },
                { id: 'daily_needs', label: `Daily Needs Only (${dnCount})`, activeBg: '#059669' },
                { id: 'nightbite', label: `NightBite Only (${nbCount})`, activeBg: '#e11d48' },
              ].map(opt => {
                const isSel = expressSubFilter === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setExpressSubFilter(opt.id)
                      if (opt.id === 'nightbite') { localStorage.setItem('sv_active_store', 'nightbite'); window.dispatchEvent(new Event('sv-store-changed')); }
                      if (opt.id === 'daily_needs') { localStorage.setItem('sv_active_store', 'daily_needs'); window.dispatchEvent(new Event('sv-store-changed')); }
                    }}
                    style={{
                      border: isSel ? `1.5px solid ${opt.activeBg}` : '1px solid #cbd5e1',
                      background: isSel ? opt.activeBg : '#ffffff',
                      color: isSel ? '#ffffff' : '#0f172a',
                      fontSize: 11,
                      fontWeight: 800,
                      padding: '5px 11px',
                      borderRadius: 999,
                      cursor: 'pointer',
                    }}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* 5. CART ITEM CARDS OR CONTEXT-AWARE EMPTY STATE */}
        {visibleItems.length === 0 ? (
          <div style={{ background: '#ffffff', borderRadius: 14, border: '1px solid #e2e8f0', padding: '36px 20px', textAlign: 'center' }}>
            <h5 style={{ fontWeight: 800, color: '#0f172a', marginBottom: 6 }}>
              {cartTab === 'standard'
                ? 'Your ShopVerse cart is empty'
                : expressSubFilter === 'nightbite'
                ? 'Your NightBite cart is empty'
                : expressSubFilter === 'daily_needs'
                ? 'Your Daily Needs cart is empty'
                : 'Your 1-Hr Express cart is empty'}
            </h5>
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>
              {cartTab === 'standard'
                ? 'Add items from ShopVerse 24/7 Marketplace.'
                : expressSubFilter === 'nightbite'
                ? 'Order hot burgers, mint mojitos & sandwiches delivered in 45 mins.'
                : expressSubFilter === 'daily_needs'
                ? 'Order fresh milk, eggs, bread & groceries delivered in 60 mins.'
                : 'Add items from Daily Needs or NightBite for 1-hour delivery.'}
            </p>

            {cartTab === 'standard' ? (
              <Link
                to="/home?business=standard"
                style={{
                  display: 'inline-block', background: '#2874f0', color: '#ffffff',
                  fontWeight: 800, fontSize: 13, padding: '10px 24px', borderRadius: 999, textDecoration: 'none',
                }}
              >
                Shop ShopVerse →
              </Link>
            ) : expressSubFilter === 'nightbite' ? (
              <Link
                to="/home?business=nightbite"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6, background: '#e11d48', color: '#ffffff',
                  fontWeight: 800, fontSize: 13, padding: '10px 24px', borderRadius: 999, textDecoration: 'none',
                }}
              >
                <Utensils size={15} />
                <span>Browse NightBite Menu →</span>
              </Link>
            ) : expressSubFilter === 'daily_needs' ? (
              <Link
                to="/home?business=daily_needs"
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6, background: '#059669', color: '#ffffff',
                  fontWeight: 800, fontSize: 13, padding: '10px 24px', borderRadius: 999, textDecoration: 'none',
                }}
              >
                <ShoppingBasket size={15} />
                <span>Browse Daily Needs →</span>
              </Link>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Link
                  to="/home?business=daily_needs"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5, background: '#059669', color: '#ffffff',
                    fontWeight: 800, fontSize: 12.5, padding: '9px 18px', borderRadius: 999, textDecoration: 'none',
                  }}
                >
                  <ShoppingBasket size={14} /> + Daily Needs
                </Link>
                <Link
                  to="/home?business=nightbite"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5, background: '#e11d48', color: '#ffffff',
                    fontWeight: 800, fontSize: 12.5, padding: '9px 18px', borderRadius: 999, textDecoration: 'none',
                  }}
                >
                  <Utensils size={14} /> + NightBite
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
                        <span>{itemStore.deliveryEta} · {defaultAddr?.city || 'Singampunari'}</span>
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
                      onClick={() => dispatch(removeFromCart(item.product, bt))}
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
              <div style={{ fontSize: 11, color: cartTab === 'standard' ? '#2874f0' : expressAccent, fontWeight: 700 }}>
                {totalQty} {totalQty === 1 ? 'item' : 'items'} · {cartTab === 'standard' ? 'ShopVerse (2 Days)' : '1-Hr Express Delivery'}
              </div>
            </div>

            <button
              type="button"
              onClick={handlePlaceOrder}
              style={{
                background: cartTab === 'standard' ? '#ffc200' : expressAccent, color: cartTab === 'standard' ? '#0f172a' : '#ffffff', border: 'none', borderRadius: 12,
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
