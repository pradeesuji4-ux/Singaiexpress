import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import {
  Crown, Users, ShieldCheck, Package, ShoppingCart, CreditCard,
  Settings, BarChart3, Server, ChevronRight, Phone, MessageCircle,
  CheckCircle, Truck, XCircle, Search, RefreshCw, Store, MapPin,
  Tag, Clock, Megaphone, Calculator
} from 'lucide-react'
import { AuthAlertPopup } from '../utils/authAlert'
import { compressImageFile } from '../utils/imageCompress'
import { getStoreConfigs, saveStoreConfig, formatHour12 } from '../utils/storeTiming'
import { getStoreOffers, saveStoreOffer } from '../utils/storeOffers'
import { getDeliveryAreas, saveDeliveryAreas } from '../utils/deliveryAreas'
import { getPaymentSettings, savePaymentSettings } from '../utils/paymentSettings'
import { SINGAMPUNARI_CENTER, getDeliveryRadiusKm, setDeliveryRadiusKm } from '../utils/singampunariRadius'

const getApiBase = () => {
  if (process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL.replace(/\/$/, '')
  const host = ['singaiexpress', 'onrender', 'com'].join('.')
  return ['https', host].join('://')
}

const MODULES = [
  { id: 'orders', title: 'Order Management', desc: 'Live orders, dispatch & bills', icon: ShoppingCart, color: '#f59e0b' },
  { id: 'products', title: 'Product Management', desc: 'Add, price, photo & stock', icon: Package, color: '#2563eb' },
  { id: 'timings', title: 'Store Timing Control', desc: 'Open/Close all 3 stores live', icon: Clock, color: '#10b981' },
  { id: 'offers', title: 'Offers & Banners', desc: 'Edit store promos & deals', icon: Tag, color: '#ec4899' },
  { id: 'zones', title: 'Delivery Zones & KM', desc: 'Singampunari radius & villages', icon: MapPin, color: '#0ea5e9' },
  { id: 'payments', title: 'Payment Management', desc: 'UPI ID, COD, ledger & refunds', icon: CreditCard, color: '#14b8a6' },
  { id: 'users', title: 'User Management', desc: 'Create, edit, block & delete', icon: Users, color: '#8b5cf6' },
  { id: 'roles', title: 'Role & Permissions', desc: 'Assign staff & store admins', icon: ShieldCheck, color: '#6366f1' },
  { id: 'analytics', title: 'Reports & Analytics', desc: 'Store-wise & daily revenue', icon: BarChart3, color: '#f43f5e' },
  { id: 'broadcast', title: 'Site Notice & Support', desc: 'Top banner alert & WhatsApp', icon: Megaphone, color: '#d97706' },
  { id: 'profit', title: 'Cost & Profit Sheet', desc: 'Product margin & cost tracker', icon: Calculator, color: '#059669' },
  { id: 'system', title: 'System Management', desc: 'API health, sound & cache', icon: Server, color: '#475569' },
]

function SuperAdminDashboardPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeMod, setActiveMod] = useState('orders')
  const [alert, setAlert] = useState(null)

  // Filters
  const [orderFilter, setOrderFilter] = useState('all')
  const [productSearch, setProductSearch] = useState('')
  const [productStoreFilter, setProductStoreFilter] = useState('all')
  const [userSearch, setUserSearch] = useState('')

  // User & Role forms
  const [newUsername, setNewUsername] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newIsStaff, setNewIsStaff] = useState(false)
  const [roleEmail, setRoleEmail] = useState('')
  const [roleStore, setRoleStore] = useState('standard')
  const [roleName, setRoleName] = useState('staff')

  // Website configs
  const [timingConfigs, setTimingConfigs] = useState(() => getStoreConfigs())
  const [deliveryRadiusKm, setDeliveryRadiusKmState] = useState(() => getDeliveryRadiusKm())
  const [offerConfigs, setOfferConfigs] = useState(() => getStoreOffers())
  const [deliveryAreas, setDeliveryAreas] = useState(() => getDeliveryAreas())
  const [paySettings, setPaySettings] = useState(() => getPaymentSettings())
  const [newAreaInput, setNewAreaInput] = useState('')

  // Site Notice & Support state
  const [siteNotice, setSiteNotice] = useState(() => localStorage.getItem('sv_site_notice') || 'Fast Delivery across Singampunari & surrounding villages!')
  const [supportPhone, setSupportPhone] = useState(() => localStorage.getItem('sv_support_phone') || '')

  const getToken = () => {
    if (userInfo?.token) return userInfo.token
    try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' }
  }
  const authHeader = { headers: { Authorization: `Bearer ${getToken()}` } }

  const playNewOrderRingtone = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      const notes = [880, 1108.73, 1318.51, 880, 1318.51]
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.18)
        gain.gain.setValueAtTime(0.28, ctx.currentTime + idx * 0.18)
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.18 + 0.16)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(ctx.currentTime + idx * 0.18)
        osc.stop(ctx.currentTime + idx * 0.18 + 0.17)
      })
    } catch {}
  }

  const loadData = async (silent = false) => {
    if (!getToken()) return
    if (!silent) setLoading(true)
    try {
      const res = await axios.get(`${getApiBase()}/account/superadmin/overview/`, authHeader)
      setData(res.data)
      const ordersArr = res.data?.orders || []
      if (ordersArr.length > 0) {
        const latestId = Number(ordersArr[0].id || 0)
        const prevId = Number(localStorage.getItem('sv_last_seen_order_id') || 0)
        if (prevId > 0 && latestId > prevId) {
          playNewOrderRingtone()
          setAlert({
            type: 'success',
            title: `🔔 NEW ORDER #${latestId} RECEIVED!`,
            message: `${ordersArr[0].customer_name || 'Customer'} ordered ${ordersArr[0].items || 'items'} (₹${ordersArr[0].total_price})`,
            id: Date.now(),
          })
        }
        if (latestId > prevId) {
          localStorage.setItem('sv_last_seen_order_id', String(latestId))
        }
      }
    } catch (err) {
      if (!silent) {
        setAlert({ type: 'error', title: 'Access Denied', message: err.response?.data?.detail || 'SuperAdmin access required.', id: Date.now() })
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    const isAdminUser = Boolean(
      userInfo?.is_superuser || userInfo?.admin || userInfo?.is_staff ||
      ['pradeepsivakumar004@gmail.com', 'pradeesuji4@gmail.com'].includes(String(userInfo?.email || '').toLowerCase())
    )
    if (!isAdminUser) {
      history.replace('/home?business=standard')
      return
    }
    loadData(false)
    const poller = setInterval(() => loadData(true), 12000)
    return () => clearInterval(poller)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInfo, history])

  const runAction = async (payload, onSuccessReset = null) => {
    try {
      const res = await axios.post(`${getApiBase()}/account/superadmin/action/`, payload, authHeader)
      setAlert({ type: 'success', title: 'Updated', message: res.data.detail, id: Date.now() })
      if (onSuccessReset) onSuccessReset()
      loadData(true)
    } catch (err) {
      setAlert({ type: 'error', title: 'Action Failed', message: err.response?.data?.detail || 'Could not complete action.', id: Date.now() })
    }
  }

  const handleEditUser = (u) => {
    const editedName = window.prompt('Edit Username:', u.username)
    if (editedName === null) return
    const editedEmail = window.prompt('Edit Email:', u.email)
    if (editedEmail === null) return
    runAction({ action: 'edit_user', user_id: u.id, username: editedName, email: editedEmail })
  }

  const handleDeleteProduct = async (prodId, prodName) => {
    if (!window.confirm(`Delete "${prodName}" permanently?`)) return
    try {
      await axios.delete(`${getApiBase()}/api/product-delete/${prodId}/`, authHeader)
      setAlert({ type: 'success', title: 'Deleted', message: `${prodName} removed from store.`, id: Date.now() })
      loadData(true)
    } catch (err) {
      setAlert({ type: 'error', title: 'Delete Failed', message: err.response?.data?.detail || 'Could not delete.', id: Date.now() })
    }
  }

  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      await axios.post(`${getApiBase()}/account/order-status/${orderId}/`, { status: newStatus }, authHeader)
      setAlert({ type: 'success', title: `Order #${orderId} Updated`, message: `Status changed to ${newStatus.toUpperCase()}`, id: Date.now() })
      loadData(true)
    } catch (err) {
      setAlert({ type: 'error', title: 'Update Failed', message: err.response?.data?.detail || 'Could not update order.', id: Date.now() })
    }
  }

  const handleRejectOrderWithReason = (orderId) => {
    const reason = window.prompt(
      'Enter reason why this order cannot be accepted (shown to customer):',
      'Product currently out of stock'
    )
    if (reason === null) return
    const cleanReason = reason.trim() || 'Product currently out of stock'
    handleOrderStatusChange(orderId, `Not Accepted: ${cleanReason}`)
  }

  const handleDirectPhotoUpload = async (prodId, prodName, file) => {
    if (!file) return
    try {
      const { dataUrl } = await compressImageFile(file, 720, 0.8)
      if (!dataUrl || !dataUrl.startsWith('data:image')) {
        setAlert({ type: 'error', title: 'Invalid Image', message: 'Please pick a valid photo.', id: Date.now() })
        return
      }
      await axios.post(`${getApiBase()}/api/product-photo/${prodId}/`, { image_data: dataUrl }, authHeader)
      setAlert({ type: 'success', title: 'Photo Updated!', message: `Live photo updated for "${prodName}"!`, id: Date.now() })
      loadData(true)
    } catch (err) {
      setAlert({ type: 'error', title: 'Upload Failed', message: err.response?.data?.detail || 'Could not upload photo.', id: Date.now() })
    }
  }

  const handleTimingChange = (bKey, field, val) => {
    const parsedVal = (field === 'openHour' || field === 'closeHour') ? Number(val) : val
    const updated = { ...timingConfigs[bKey], [field]: parsedVal }
    const allSaved = saveStoreConfig(bKey, updated)
    setTimingConfigs(allSaved)
    setAlert({
      type: 'success',
      title: 'Store Timing Updated!',
      message: `${allSaved[bKey].name} updated live!`,
      id: Date.now(),
    })
  }

  const handleOfferFieldChange = (bType, field, value) => {
    const updated = { ...offerConfigs[bType], [field]: value }
    setOfferConfigs(saveStoreOffer(bType, updated))
  }

  const handleAddDeliveryArea = (e) => {
    e.preventDefault()
    const trimmed = newAreaInput.trim()
    if (!trimmed) return
    const updated = saveDeliveryAreas([...deliveryAreas, trimmed])
    setDeliveryAreas(updated)
    setNewAreaInput('')
    setAlert({ type: 'success', title: 'Delivery Area Added', message: `"${trimmed}" is now live!`, id: Date.now() })
  }

  const handleRemoveDeliveryArea = (areaName) => {
    if (deliveryAreas.length <= 1) {
      setAlert({ type: 'error', title: 'Cannot Remove', message: 'At least 1 delivery area is required.', id: Date.now() })
      return
    }
    setDeliveryAreas(saveDeliveryAreas(deliveryAreas.filter(a => a !== areaName)))
    setAlert({ type: 'info', title: 'Area Removed', message: `"${areaName}" removed.`, id: Date.now() })
  }

  const openWhatsAppBill = (order) => {
    const rawPhone = String(order.customer_phone || '').replace(/\D/g, '')
    const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone
    const text = encodeURIComponent(
      `🧾 *SingaiExpress Order Receipt #${order.id}*\n` +
      `Customer: ${order.customer_name}\n` +
      `Items: ${order.items}\n` +
      `Total: ₹${Number(order.total_price || 0).toFixed(2)}\n` +
      `Status: ${String(order.status || '').toUpperCase()}\n` +
      `Thank you for shopping with us!`
    )
    window.open(phone ? `https://wa.me{phone}?text=${text}` : `https://wa.me{text}`, '_blank')
  }

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary mb-2" role="status" />
        <h5 className="fw-bold text-dark">Loading SUPER ADMIN Full Website Control...</h5>
      </div>
    )
  }
  if (!data) return null

  const { summary = {}, daily_sales = [], stores = [], users = [], memberships = [], products = [], orders = [] } = data

  const activeOrdersCount = orders.filter(
    o => !String(o.status || '').toLowerCase().includes('deliver') && !String(o.status || '').toLowerCase().includes('cancel') && !String(o.status || '').toLowerCase().includes('not accepted')
  ).length

  const totalRev = Number(summary?.total_revenue ?? orders.reduce((acc, o) => acc + Number(o.total_price || 0), 0))
  const totalProfitEst = products.reduce((acc, p) => acc + Number(p.profit || 0), 0)
  const maxDailyRev = Math.max(...daily_sales.map(d => Number(d.revenue || 0)), 1)
  const maxStoreRev = Math.max(...stores.map(s => Number(s.revenue || 0)), 1)

  const filteredOrders = orders.filter(o => {
    const st = String(o.status || '').toLowerCase()
    if (orderFilter === 'active') return !st.includes('deliver') && !st.includes('cancel') && !st.includes('not accepted')
    if (orderFilter === 'delivered') return st.includes('deliver')
    if (orderFilter === 'cancelled') return st.includes('cancel') || st.includes('not accepted')
    return true
  })

  const filteredProducts = products.filter(p => {
    const matchesStore = productStoreFilter === 'all' || p.business_type === productStoreFilter
    const matchesText = !productSearch.trim() || `${p.name} ${p.business_type}`.toLowerCase().includes(productSearch.toLowerCase())
    return matchesStore && matchesText
  })

  const filteredUsers = users.filter(u =>
    !userSearch.trim() || `${u.username} ${u.email} ${u.phone || ''}`.toLowerCase().includes(userSearch.toLowerCase())
  )

  const selectModule = (id) => {
    setActiveMod(id)
    setTimeout(() => {
      document.getElementById('sa-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
  }

  return (
    <div className="container pb-5" style={{ maxWidth: 1040 }}>
      <style>{`
        .pos-tile { transition: all 0.2s ease; cursor: pointer; }
        .pos-tile:hover { transform: translateY(-2px); }
        .pos-tile:active { transform: scale(0.98); }
        .pos-panel { animation: posFade 0.28s ease both; }
        @keyframes posFade { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* MASTER COMMAND HEADER */}
      <div className="rounded-4 shadow-sm p-3 p-md-4 mb-3" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: '#ffffff', border: '1px solid #334155' }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 mb-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.12)', paddingRight: 48 }}>
          <div className="d-flex align-items-center gap-3">
            <div style={{ width: 46, height: 46, borderRadius: 14, background: 'rgba(250, 204, 21, 0.16)', color: '#facc15', display: 'grid', placeItems: 'center', border: '1px solid rgba(250, 204, 21, 0.35)' }}>
              <Crown size={24} />
            </div>
            <div>
              <h4 className="fw-bold mb-0 text-white" style={{ fontSize: 18 }}>SUPER ADMIN – Full Website Control</h4>
              <small style={{ color: '#94a3b8' }}>12 Control Modules · All 3 Stores · Live Sync</small>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              onClick={() => loadData(false)}
              className="btn btn-sm fw-bold rounded-pill px-3 d-inline-flex align-items-center gap-1"
              style={{ background: 'rgba(255,255,255,0.12)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.2)', fontSize: 12 }}
            >
              <RefreshCw size={13} /> Refresh
            </button>
            <span className="badge rounded-pill px-3 py-2 fw-bold" style={{ background: '#10b981', color: '#ffffff', fontSize: 11.5 }}>
              ● All Access
            </span>
          </div>
        </div>

        {/* 4 LIVE KPI OVERVIEW CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 16 }}>
          <div onClick={() => selectModule('payments')} className="pos-tile" style={{ background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(16, 185, 129, 0.38)', borderRadius: 14, padding: '11px 14px' }}>
            <div style={{ fontSize: 11, color: '#a7f3d0', fontWeight: 700 }}>TOTAL REVENUE</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#34d399', marginTop: 2 }}>₹{totalRev.toLocaleString('en-IN')}</div>
            <div style={{ fontSize: 10.5, color: '#cbd5e1' }}>Tap for payments & ledger</div>
          </div>

          <div onClick={() => selectModule('orders')} className="pos-tile" style={{ background: 'rgba(245, 158, 11, 0.16)', border: '1px solid rgba(245, 158, 11, 0.45)', borderRadius: 14, padding: '11px 14px' }}>
            <div style={{ fontSize: 11, color: '#fde68a', fontWeight: 700 }}>ACTIVE ORDERS</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#fbbf24', marginTop: 2 }}>
              {activeOrdersCount} <span style={{ fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>/ {orders.length} total</span>
            </div>
            <div style={{ fontSize: 10.5, color: '#fde68a' }}>Tap to manage orders</div>
          </div>

          <div onClick={() => selectModule('products')} className="pos-tile" style={{ background: 'rgba(59, 130, 246, 0.15)', border: '1px solid rgba(59, 130, 246, 0.38)', borderRadius: 14, padding: '11px 14px' }}>
            <div style={{ fontSize: 11, color: '#bfdbfe', fontWeight: 700 }}>TOTAL PRODUCTS</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#60a5fa', marginTop: 2 }}>{products.length} items</div>
            <div style={{ fontSize: 10.5, color: '#cbd5e1' }}>Tap to add/edit catalog</div>
          </div>

          <div onClick={() => selectModule('users')} className="pos-tile" style={{ background: 'rgba(168, 85, 247, 0.15)', border: '1px solid rgba(168, 85, 247, 0.38)', borderRadius: 14, padding: '11px 14px' }}>
            <div style={{ fontSize: 11, color: '#e9d5ff', fontWeight: 700 }}>REGISTERED USERS</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#c084fc', marginTop: 2 }}>{users.length} users</div>
            <div style={{ fontSize: 10.5, color: '#cbd5e1' }}>Tap to manage accounts</div>
          </div>
        </div>

        {/* ALL 12 WEBSITE CONTROL MODULES */}
        <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', letterSpacing: 0.7, marginBottom: 8 }}>
          TAP ANY MODULE TO OPEN ITS CONTROLS ({MODULES.length} MODULES)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
          {MODULES.map(m => {
            const Icon = m.icon
            const isSelected = activeMod === m.id
            return (
              <div
                key={m.id}
                onClick={() => selectModule(m.id)}
                role="button"
                tabIndex={0}
                className="pos-tile d-flex align-items-center justify-content-between p-2 p-md-3 rounded-3"
                style={{
                  background: isSelected ? m.color : 'rgba(255,255,255,0.06)',
                  border: isSelected ? '1.5px solid #ffffff' : '1px solid rgba(255,255,255,0.1)',
                  color: '#ffffff',
                }}
              >
                <div className="d-flex align-items-center gap-2" style={{ minWidth: 0 }}>
                  <div style={{
                    width: 34, height: 34, borderRadius: 10,
                    background: isSelected ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.09)',
                    color: '#ffffff',
                    display: 'grid', placeItems: 'center', flexShrink: 0
                  }}>
                    <Icon size={17} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <strong className="d-block text-truncate" style={{ fontSize: 12.5, color: '#ffffff' }}>{m.title}</strong>
                    <small className="d-block text-truncate" style={{ fontSize: 10.5, color: isSelected ? '#ffffff' : '#94a3b8' }}>{m.desc}</small>
                  </div>
                </div>
                <ChevronRight size={15} style={{ color: '#ffffff', opacity: isSelected ? 1 : 0.5, flexShrink: 0 }} />
              </div>
            )
          })}
        </div>
      </div>

      {/* WORKSPACE ANCHOR */}
      <div id="sa-workspace" />

      <div key={activeMod} className="pos-panel bg-white rounded-4 border shadow-sm p-3 p-md-4">

        {/* 1. ORDER MANAGEMENT */}
        {activeMod === 'orders' && (
          <div>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h5 className="fw-bold mb-0 text-dark">🛒 Order Management ({filteredOrders.length})</h5>
                <small className="text-muted">Accept, pack, dispatch, reject, or send WhatsApp receipts</small>
              </div>
              <div className="d-flex gap-1 flex-wrap">
                {[
                  { id: 'all', label: `All (${orders.length})` },
                  { id: 'active', label: `Active (${activeOrdersCount})` },
                  { id: 'delivered', label: 'Delivered' },
                  { id: 'cancelled', label: 'Cancelled' },
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOrderFilter(tab.id)}
                    className={`btn btn-sm fw-bold rounded-pill px-3 ${orderFilter === tab.id ? 'btn-dark' : 'btn-outline-secondary'}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="d-flex flex-column gap-3">
              {filteredOrders.length === 0 ? (
                <div className="p-4 text-center bg-light rounded-3 border text-muted">No orders in this filter.</div>
              ) : filteredOrders.map(o => {
                const st = String(o.status || 'pending').toLowerCase()
                const isDelivered = st.includes('deliver')
                const isCancelled = st.includes('cancel') || st.includes('not accepted')
                const borderCol = isDelivered ? '#10b981' : isCancelled ? '#ef4444' : '#f59e0b'

                return (
                  <div key={o.id} className="p-3 rounded-4 border shadow-sm" style={{ borderLeft: `5px solid ${borderCol}`, background: '#ffffff' }}>
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                      <div>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="badge bg-dark fs-6">#{o.id}</span>
                          <strong style={{ fontSize: 16, color: '#0f172a' }}>{o.customer_name}</strong>
                          <span className="badge bg-primary">{o.business_type}</span>
                          <span className={`badge ${o.paid_status ? 'bg-success' : 'bg-warning text-dark'}`}>
                            {o.paid_status ? 'PAID ✓' : (String(o.payment_reference || '').startsWith('UPI') ? '⏳ VERIFY UPI' : 'COD / UNPAID')}
                          </span>
                        </div>
                        <div className="mt-1 fw-bold" style={{ fontSize: 15, color: '#059669' }}>
                          Total: ₹{Number(o.total_price || 0).toFixed(2)}
                          {o.payment_reference && <span className="ms-2 badge bg-light text-dark border">Ref: {o.payment_reference}</span>}
                        </div>
                      </div>

                      <span className={`badge rounded-pill px-3 py-2 ${isDelivered ? 'bg-success' : isCancelled ? 'bg-danger' : 'bg-warning text-dark'}`}>
                        {String(o.status || 'PENDING').toUpperCase()}
                      </span>
                    </div>

                    <div className="p-2 rounded-3 bg-light border mb-2" style={{ fontSize: 13 }}>
                      <div className="fw-bold text-dark mb-1">🛍️ Items: {o.items}</div>
                      <div className="text-muted">📍 Address: {o.address}</div>
                      {o.customer_phone && <div className="text-primary fw-bold mt-1">📞 Phone: {o.customer_phone}</div>}
                    </div>

                    <div className="d-flex flex-wrap gap-2 pt-1">
                      {!isDelivered && !isCancelled && (
                        <>
                          <button type="button" onClick={() => handleOrderStatusChange(o.id, 'paid')} className="btn btn-sm btn-success fw-bold d-inline-flex align-items-center gap-1">
                            <CheckCircle size={14} /> Accept / Paid
                          </button>
                          <button type="button" onClick={() => handleOrderStatusChange(o.id, 'shipped')} className="btn btn-sm btn-primary fw-bold d-inline-flex align-items-center gap-1">
                            <Truck size={14} /> Out for Delivery
                          </button>
                          <button type="button" onClick={() => handleOrderStatusChange(o.id, 'delivered')} className="btn btn-sm btn-dark fw-bold d-inline-flex align-items-center gap-1">
                            🎉 Delivered
                          </button>
                          <button type="button" onClick={() => handleRejectOrderWithReason(o.id)} className="btn btn-sm btn-outline-danger fw-bold d-inline-flex align-items-center gap-1">
                            <XCircle size={14} /> Reject
                          </button>
                        </>
                      )}
                      {o.customer_phone && (
                        <a href={`tel:${o.customer_phone}`} className="btn btn-sm btn-outline-primary fw-bold d-inline-flex align-items-center gap-1">
                          <Phone size={14} /> Call
                        </a>
                      )}
                      <button type="button" onClick={() => openWhatsAppBill(o)} className="btn btn-sm fw-bold d-inline-flex align-items-center gap-1" style={{ background: '#25D366', color: '#ffffff', border: 'none' }}>
                        <MessageCircle size={14} /> WhatsApp Bill
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* 2. PRODUCT MANAGEMENT */}
        {activeMod === 'products' && (
          <div>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h5 className="fw-bold mb-0">📦 Product Management ({filteredProducts.length})</h5>
                <small className="text-muted">Add new products, upload photos, edit prices & stock</small>
              </div>
              <div className="d-flex gap-2">
                <Link to="/new-product/" className="btn btn-sm btn-success fw-bold px-3">+ Add Product</Link>
                <button type="button" onClick={() => selectModule('profit')} className="btn btn-sm btn-outline-dark fw-bold">Cost & Profit</button>
              </div>
            </div>

            <div className="row g-2 mb-3">
              <div className="col-12 col-md-7">
                <div className="input-group input-group-sm">
                  <span className="input-group-text bg-light"><Search size={15} /></span>
                  <input type="text" className="form-control" placeholder="Search product name..." value={productSearch} onChange={e => setProductSearch(e.target.value)} />
                </div>
              </div>
              <div className="col-12 col-md-5">
                <select className="form-select form-select-sm fw-bold" value={productStoreFilter} onChange={e => setProductStoreFilter(e.target.value)}>
                  <option value="all">All 3 Stores ({products.length})</option>
                  <option value="standard">ShopVerse (24/7)</option>
                  <option value="daily_needs">SingaiExpress Daily Needs</option>
                  <option value="nightbite">NightBite Cravings</option>
                </select>
              </div>
            </div>

            <div className="d-flex flex-column gap-2">
              {filteredProducts.length === 0 ? (
                <p className="text-muted text-center py-3">No matching products found.</p>
              ) : filteredProducts.map(p => (
                <div key={p.id} className="p-3 rounded-3 border bg-light d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div className="d-flex align-items-center gap-3">
                    <div style={{ width: 56, height: 56, borderRadius: 12, overflow: 'hidden', background: '#e2e8f0', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #cbd5e1' }}>
                      {p.image ? <img src={p.image} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span className="fw-bold text-muted small">No Pic</span>}
                    </div>
                    <div>
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span className="badge bg-dark">{p.business_type}</span>
                        <strong style={{ fontSize: 15 }}>{p.name}</strong>
                        <span className={`badge ${Number(p.stock) <= 5 ? 'bg-danger' : 'bg-success'}`}>Stock: {p.stock}</span>
                      </div>
                      <div className="small text-muted mt-1">
                        Price: <strong className="text-dark">₹{Number(p.price).toFixed(0)}</strong> · Cost: ₹{Number(p.total_cost).toFixed(0)} · Profit: <strong className="text-success">₹{Number(p.profit).toFixed(0)}</strong>
                      </div>
                    </div>
                  </div>
                  <div className="d-flex flex-wrap gap-2">
                    <label className="btn btn-sm btn-success fw-bold mb-0" style={{ cursor: 'pointer' }}>
                      📷 Photo
                      <input type="file" accept="image/*" hidden onChange={e => handleDirectPhotoUpload(p.id, p.name, e.target.files[0])} />
                    </label>
                    <Link to={`/product-update/${p.id}/`} className="btn btn-sm btn-primary fw-bold">Edit</Link>
                    <button onClick={() => handleDeleteProduct(p.id, p.name)} className="btn btn-sm btn-outline-danger fw-bold">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. STORE TIMING & OPEN/CLOSE CONTROL */}
        {activeMod === 'timings' && (
          <div>
            <h5 className="fw-bold mb-1 d-flex align-items-center gap-2"><Store size={20} className="text-success" /> 3-Store Live Timing & Open/Close Control</h5>
            <small className="text-muted d-block mb-3">Instantly force Open, Close, or set automatic schedule for all 3 stores</small>
            <div className="row g-3">
              {['standard', 'daily_needs', 'nightbite'].map(bKey => {
                const cfg = timingConfigs[bKey] || {}
                return (
                  <div key={bKey} className="col-12 col-md-4">
                    <div className="p-3 rounded-4 border h-100" style={{ background: '#f8fafc' }}>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <strong className="text-dark">{cfg.name || bKey}</strong>
                        <span className={`badge ${cfg.manualOverride === 'force_closed' ? 'bg-danger' : 'bg-success'}`}>
                          {cfg.manualOverride === 'force_closed' ? 'CLOSED' : cfg.manualOverride === 'always_open' ? 'OPEN 24/7' : 'SCHEDULED'}
                        </span>
                      </div>

                      <div className="d-flex gap-1 mb-2">
                        <button type="button" onClick={() => handleTimingChange(bKey, 'manualOverride', 'always_open')} className={`btn btn-sm flex-fill fw-bold ${cfg.manualOverride === 'always_open' ? 'btn-success' : 'btn-outline-success'}`}>Open Now</button>
                        <button type="button" onClick={() => handleTimingChange(bKey, 'manualOverride', 'force_closed')} className={`btn btn-sm flex-fill fw-bold ${cfg.manualOverride === 'force_closed' ? 'btn-danger' : 'btn-outline-danger'}`}>Close Now</button>
                        <button type="button" onClick={() => handleTimingChange(bKey, 'manualOverride', 'auto')} className={`btn btn-sm flex-fill fw-bold ${(!cfg.manualOverride || cfg.manualOverride === 'auto') ? 'btn-dark' : 'btn-outline-dark'}`}>Auto</button>
                      </div>

                      <div className="row g-2 mt-1">
                        <div className="col-6">
                          <label className="small text-muted fw-bold">Open ({formatHour12(cfg.openHour)})</label>
                          <input type="number" min="0" max="23" className="form-control form-control-sm" value={cfg.openHour ?? 8} onChange={e => handleTimingChange(bKey, 'openHour', e.target.value)} />
                        </div>
                        <div className="col-6">
                          <label className="small text-muted fw-bold">Close ({formatHour12(cfg.closeHour)})</label>
                          <input type="number" min="0" max="23" className="form-control form-control-sm" value={cfg.closeHour ?? 20} onChange={e => handleTimingChange(bKey, 'closeHour', e.target.value)} />
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* 4. OFFERS & BANNERS */}
        {activeMod === 'offers' && (
          <div>
            <h5 className="fw-bold mb-1">🏷️ Store Offers, Banners & Promo Control</h5>
            <small className="text-muted d-block mb-3">Update live promotional banners and discount text across your website</small>
            <div className="row g-3">
              {['standard', 'daily_needs', 'nightbite'].map(bKey => {
                const off = offerConfigs[bKey] || {}
                return (
                  <div key={bKey} className="col-12 col-md-4">
                    <div className="p-3 rounded-4 border bg-light h-100">
                      <span className="badge bg-primary text-uppercase mb-2">{bKey}</span>
                      <label className="small fw-bold text-dark d-block">Offer Headline</label>
                      <input
                        type="text"
                        className="form-control form-control-sm mb-2"
                        placeholder="e.g. Flat 15% OFF Today!"
                        value={off.title || ''}
                        onChange={e => handleOfferFieldChange(bKey, 'title', e.target.value)}
                      />
                      <label className="small fw-bold text-dark d-block">Offer Subtitle / Promo Code</label>
                      <input
                        type="text"
                        className="form-control form-control-sm mb-3"
                        placeholder="e.g. Free delivery above ₹199"
                        value={off.subtitle || ''}
                        onChange={e => handleOfferFieldChange(bKey, 'subtitle', e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => setAlert({ type: 'success', title: 'Offer Published!', message: `Live offer updated for ${bKey}.`, id: Date.now() })}
                        className="btn btn-sm btn-success w-100 fw-bold"
                      >
                        Publish Live Offer
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* 5. DELIVERY ZONES & RADIUS */}
        {activeMod === 'zones' && (
          <div>
            <h5 className="fw-bold mb-3">📍 Delivery Zones & Singampunari Radius Control</h5>
            <div className="p-3 rounded-4 border bg-light mb-4">
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                <div>
                  <h6 className="fw-bold mb-0 text-dark">Singampunari Bus Stand Delivery Radius</h6>
                  <small className="text-muted">Center: {SINGAMPUNARI_CENTER.name} · Current Limit: <strong>{deliveryRadiusKm} km</strong></small>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <input type="number" min="1" max="50" step="0.5" value={deliveryRadiusKm} onChange={(e) => setDeliveryRadiusKmState(e.target.value)} className="form-control form-control-sm fw-bold text-center" style={{ width: 80 }} />
                  <span className="small fw-bold text-muted">KM</span>
                  <button
                    type="button"
                    onClick={() => {
                      const saved = setDeliveryRadiusKm(deliveryRadiusKm)
                      setDeliveryRadiusKmState(saved)
                      setAlert({ type: 'success', title: 'Radius Updated!', message: `Orders accepted within ${saved} km of Singampunari.`, id: Date.now() })
                    }}
                    className="btn btn-sm btn-primary fw-bold"
                  >
                    Save KM
                  </button>
                </div>
              </div>
            </div>

            <h6 className="fw-bold mb-2">🏘️ Serviceable Villages & Streets ({deliveryAreas.length})</h6>
            <form onSubmit={handleAddDeliveryArea} className="d-flex gap-2 mb-3">
              <input type="text" className="form-control" placeholder="Add village/area (e.g. Kannamangalapatti, Piranmalai)" value={newAreaInput} onChange={e => setNewAreaInput(e.target.value)} />
              <button type="submit" className="btn btn-success fw-bold px-4">+ Add Area</button>
            </form>
            <div className="d-flex flex-wrap gap-2">
              {deliveryAreas.map(area => (
                <span key={area} className="badge bg-light text-dark border px-3 py-2 d-inline-flex align-items-center gap-2" style={{ fontSize: 13 }}>
                  📍 {area}
                  <button type="button" onClick={() => handleRemoveDeliveryArea(area)} style={{ border: 'none', background: 'transparent', color: '#dc2626', fontWeight: 900, padding: 0 }}>×</button>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 6. PAYMENT MANAGEMENT */}
        {activeMod === 'payments' && (
          <div>
            <h5 className="fw-bold mb-3">💳 Payment Management & UPI Configuration</h5>
            <div className="row g-2 mb-3">
              <div className="col-4"><div className="p-3 bg-light rounded-3 border"><small className="text-muted fw-bold">SETTLED</small><h5 className="text-success fw-bold mb-0">₹{Number(summary.settled_transfers || 0).toFixed(0)}</h5></div></div>
              <div className="col-4"><div className="p-3 bg-light rounded-3 border"><small className="text-muted fw-bold">PENDING</small><h5 className="text-warning fw-bold mb-0">₹{Number(summary.pending_transfers || 0).toFixed(0)}</h5></div></div>
              <div className="col-4"><div className="p-3 bg-light rounded-3 border"><small className="text-muted fw-bold">REFUNDS</small><h5 className="text-danger fw-bold mb-0">₹{Number(summary.refunded_amount || 0).toFixed(0)}</h5></div></div>
            </div>

            <div className="p-3 rounded-3 border bg-light mb-3">
              <div className="row g-2 align-items-end">
                <div className="col-12 col-md-7">
                  <label className="small fw-bold d-block mb-1">Store Merchant UPI ID (for QR & UPI Checkout)</label>
                  <input type="text" className="form-control form-control-sm" placeholder="e.g. singaiexpress@okaxis" value={paySettings.upiId || ''} onChange={e => setPaySettings(savePaymentSettings({ upiId: e.target.value }))} />
                </div>
                <div className="col-12 col-md-5 d-flex gap-2">
                  <button type="button" onClick={() => setAlert({ type: 'success', title: 'Payment Settings Saved', message: 'UPI & checkout settings updated live.', id: Date.now() })} className="btn btn-sm btn-primary fw-bold flex-fill">
                    Save Payment Settings
                  </button>
                </div>
              </div>
            </div>

            <div className="d-flex flex-column gap-2">
              {orders.map(o => (
                <div key={o.id} className="p-3 rounded-3 border bg-light d-flex justify-content-between align-items-center">
                  <div>
                    <strong>#{o.id} · {o.customer_name}</strong>
                    <div className="small text-muted">Ref: {o.payment_reference || 'COD'}</div>
                  </div>
                  <div className="text-end">
                    <strong className="text-success">₹{Number(o.total_price || 0).toFixed(2)}</strong>
                    <div><span className={`badge ${o.paid_status ? 'bg-success' : 'bg-warning text-dark'}`}>{String(o.status || '').toUpperCase()}</span></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. USER MANAGEMENT */}
        {activeMod === 'users' && (
          <div>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h5 className="fw-bold mb-0">👥 User Management ({filteredUsers.length})</h5>
              <input type="text" className="form-control form-control-sm" style={{ maxWidth: 250 }} placeholder="Search user, email, phone..." value={userSearch} onChange={e => setUserSearch(e.target.value)} />
            </div>

            <form
              onSubmit={e => {
                e.preventDefault()
                runAction(
                  { action: 'create_user', username: newUsername, email: newEmail, password: newPassword, is_staff: newIsStaff },
                  () => { setNewUsername(''); setNewEmail(''); setNewPassword(''); setNewIsStaff(false) }
                )
              }}
              className="row g-2 mb-4 p-3 bg-light rounded-3 border"
            >
              <div className="col-12 col-md-3"><input type="text" required className="form-control" placeholder="New Username" value={newUsername} onChange={e => setNewUsername(e.target.value)} /></div>
              <div className="col-12 col-md-3"><input type="email" required className="form-control" placeholder="User Email" value={newEmail} onChange={e => setNewEmail(e.target.value)} /></div>
              <div className="col-12 col-md-3"><input type="password" required className="form-control" placeholder="Password (6+ chars)" value={newPassword} onChange={e => setNewPassword(e.target.value)} /></div>
              <div className="col-12 col-md-3 d-flex gap-2 align-items-center">
                <label className="small fw-bold mb-0 d-flex align-items-center gap-1">
                  <input type="checkbox" checked={newIsStaff} onChange={e => setNewIsStaff(e.target.checked)} /> Staff
                </label>
                <button type="submit" className="btn btn-success fw-bold flex-fill">+ Create User</button>
              </div>
            </form>

            <div className="d-flex flex-column gap-2">
              {filteredUsers.map(u => (
                <div key={u.id} className="p-3 rounded-3 border bg-light d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div>
                    <div className="d-flex align-items-center gap-2">
                      <strong>{u.username}</strong>
                      {u.is_superuser ? <span className="badge bg-warning text-dark">SuperAdmin</span> : (u.is_active ? <span className="badge bg-success">Active</span> : <span className="badge bg-danger">Blocked</span>)}
                    </div>
                    <div className="small text-muted">{u.email}</div>
                    <div className="small">📞 <strong>{u.phone || 'N/A'}</strong> · {u.orders_count} orders · ₹{Number(u.total_spent || 0).toFixed(0)}</div>
                  </div>
                  {!u.is_superuser && (
                    <div className="d-flex gap-2">
                      <button onClick={() => handleEditUser(u)} className="btn btn-sm btn-outline-primary fw-bold">Edit</button>
                      <button onClick={() => runAction({ action: 'toggle_user_block', user_id: u.id })} className="btn btn-sm btn-outline-warning fw-bold">
                        {u.is_active ? 'Block' : 'Unblock'}
                      </button>
                      <button onClick={() => { if (window.confirm(`Delete user ${u.username}?`)) runAction({ action: 'delete_user', user_id: u.id }) }} className="btn btn-sm btn-outline-danger fw-bold">
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8. ROLE & PERMISSION MANAGEMENT */}
        {activeMod === 'roles' && (
          <div>
            <h5 className="fw-bold mb-3">🛡️ Role & Permission Management</h5>
            <form onSubmit={e => { e.preventDefault(); runAction({ action: 'assign_role', email: roleEmail, business_type: roleStore, role: roleName }, () => setRoleEmail('')) }} className="row g-2 mb-4 p-3 bg-light rounded-3 border">
              <div className="col-12 col-md-4"><input type="email" required className="form-control" placeholder="User Email" value={roleEmail} onChange={e => setRoleEmail(e.target.value)} /></div>
              <div className="col-6 col-md-3">
                <select className="form-select" value={roleStore} onChange={e => setRoleStore(e.target.value)}>
                  <option value="standard">ShopVerse (24/7)</option>
                  <option value="daily_needs">SingaiExpress (8AM-8PM)</option>
                  <option value="nightbite">NightBite (4PM-10PM)</option>
                </select>
              </div>
              <div className="col-6 col-md-3">
                <select className="form-select" value={roleName} onChange={e => setRoleName(e.target.value)}>
                  <option value="staff">Staff</option>
                  <option value="manager">Manager</option>
                  <option value="store_admin">Store Admin</option>
                </select>
              </div>
              <div className="col-12 col-md-2"><button type="submit" className="btn btn-success w-100 fw-bold">Assign Role</button></div>
            </form>
            <div className="d-flex flex-column gap-2">
              {memberships.length === 0 ? <p className="text-muted text-center">No staff roles assigned yet.</p> : memberships.map(m => (
                <div key={m.id} className="p-3 rounded-3 border bg-light d-flex justify-content-between align-items-center">
                  <div>
                    <strong>{m.username}</strong> <span className="badge bg-primary">{m.role}</span>
                    <div className="small text-muted">{m.email} · Store: {m.business_type}</div>
                  </div>
                  <button onClick={() => runAction({ action: 'remove_role', membership_id: m.id })} className="btn btn-sm btn-outline-danger">Remove</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 9. REPORTS & ANALYTICS */}
        {activeMod === 'analytics' && (
          <div>
            <h5 className="fw-bold mb-3">📊 Reports & Business Analytics</h5>
            <div className="row g-3 mb-4">
              {stores.map(s => (
                <div key={s.business_type} className="col-12 col-md-4">
                  <div className="p-3 rounded-3 border bg-light">
                    <strong className="text-uppercase text-primary small">{s.business_type}</strong>
                    <h4 className="fw-bold mb-1">₹{Number(s.revenue || 0).toFixed(0)}</h4>
                    <div className="small text-muted">{s.orders_count} orders</div>
                    <div className="progress mt-2" style={{ height: 6 }}>
                      <div className="progress-bar bg-success" style={{ width: `${Math.min(100, (Number(s.revenue || 0) / maxStoreRev) * 100)}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <h6 className="fw-bold mb-2">Daily Sales Breakdown</h6>
            <div className="d-flex flex-column gap-2">
              {daily_sales.length === 0 ? <p className="text-muted small">No daily sales records yet.</p> : daily_sales.map((d, idx) => (
                <div key={idx} className="p-2 px-3 rounded-3 border bg-light d-flex justify-content-between align-items-center">
                  <span className="small fw-bold">{d.date}</span>
                  <div className="d-flex align-items-center gap-3" style={{ width: '60%' }}>
                    <div className="progress flex-fill" style={{ height: 8 }}>
                      <div className="progress-bar bg-primary" style={{ width: `${Math.min(100, (Number(d.revenue || 0) / maxDailyRev) * 100)}%` }} />
                    </div>
                    <strong className="small text-success">₹{Number(d.revenue || 0).toFixed(0)}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 10. SITE NOTICE & CUSTOMER SUPPORT */}
        {activeMod === 'broadcast' && (
          <div>
            <h5 className="fw-bold mb-1">📢 Website Announcement & Support Control</h5>
            <small className="text-muted d-block mb-3">Manage website ticker notice and customer WhatsApp support contact</small>
            <div className="p-3 rounded-4 border bg-light d-flex flex-column gap-3">
              <div>
                <label className="small fw-bold text-dark d-block mb-1">Live Website Announcement Message</label>
                <input type="text" className="form-control" value={siteNotice} onChange={e => setSiteNotice(e.target.value)} />
              </div>
              <div>
                <label className="small fw-bold text-dark d-block mb-1">Store Customer Care / WhatsApp Number</label>
                <input type="tel" className="form-control" placeholder="e.g. 9876543210" value={supportPhone} onChange={e => setSupportPhone(e.target.value)} />
              </div>
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('sv_site_notice', siteNotice)
                  localStorage.setItem('sv_support_phone', supportPhone)
                  setAlert({ type: 'success', title: 'Saved!', message: 'Site notice & support contact updated.', id: Date.now() })
                }}
                className="btn btn-primary fw-bold align-self-start px-4"
              >
                Save Announcement & Support
              </button>
            </div>
          </div>
        )}

        {/* 11. COST & PROFIT SHEET */}
        {activeMod === 'profit' && (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h5 className="fw-bold mb-0">🧮 Cost & Profit Margin Tracker</h5>
                <small className="text-muted">Estimated Unit Margin Sum: <strong className="text-success">₹{totalProfitEst.toFixed(0)}</strong></small>
              </div>
              <Link to="/nightbite-costs/" className="btn btn-sm btn-dark fw-bold">Open Full Cost Editor</Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {products.map(p => (
                <div key={p.id} className="p-3 rounded-3 border bg-light d-flex justify-content-between align-items-center">
                  <div>
                    <strong>{p.name}</strong> <span className="badge bg-secondary">{p.business_type}</span>
                    <div className="small text-muted">Selling: ₹{Number(p.price).toFixed(0)} · Making Cost: ₹{Number(p.total_cost).toFixed(0)}</div>
                  </div>
                  <div className="text-end">
                    <span className={`badge fs-6 ${Number(p.profit) > 0 ? 'bg-success' : 'bg-danger'}`}>
                      +₹{Number(p.profit).toFixed(0)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 12. SYSTEM MANAGEMENT */}
        {activeMod === 'system' && (
          <div>
            <h5 className="fw-bold mb-3">🖥️ System Management & Diagnostics</h5>
            <div className="p-3 rounded-4 border bg-light d-flex flex-column gap-3">
              <div><strong>Backend Server:</strong> <span className="text-success fw-bold">{getApiBase()} (Connected)</span></div>
              <div><strong>Live Order Auto-Sync:</strong> <span className="badge bg-success">Active (Every 12 seconds + Sound Alert)</span></div>
              <div><strong>Delivery Center:</strong> {SINGAMPUNARI_CENTER.name} ({deliveryRadiusKm} km)</div>
              <div className="d-flex flex-wrap gap-2">
                <button type="button" onClick={playNewOrderRingtone} className="btn btn-sm btn-primary fw-bold">
                  🔔 Test Order Ringtone
                </button>
                <button type="button" onClick={() => loadData(false)} className="btn btn-sm btn-outline-dark fw-bold">
                  ↻ Force Reload Database
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

export default SuperAdminDashboardPage
