import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import { addToCart, removeFromCart } from '../actions/cartActions'
import { getAllAddress } from '../actions/userActions'
import {
  ShoppingBag, Zap, Trash2, MapPin, ShieldCheck,
  CheckCircle2, Bookmark, Flame, Clock, ArrowLeft, Layers,
  ShoppingBasket, Utensils, Plus, Minus, Truck, ArrowRight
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
      subtitle: 'Singampunari & surrounding areas 630502',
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

  const totalQty = visibleItems.reduce((s, i) => s + Number(i.qty || 0), 0)
  const subtotal = visibleItems.reduce((s, i) => s + Number(i.price || 0) * Number(i.qty || 0), 0)

  const shopVerseCount = shopVerseItems.reduce((s, i) => s + Number(i.qty || 0), 0)
  const dnCount = dailyNeedsItems.reduce((s, i) => s + Number(i.qty || 0), 0)
  const nbCount = nightBiteItems.reduce((s, i) => s + Number(i.qty || 0), 0)
  const expressCount = dnCount + nbCount

  const activeAccent = cartTab === 'standard'
    ? '#2874f0'
    : expressSubFilter === 'nightbite'
    ? '#e23744'
    : '#0c831f'

  const activeGrad = cartTab === 'standard'
    ? 'linear-gradient(135deg, #0b132b 0%, #1d4ed8 55%, #2874f0 100%)'
    : expressSubFilter === 'nightbite'
    ? 'linear-gradient(135deg, #1f0409 0%, #9f1239 50%, #e23744 100%)'
    : 'linear-gradient(135deg, #022c22 0%, #065f46 52%, #0c831f 100%)'

  const expressSoftBg = expressSubFilter === 'nightbite' ? '#fff1f2' : '#ecfdf5'
  const expressBorder = expressSubFilter === 'nightbite' ? '#fecdd3' : '#a7f3d0'

  const freeThreshold = cartTab === 'standard' ? 499 : 199
  const remainingForFree = Math.max(0, freeThreshold - subtotal)
  const progressPct = Math.min(100, Math.round((subtotal / freeThreshold) * 100))

  const toggleSaveForLater = (prodId) => {
    const key = String(prodId)
    if (savedLaterIds.includes(key)) {
      setSavedLaterIds(savedLaterIds.filter(id => id !== key))
    } else {
      setSavedLaterIds([...savedLaterIds, key])
    }
  }

  const updateItemQty = (item, nextQty) => {
    const bt = item.business_type || 'standard'
    const maxStock = Math.max(1, Number(item.stock || 20))
    if (nextQty <= 0) {
      dispatch(removeFromCart(item.product, bt))
      return
    }
    if (nextQty > maxStock) {
      setAlert({ type: 'info', title: 'Max Stock Reached', message: `Only ${maxStock} units available.`, id: Date.now() })
      return
    }
    dispatch(addToCart({
      id: item.product,
      name: item.name,
      image: item.image || '',
      price: item.price,
      stock: item.stock,
      business_type: bt,
    }, nextQty))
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
        message: selectedLocation.warning || 'Delivery available only within Singampunari service area.',
        id: Date.now(),
      })
      return
    }

    if (cartTab === 'standard') {
      localStorage.setItem('sv_active_store', 'standard')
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
    ? 'ShopVerse Marketplace · 2-Day Delivery'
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
    <div className="sv-fade-up" style={{ background: '#f1f3f6', minHeight: '100vh', paddingBottom: 112, fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />
      <AddressPickerSheet
        open={addrSheetOpen}
        onClose={() => setAddrSheetOpen(false)}
        selectedLocation={selectedLocation}
        onSelectLocation={handleLocationPicked}
      />

      {/* STICKY TOP HEADER */}
      <header style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 20, boxShadow: '0 2px 10px rgba(15,23,42,0.04)' }}>
        <div style={{ maxWidth: 760, margin: '0 auto', padding: '12px 72px 12px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => history.push(backTarget)}
            className="sv-btn-press"
            style={{
              width: 34, height: 34, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc',
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#0f172a', flexShrink: 0,
            }}
            aria-label="Back to store"
          >
            <ArrowLeft size={18} />
          </button>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h1 style={{ fontSize: 16.5, fontWeight: 900, margin: 0, color: '#0f172a', lineHeight: 1.2 }}>
              My Cart {totalQty > 0 ? `(${totalQty})` : ''}
            </h1>
            <div style={{ fontSize: 11, color: activeAccent, fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {headerSubtitle}
            </div>
          </div>
          {visibleItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Clear all items in this cart?')) {
                  visibleItems.forEach(it => dispatch(removeFromCart(it.product, it.business_type || 'standard')))
                }
              }}
              className="sv-btn-press"
              style={{
                border: '1px solid #fecaca',
                background: '#fef2f2',
                color: '#dc2626',
                fontSize: 11,
                fontWeight: 800,
                padding: '5px 10px',
                borderRadius: 9,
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
        {/* 2 SEPARATE CART BUCKET TABS */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
          <button
            type="button"
            onClick={() => {
              setCartTab('standard')
              localStorage.setItem('sv_last_cart_tab', 'standard')
              localStorage.setItem('sv_active_store', 'standard')
              window.dispatchEvent(new Event('sv-store-changed'))
            }}
            className="sv-btn-press"
            style={{
              background: cartTab === 'standard' ? '#ffffff' : '#e2e8f0',
              border: cartTab === 'standard' ? '2px solid #2874f0' : '1px solid #cbd5e1',
              borderRadius: 14,
              padding: '10px 12px',
              textAlign: 'left',
              cursor: 'pointer',
              boxShadow: cartTab === 'standard' ? '0 4px 12px rgba(40,116,240,0.12)' : 'none',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <ShoppingBag size={17} color="#2874f0" />
              <span style={{ background: shopVerseCount > 0 ? '#2874f0' : '#94a3b8', color: '#fff', fontSize: 10.5, fontWeight: 900, padding: '1.5px 8px', borderRadius: 999 }}>
                {shopVerseCount}
              </span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 900, color: '#0f172a' }}>ShopVerse (24/7)</div>
            <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>2-Day Delivery · Separate Cart</div>
          </button>

          <button
            type="button"
            onClick={() => {
              setCartTab('express')
              localStorage.setItem('sv_last_cart_tab', 'express')
              const nextSt = expressSubFilter === 'nightbite' ? 'nightbite' : 'daily_needs'
              localStorage.setItem('sv_active_store', nextSt)
              window.dispatchEvent(new Event('sv-store-changed'))
            }}
            className="sv-btn-press"
            style={{
              background: cartTab === 'express' ? '#ffffff' : '#e2e8f0',
              border: cartTab === 'express' ? `2px solid ${activeAccent}` : '1px solid #cbd5e1',
              borderRadius: 14,
              padding: '10px 12px',
              textAlign: 'left',
              cursor: 'pointer',
              boxShadow: cartTab === 'express' ? '0 4px 12px rgba(5,150,105,0.12)' : 'none',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <Zap size={17} color={cartTab === 'express' ? activeAccent : '#0c831f'} />
              <span style={{ background: expressCount > 0 ? (cartTab === 'express' ? activeAccent : '#0c831f') : '#94a3b8', color: '#fff', fontSize: 10.5, fontWeight: 900, padding: '1.5px 8px', borderRadius: 999 }}>
                {expressCount}
              </span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 900, color: '#0f172a' }}>1-Hr Express Cart</div>
            <div style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>Daily Needs + NightBite</div>
          </button>
        </div>

        {/* DELIVERY LOCATION CARD */}
        <div style={{
          background: '#ffffff',
          border: selectedLocation?.deliverable === false ? '1.5px solid #f87171' : '1px solid #e2e8f0',
          borderRadius: 14,
          padding: '11px 13px',
          marginBottom: 12,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          boxShadow: '0 2px 8px rgba(15,23,42,0.03)',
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
                <span style={{ fontSize: 12.5, color: '#0f172a', fontWeight: 600 }}>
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
            className="sv-btn-press"
            style={{
              flexShrink: 0, border: '1px solid #cbd5e1', background: '#ffffff', color: '#2874f0',
              fontWeight: 800, fontSize: 12, padding: '6px 13px', borderRadius: 9, cursor: 'pointer',
            }}
          >
            Change
          </button>
        </div>

        {/* FREE DELIVERY PROGRESS BAR */}
        {visibleItems.length > 0 && (
          <div style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 14,
            padding: '10px 13px',
            marginBottom: 12,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 800, marginBottom: 6 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: remainingForFree === 0 ? '#059669' : '#0f172a' }}>
                <Truck size={14} color={remainingForFree === 0 ? '#059669' : activeAccent} />
                {remainingForFree === 0
                  ? 'Free Singampunari Doorstep Delivery Unlocked!'
                  : `Add ₹${remainingForFree.toFixed(0)} more for FREE Delivery`}
              </span>
              <span style={{ color: activeAccent }}>{progressPct}%</span>
            </div>
            <div style={{ height: 6, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
              <div style={{ width: `${progressPct}%`, height: '100%', background: remainingForFree === 0 ? '#10b981' : activeAccent, borderRadius: 999, transition: 'width 0.35s ease' }} />
            </div>
          </div>
        )}

        {/* STORE STRIP OR 1-HR EXPRESS FILTER PILLS */}
        {cartTab === 'standard' ? (
          <div style={{
            background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '10px 13px',
            marginBottom: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
          }}>
            <span style={{ fontSize: 12, color: '#0f172a' }}>
              <strong>ShopVerse 24/7</strong> · Assured 2-Day Doorstep Delivery
            </span>
            <Link
              to="/home?business=standard"
              style={{
                flexShrink: 0, border: '1px solid #bfdbfe', background: '#eff6ff', padding: '5px 12px', borderRadius: 8,
                fontWeight: 800, color: '#2874f0', textDecoration: 'none', fontSize: 11.5,
              }}
            >
              + Add More
            </Link>
          </div>
        ) : (
          <div style={{
            background: expressSoftBg,
            border: `1px solid ${expressBorder}`,
            borderRadius: 14,
            padding: '10px 12px',
            marginBottom: 12,
          }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: activeAccent, marginBottom: 7, display: 'flex', alignItems: 'center', gap: 5 }}>
              <Layers size={14} />
              <span>1-Hour Express Delivery Mode (Daily Needs & NightBite)</span>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { id: 'same_address', label: `Same Address (Both · ${expressCount})`, activeBg: '#0c831f' },
                { id: 'daily_needs', label: `Daily Needs Only (${dnCount})`, activeBg: '#0c831f' },
                { id: 'nightbite', label: `NightBite Only (${nbCount})`, activeBg: '#e23744' },
              ].map(opt => {
                const isSel = expressSubFilter === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setExpressSubFilter(opt.id)
                      if (opt.id === 'nightbite') {
                        localStorage.setItem('sv_active_store', 'nightbite')
                        window.dispatchEvent(new Event('sv-store-changed'))
                      }
                      if (opt.id === 'daily_needs') {
                        localStorage.setItem('sv_active_store', 'daily_needs')
                        window.dispatchEvent(new Event('sv-store-changed'))
                      }
                    }}
                    className="sv-btn-press"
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

        {/* CART ITEM CARDS OR EMPTY STATE */}
        {visibleItems.length === 0 ? (
          <div style={{ background: '#ffffff', borderRadius: 16, border: '1px solid #e2e8f0', padding: '36px 20px', textAlign: 'center', boxShadow: '0 4px 14px rgba(15,23,42,0.03)' }}>
            <h5 style={{ fontWeight: 900, color: '#0f172a', marginBottom: 6 }}>
              {cartTab === 'standard'
                ? 'Your ShopVerse cart is empty'
                : expressSubFilter === 'nightbite'
                ? 'Your NightBite cart is empty'
                : expressSubFilter === 'daily_needs'
                ? 'Your Daily Needs cart is empty'
                : 'Your 1-Hr Express cart is empty'}
            </h5>
            <p style={{ fontSize: 12.5, color: '#64748b', marginBottom: 16 }}>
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
                  display: 'inline-flex', alignItems: 'center', gap: 6, background: '#e23744', color: '#ffffff',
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
                  display: 'inline-flex', alignItems: 'center', gap: 6, background: '#0c831f', color: '#ffffff',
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
                    display: 'inline-flex', alignItems: 'center', gap: 5, background: '#0c831f', color: '#ffffff',
                    fontWeight: 800, fontSize: 12.5, padding: '9px 18px', borderRadius: 999, textDecoration: 'none',
                  }}
                >
                  <ShoppingBasket size={14} /> + Daily Needs
                </Link>
                <Link
                  to="/home?business=nightbite"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 5, background: '#e23744', color: '#ffffff',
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
              const itemAccent = bt === 'nightbite' ? '#e23744' : bt === 'daily_needs' ? '#0c831f' : '#2874f0'
              const qty = Number(item.qty || 1)
              return (
                <div
                  key={`${item.product}-${bt}`}
                  style={{
                    background: '#ffffff',
                    borderRadius: 16,
                    border: '1px solid #e2e8f0',
                    overflow: 'hidden',
                    boxShadow: '0 3px 12px rgba(15,23,42,0.04)',
                  }}
                >
                  <div style={{ padding: 13, display: 'flex', gap: 12 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                      <Link
                        to={`/product/${item.product}/`}
                        style={{
                          width: 82, height: 82, borderRadius: 12, overflow: 'hidden',
                          background: '#f8fafc', border: '1px solid #e2e8f0', display: 'block',
                        }}
                      >
                        <ProductArtwork product={item} />
                      </Link>

                      {/* MODERN TOUCH STEPPER (- 1 +) */}
                      <div style={{
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'space-between',
                        width: 86, height: 30, borderRadius: 8,
                        background: itemAccent, color: '#ffffff', padding: '0 7px',
                        boxShadow: '0 3px 10px rgba(15,23,42,0.14)',
                      }}>
                        <button
                          type="button"
                          onClick={() => updateItemQty(item, qty - 1)}
                          style={{ border: 'none', background: 'transparent', color: '#ffffff', padding: 0, display: 'flex', cursor: 'pointer' }}
                        >
                          <Minus size={13} />
                        </button>
                        <span style={{ fontSize: 12.5, fontWeight: 900 }}>{qty}</span>
                        <button
                          type="button"
                          onClick={() => updateItemQty(item, qty + 1)}
                          style={{ border: 'none', background: 'transparent', color: '#ffffff', padding: 0, display: 'flex', cursor: 'pointer' }}
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <Link
                        to={`/product/${item.product}/`}
                        style={{
                          display: 'block', fontSize: 15, fontWeight: 800, color: '#0f172a',
                          textDecoration: 'none', lineHeight: 1.3, marginBottom: 6,
                        }}
                      >
                        {item.name}
                      </Link>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 7, flexWrap: 'wrap' }}>
                        {bt === 'standard' ? (
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#2874f0', background: '#eff6ff', padding: '2px 7px', borderRadius: 5, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <CheckCircle2 size={11} /> Assured
                          </span>
                        ) : bt === 'daily_needs' ? (
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#0c831f', background: '#ecfdf5', padding: '2px 7px', borderRadius: 5, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Zap size={11} /> Daily Needs · 60m
                          </span>
                        ) : (
                          <span style={{ fontSize: 10.5, fontWeight: 800, color: '#e23744', background: '#fff1f2', padding: '2px 7px', borderRadius: 5, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Flame size={11} /> NightBite · 45m
                          </span>
                        )}
                        <span style={{ fontSize: 11.5, color: '#64748b', fontWeight: 600 }}>₹{Number(item.price).toFixed(0)} each</span>
                      </div>

                      <div style={{ fontSize: 18, fontWeight: 900, color: '#0f172a', marginBottom: 4 }}>
                        ₹{(Number(item.price) * qty).toLocaleString('en-IN')}
                      </div>

                      <div style={{ fontSize: 11.5, color: '#059669', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={12} />
                        <span>{itemStore.deliveryEta} · {defaultAddr?.city || 'Singampunari'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Save for later | Remove | Buy this now */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderTop: '1px solid #f1f5f9', background: '#fafafa' }}>
                    <button
                      type="button"
                      onClick={() => toggleSaveForLater(item.product)}
                      style={{
                        border: 'none', borderRight: '1px solid #e2e8f0', background: 'transparent', padding: '10px 4px',
                        fontSize: 11.5, fontWeight: 700, color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, cursor: 'pointer',
                      }}
                    >
                      <Bookmark size={13} /> Save later
                    </button>

                    <button
                      type="button"
                      onClick={() => dispatch(removeFromCart(item.product, bt))}
                      style={{
                        border: 'none', borderRight: '1px solid #e2e8f0', background: 'transparent', padding: '10px 4px',
                        fontSize: 11.5, fontWeight: 700, color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, cursor: 'pointer',
                      }}
                    >
                      <Trash2 size={13} /> Remove
                    </button>

                    <button
                      type="button"
                      onClick={() => handleBuySingleNow(item)}
                      style={{
                        border: 'none', background: 'transparent', padding: '10px 4px',
                        fontSize: 11.5, fontWeight: 800, color: itemAccent, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, cursor: 'pointer',
                      }}
                    >
                      <Zap size={13} /> Buy now
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* SAVED FOR LATER */}
        {savedItems.length > 0 && (
          <div style={{ marginTop: 14, background: '#ffffff', borderRadius: 14, border: '1px solid #e2e8f0', padding: '12px 14px' }}>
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
                    border: `1px solid ${activeAccent}`, background: '#ffffff', color: activeAccent,
                    fontSize: 11.5, fontWeight: 800, padding: '4px 10px', borderRadius: 7, cursor: 'pointer',
                  }}
                >
                  Move to Cart
                </button>
              </div>
            ))}
          </div>
        )}

        <div style={{ padding: '14px', textAlign: 'center', fontSize: 11.5, color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
          <ShieldCheck size={15} color="#059669" />
          <span>Safe and Secure Payments · 100% Authentic Singampunari Stores</span>
        </div>
      </main>

      {/* STICKY BOTTOM CHECKOUT BAR */}
      {visibleItems.length > 0 && (
        <div
          className="sv-cart-float"
          style={{
            position: 'fixed', bottom: 0, left: 0, right: 0, background: '#ffffff',
            borderTop: '1px solid #cbd5e1', padding: '10px 14px', zIndex: 30,
            boxShadow: '0 -6px 20px rgba(15,23,42,0.08)',
          }}
        >
          <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', lineHeight: 1.15 }}>
                ₹{subtotal.toLocaleString('en-IN')}
              </div>
              <div style={{ fontSize: 11, color: activeAccent, fontWeight: 800 }}>
                {totalQty} {totalQty === 1 ? 'item' : 'items'} · {cartTab === 'standard' ? '2-Day Delivery' : '1-Hr Express'}
              </div>
            </div>

            <button
              type="button"
              onClick={handlePlaceOrder}
              className="sv-btn-press"
              style={{
                background: activeGrad,
                color: '#ffffff',
                border: 'none',
                borderRadius: 12,
                padding: '12px 24px',
                fontSize: 14.5,
                fontWeight: 900,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 6px 16px rgba(15, 23, 42, 0.22)',
              }}
            >
              <span>Place Order</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default CartPage
