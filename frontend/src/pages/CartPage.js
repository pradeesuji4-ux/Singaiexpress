import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import { addToCart, removeFromCart } from '../actions/cartActions'
import { ShoppingBag, ShoppingBasket, Utensils, Trash2, ArrowRight, Clock } from 'lucide-react'
import { STORE_CONFIGS, getStoreStatus } from '../utils/storeTiming'
import { AuthAlertPopup } from '../utils/authAlert'

function CartPage() {
  const dispatch = useDispatch()
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const allCartItems = useSelector(state => state.cartReducer?.cartItems || [])
  const [selectedStore, setSelectedStore] = useState(localStorage.getItem('sv_active_store') || 'standard')
  const [alert, setAlert] = useState(null)

  const storeItems = allCartItems.filter(item => (item.business_type || 'standard') === selectedStore)
  const storeCfg = STORE_CONFIGS[selectedStore] || STORE_CONFIGS.standard
  const storeStatus = getStoreStatus(selectedStore, userInfo)

  useEffect(() => {
    if (storeItems.length === 0 && allCartItems.length > 0) setSelectedStore(allCartItems[0].business_type || 'standard')
  }, [allCartItems, storeItems.length])

  const subtotal = storeItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0)
  const totalQty = storeItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)

  const handleCheckout = () => {
    if (!storeStatus.isOpen) {
      setAlert({ type: 'error', title: `${storeCfg.name} Closed`, message: `Open during ${storeCfg.hoursText}.`, id: Date.now() })
      return
    }
    localStorage.setItem('sv_active_store', selectedStore)
    dispatch({ type: 'CART_SET_STORE', payload: selectedStore })
    history.push(`/checkout/cart/?business=${selectedStore}`)
  }

  const tabs = [
    { id: 'standard', label: 'ShopVerse', eta: '2 Days', icon: ShoppingBag, color: '#4f46e5' },
    { id: 'daily_needs', label: 'SingaiExpress', eta: '1 Hour', icon: ShoppingBasket, color: '#059669' },
    { id: 'nightbite', label: 'NightBite', eta: '1 Hour', icon: Utensils, color: '#e11d48' },
  ]

  return (
    <div className="container pb-5" style={{ maxWidth: 820 }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div><h3 className="fw-bold mb-0">My Store Carts</h3><small className="text-muted">Separate carts & delivery times per store</small></div>
        <Link to="/stores/" className="btn btn-sm btn-outline-primary fw-bold">Switch Store</Link>
      </div>

      <div className="row g-2 mb-3">
        {tabs.map(t => {
          const Icon = t.icon
          const count = allCartItems.filter(i => (i.business_type || 'standard') === t.id).reduce((s, i) => s + Number(i.qty || 0), 0)
          const active = selectedStore === t.id
          return (
            <div className="col-4" key={t.id}>
              <button type="button" onClick={() => setSelectedStore(t.id)} className="w-100 p-2 p-md-3 rounded-4 border text-start" style={{ background: active ? '#fff' : '#f8fafc', borderColor: active ? t.color : '#e2e8f0', borderWidth: active ? 2 : 1 }}>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <Icon size={18} style={{ color: t.color }} />
                  <span className="badge rounded-pill" style={{ background: count > 0 ? t.color : '#cbd5e1', color: '#fff' }}>{count}</span>
                </div>
                <strong className="d-block text-dark" style={{ fontSize: 13 }}>{t.label}</strong>
                <small className="text-muted d-block" style={{ fontSize: 11 }}>{t.eta} Delivery</small>
              </button>
            </div>
          )
        })}
      </div>

      <div className="p-3 rounded-4 mb-3 d-flex justify-content-between align-items-center border" style={{ background: '#f0fdf4', borderColor: '#bbf7d0' }}>
        <span className="text-success fw-bold small"><Clock size={16} className="me-1" />{storeCfg.name} · {storeCfg.deliveryEta}</span>
        <span className="badge bg-white text-dark border">{storeStatus.statusLabel}</span>
      </div>

      {storeItems.length === 0 ? (
        <div className="bg-white rounded-4 border p-5 text-center shadow-sm">
          <h5 className="fw-bold mb-2">Your {storeCfg.name} cart is empty</h5>
          <p className="text-muted mb-3">Browse items with {storeCfg.deliveryEta}.</p>
          <Link to={`/home?business=${selectedStore}`} className="btn btn-primary fw-bold px-4 rounded-pill">Open {storeCfg.shortName}</Link>
        </div>
      ) : (
        <div className="bg-white rounded-4 border p-3 p-md-4 shadow-sm">
          <div className="d-flex flex-column gap-3 mb-4">
            {storeItems.map(item => (
              <div key={item.product} className="d-flex align-items-center justify-content-between gap-2 pb-3 border-bottom">
                <div style={{ minWidth: 0 }}>
                  <Link to={`/product/${item.product}/`} className="fw-bold text-dark text-decoration-none d-block text-truncate">{item.name}</Link>
                  <small className="text-muted">₹{Number(item.price).toFixed(2)} · {storeCfg.deliveryEta}</small>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <select className="form-select form-select-sm fw-bold" style={{ width: 65 }} value={item.qty} onChange={e => dispatch(addToCart({ id: item.product, name: item.name, image: item.image, price: item.price, stock: item.stock, business_type: selectedStore }, Number(e.target.value)))}>
                    {[...Array(Math.min(Number(item.stock || 10), 10)).keys()].map(x => <option key={x + 1} value={x + 1}>{x + 1}</option>)}
                  </select>
                  <button type="button" onClick={() => dispatch(removeFromCart(item.product))} className="btn btn-sm btn-outline-danger"><Trash2 size={15} /></button>
                </div>
              </div>
            ))}
          </div>
          <div className="d-flex justify-content-between align-items-center">
            <div><small className="text-muted d-block">Subtotal ({totalQty} items)</small><h4 className="fw-bold mb-0 text-primary">₹{subtotal.toFixed(2)}</h4></div>
            <button type="button" onClick={handleCheckout} className="btn btn-success fw-bold px-4 py-2 rounded-pill d-flex align-items-center gap-2"><span>Checkout</span><ArrowRight size={18} /></button>
          </div>
        </div>
      )}
    </div>
  )
}
export default CartPage
