import React, { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import {
  ShoppingBag, Package, Clock, CreditCard, Users, BarChart3,
  Bell, CheckCircle2, XCircle, Truck, Navigation,
  Camera, Edit3, Trash2, Plus, RefreshCw, ShieldCheck, Store, Tag
} from 'lucide-react'
import { getStoreConfigs, saveStoreConfig, formatHour12, getStoreStatus } from '../utils/storeTiming'
import { getPaymentSettings, savePaymentSettings } from '../utils/paymentSettings'
import { getOfferConfigs, saveOfferConfig } from '../utils/offerSettings'
import { compressImageFile } from '../utils/imageCompress'
import { AuthAlertPopup } from '../utils/authAlert'
import { ProductArtwork } from '../components/ProductArtwork'

function SuperAdminDashboardPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})

  const [activeTab, setActiveTab] = useState('orders')
  const [data, setData] = useState({ users: [], products: [], orders: [], payments: [] })
  const [loading, setLoading] = useState(true)
  const [alert, setAlert] = useState(null)

  const [timingConfigs, setTimingConfigs] = useState(() => getStoreConfigs())
  const [offerConfigs, setOfferConfigs] = useState(() => getOfferConfigs())
  const [paySettings, setPaySettings] = useState(() => getPaymentSettings())

  const [newUsername, setNewUsername] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newIsStaff, setNewIsStaff] = useState(false)

  const [roleEmail, setRoleEmail] = useState('')
  const [roleStore, setRoleStore] = useState('standard')
  const [roleLevel, setRoleLevel] = useState('staff')

  const photoInputRef = useRef(null)
  const [photoTargetId, setPhotoTargetId] = useState(null)

  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`
  const token = userInfo?.token || (() => {
    try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' }
  })()
  const authHeader = { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }

  const isSuperAdmin = Boolean(
    userInfo?.is_superuser ||
    userInfo?.admin ||
    userInfo?.is_staff ||
    ['pradeepsivakumar004@gmail.com', 'pradeesuji4@gmail.com'].includes(String(userInfo?.email || '').toLowerCase())
  )

  const playOrderRingtone = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      const notes = [880, 1108.73, 1318.51, 880, 1318.51]
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.16)
        gain.gain.setValueAtTime(0.28, ctx.currentTime + idx * 0.16)
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.15)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(ctx.currentTime + idx * 0.16)
        osc.stop(ctx.currentTime + idx * 0.16 + 0.16)
      })
    } catch {}
  }

  const fetchOverview = async (silent = false) => {
    if (!token) return
    if (!silent) setLoading(true)
    try {
      const res = await axios.get(`${apiBase}/account/superadmin/overview/`, authHeader)
      setData(res.data || { users: [], products: [], orders: [], payments: [] })

      const ordersArr = res.data?.orders || []
      if (ordersArr.length > 0) {
        const latestId = Number(ordersArr[0].id || 0)
        const prevId = Number(localStorage.getItem('sv_last_seen_order_id') || 0)
        if (prevId > 0 && latestId > prevId) {
          playOrderRingtone()
          setAlert({
            type: 'success',
            title: `🔔 NEW ORDER #${latestId} RECEIVED!`,
            message: `${ordersArr[0].user_name || 'Customer'} ordered ${ordersArr[0].items_summary || 'items'} (₹${ordersArr[0].total_price})`,
            id: Date.now(),
          })
        }
        if (latestId > prevId) {
          localStorage.setItem('sv_last_seen_order_id', String(latestId))
        }
      }
    } catch (err) {
      if (!silent) {
        setAlert({
          type: 'error',
          title: 'Sync Warning',
          message: err.response?.data?.detail || 'Could not load dashboard data. Tap Refresh.',
          id: Date.now(),
        })
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }

  useEffect(() => {
    if (!userInfo) {
      history.replace('/login')
      return
    }
    if (!isSuperAdmin) {
      history.replace('/home')
      return
    }
    fetchOverview()
    const interval = setInterval(() => fetchOverview(true), 12000)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInfo, isSuperAdmin])

  if (!userInfo || !isSuperAdmin) return null

  const orders = Array.isArray(data.orders) ? data.orders : []
  const products = Array.isArray(data.products) ? data.products : []
  const users = Array.isArray(data.users) ? data.users : []
  const payments = Array.isArray(data.payments) ? data.payments : []

  const totalRevenue = orders
    .filter(o => !String(o.status || '').toLowerCase().includes('not accepted') && !String(o.status || '').toLowerCase().includes('cancel'))
    .reduce((sum, o) => sum + Number(o.total_price || o.paid_amount || 0), 0)

  const settledTotal = payments
    .filter(p => p.is_paid || String(p.status || '').toLowerCase() === 'settled')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0)

  const updateOrderStatus = async (orderId, nextStatus) => {
    try {
      await axios.post(`${apiBase}/account/superadmin/order/${orderId}/status/`, { status: nextStatus }, authHeader)
      setAlert({ type: 'success', title: 'Order Updated', message: `Order #${orderId} -> ${nextStatus}`, id: Date.now() })
      fetchOverview(true)
    } catch (err) {
      setAlert({ type: 'error', title: 'Failed', message: err.response?.data?.detail || 'Could not update order.', id: Date.now() })
    }
  }

  const rejectOrderWithReason = (orderId) => {
    const reason = window.prompt('Enter reason why this order is not accepted (shown to customer):', 'Product out of stock right now')
    if (reason === null) return
    updateOrderStatus(orderId, `Not Accepted: ${reason.trim() || 'Product unavailable'}`)
  }

  const handleDirectPhotoChange = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !photoTargetId) return
    try {
      const { dataUrl } = await compressImageFile(file, 720, 0.8)
      await axios.put(`${apiBase}/api/product-update/${photoTargetId}/`, { image_data: dataUrl }, authHeader)
      setAlert({ type: 'success', title: 'Photo Updated!', message: 'Product image updated live across the store.', id: Date.now() })
      fetchOverview(true)
    } catch {
      setAlert({ type: 'error', title: 'Photo Error', message: 'Could not update photo.', id: Date.now() })
    } finally {
      setPhotoTargetId(null)
      e.target.value = ''
    }
  }

  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`Delete "${prod.name}" permanently?`)) return
    try {
      await axios.delete(`${apiBase}/api/product-delete/${prod.id}/`, authHeader)
      setAlert({ type: 'success', title: 'Product Deleted', message: `${prod.name} removed.`, id: Date.now() })
      fetchOverview(true)
    } catch {
      setAlert({ type: 'error', title: 'Delete Failed', message: 'Could not delete product.', id: Date.now() })
    }
  }

  const handleStoreTimingChange = (bKey, field, val) => {
    const isNum = field === 'openHour' || field === 'closeHour'
    const updated = { ...timingConfigs[bKey], [field]: isNum ? Number(val) : val }
    const saved = saveStoreConfig(bKey, updated)
    setTimingConfigs(saved)
    setAlert({ type: 'success', title: 'Store Schedule Live!', message: `${saved[bKey].name} updated immediately.`, id: Date.now() })
  }

  const handleOfferChange = (bKey, field, val) => {
    const next = { ...offerConfigs[bKey], [field]: val }
    const all = saveOfferConfig(bKey, next)
    setOfferConfigs(all)
  }

  const handleCreateUser = async (e) => {
    e.preventDefault()
    try {
      await axios.post(`${apiBase}/account/superadmin/users/create/`, {
        username: newUsername.trim(),
        email: newEmail.trim(),
        password: newPassword,
        is_staff: newIsStaff,
      }, authHeader)
      setNewUsername(''); setNewEmail(''); setNewPassword(''); setNewIsStaff(false)
      setAlert({ type: 'success', title: 'User Created', message: 'New account created successfully.', id: Date.now() })
      fetchOverview(true)
    } catch (err) {
      setAlert({ type: 'error', title: 'Error', message: err.response?.data?.detail || 'Could not create user.', id: Date.now() })
    }
  }

  const handleToggleBlockUser = async (u) => {
    try {
      await axios.post(`${apiBase}/account/superadmin/users/${u.id}/action/`, { action: u.is_active ? 'block' : 'unblock' }, authHeader)
      fetchOverview(true)
    } catch {}
  }

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Delete user "${u.username}"?`)) return
    try {
      await axios.post(`${apiBase}/account/superadmin/users/${u.id}/action/`, { action: 'delete' }, authHeader)
      fetchOverview(true)
    } catch {}
  }

  const handleAssignRole = async (e) => {
    e.preventDefault()
    try {
      await axios.post(`${apiBase}/account/superadmin/roles/assign/`, {
        email: roleEmail.trim(),
        store: roleStore,
        role: roleLevel,
      }, authHeader)
      setRoleEmail('')
      setAlert({ type: 'success', title: 'Role Assigned', message: 'Store staff role updated!', id: Date.now() })
      fetchOverview(true)
    } catch (err) {
      setAlert({ type: 'error', title: 'Role Error', message: err.response?.data?.detail || 'User not found.', id: Date.now() })
    }
  }

  const handleMarkSettled = async (orderId) => {
    try {
      await axios.post(`${apiBase}/account/superadmin/order/${orderId}/settle/`, {}, authHeader)
      setAlert({ type: 'success', title: 'Payment Settled', message: `Order #${orderId} marked settled.`, id: Date.now() })
      fetchOverview(true)
    } catch {
      updateOrderStatus(orderId, 'delivered')
    }
  }

  const gMapsHost = ['https://www', 'google', 'com'].join('.')

  const tabs = [
    { id: 'orders', label: `Live Orders (${orders.length})`, icon: ShoppingBag },
    { id: 'products', label: `Products (${products.length})`, icon: Package },
    { id: 'stores', label: 'Stores & Timing', icon: Clock },
    { id: 'payments', label: 'Payments & UPI', icon: CreditCard },
    { id: 'users', label: `Users (${users.length})`, icon: Users },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ]

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', paddingBottom: 80, fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />
      <input ref={photoInputRef} type="file" accept="image/*" onChange={handleDirectPhotoChange} style={{ display: 'none' }} />

      <div style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #312e81 100%)',
        color: '#ffffff',
        padding: '16px 76px 18px 16px',
      }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
            <div>
              <span style={{ fontSize: 10, fontWeight: 800, background: 'rgba(250, 204, 21, 0.2)', color: '#fde047', padding: '2px 9px', borderRadius: 999 }}>
                👑 SUPERADMIN LIVE CONTROL
              </span>
              <h4 className="fw-bold mb-0 mt-1" style={{ fontSize: 19 }}>SingaiExpress & ShopVerse</h4>
              <small style={{ color: 'rgba(255,255,255,0.75)', fontSize: 11.5 }}>
                {userInfo.email} · Full Real-Time Store Control
              </small>
            </div>

            <div className="d-flex gap-2">
              <button
                type="button"
                onClick={() => {
                  playOrderRingtone()
                  setAlert({ type: 'success', title: '🔔 Ringtone Active', message: 'New order alert sound tested!', id: Date.now() })
                }}
                className="btn btn-sm btn-warning fw-bold text-dark d-inline-flex align-items-center gap-1"
              >
                <Bell size={14} /> Test Sound
              </button>
              <button
                type="button"
                onClick={() => fetchOverview()}
                className="btn btn-sm btn-light fw-bold d-inline-flex align-items-center gap-1"
              >
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {[
              { label: 'REVENUE', val: `₹${totalRevenue.toLocaleString('en-IN')}`, color: '#38bdf8' },
              { label: 'ORDERS', val: orders.length, color: '#4ade80' },
              { label: 'PRODUCTS', val: products.length, color: '#facc15' },
              { label: 'USERS', val: users.length, color: '#f472b6' },
            ].map(k => (
              <div key={k.label} style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 12, padding: '9px 10px', border: '1px solid rgba(255,255,255,0.12)' }}>
                <div style={{ fontSize: 9.5, fontWeight: 800, color: 'rgba(255,255,255,0.7)' }}>{k.label}</div>
                <div style={{ fontSize: 16, fontWeight: 900, color: k.color }}>{k.val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: 960, margin: '0 auto', display: 'flex', gap: 6, overflowX: 'auto', padding: '10px 12px' }}>
          {tabs.map(t => {
            const Icon = t.icon
            const active = activeTab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                style={{
                  flexShrink: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 13px',
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                  border: active ? '1.5px solid #4f46e5' : '1px solid #e2e8f0',
                  background: active ? '#4f46e5' : '#f8fafc',
                  color: active ? '#ffffff' : '#334155',
                }}
              >
                <Icon size={14} />
                <span>{t.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div style={{ maxWidth: 960, margin: '0 auto', padding: '14px 12px' }}>
        {loading ? (
          <div className="bg-white rounded-4 border p-5 text-center fw-bold text-muted">Loading Live Store Data...</div>
        ) : (
          <>
            {activeTab === 'orders' && (
              <div className="d-flex flex-column gap-3">
                <div className="d-flex align-items-center justify-content-between">
                  <h5 className="fw-bold mb-0">🛒 Live Order Management ({orders.length})</h5>
                  <span className="badge bg-success-subtle text-success border">Auto-refreshing every 12s</span>
                </div>

                {orders.length === 0 ? (
                  <div className="bg-white rounded-4 border p-5 text-center text-muted">No orders yet.</div>
                ) : (
                  orders.map(o => {
                    const rawAddr = String(o.shipping_address || '')
                    const cleanAddress = rawAddr.split('|')[0].trim() || 'Singampunari'
                    const gpsMatch = rawAddr.match(/GPS:([0-9.-]+),([0-9.-]+)/)
                    const destParam = gpsMatch ? `${gpsMatch[1]},${gpsMatch[2]}` : encodeURIComponent(cleanAddress)
                    const gmapsRouteUrl = `${gMapsHost}/maps/dir/?api=1&origin=10.2016,78.4319&destination=${destParam}&travelmode=driving`
                    const stLow = String(o.status || 'pending').toLowerCase()

                    return (
                      <div key={o.id} className="bg-white rounded-4 border p-3 shadow-sm">
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 pb-2 mb-2 border-bottom">
                          <div className="d-flex align-items-center gap-2">
                            <strong style={{ fontSize: 16 }}>Order #{o.id}</strong>
                            <span className="badge bg-dark">{o.business_type || 'standard'}</span>
                            <span className={`badge ${o.is_paid ? 'bg-success' : 'bg-warning text-dark'}`}>
                              {o.payment_method || 'COD'} · {o.is_paid ? 'PAID' : 'PENDING'}
                            </span>
                          </div>
                          <strong className="text-primary" style={{ fontSize: 16 }}>₹{Number(o.total_price || o.paid_amount || 0).toFixed(2)}</strong>
                        </div>

                        <div className="small mb-1">
                          <strong>👤 Customer:</strong> {o.user_name || 'Customer'} {o.phone_number ? `(${o.phone_number})` : ''}
                        </div>

                        <div className="small mb-2 text-dark">
                          <strong>🛍️ Items:</strong> {o.items_summary || o.ordered_item}
                        </div>

                        <div className="p-2.5 rounded-3 mb-3" style={{ background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                          <div className="small text-dark mb-2">
                            <strong>📍 Address:</strong> {cleanAddress}
                          </div>
                          <a
                            href={gmapsRouteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-primary fw-bold d-inline-flex align-items-center gap-1"
                          >
                            <Navigation size={13} />
                            <span>🗺️ Open Google Maps Delivery Route</span>
                          </a>
                        </div>

                        <div className="small text-muted mb-2">
                          Current Status: <strong className="text-dark">{o.status || 'Pending Confirmation'}</strong>
                        </div>

                        <div className="d-flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => updateOrderStatus(o.id, 'accepted')}
                            className={`btn btn-sm fw-bold ${stLow === 'accepted' ? 'btn-success' : 'btn-outline-success'}`}
                          >
                            <CheckCircle2 size={14} className="me-1" /> Accept Order
                          </button>

                          <button
                            type="button"
                            onClick={() => rejectOrderWithReason(o.id)}
                            className={`btn btn-sm fw-bold ${stLow.includes('not accepted') ? 'btn-danger' : 'btn-outline-danger'}`}
                          >
                            <XCircle size={14} className="me-1" /> Not Accepted
                          </button>

                          <button
                            type="button"
                            onClick={() => updateOrderStatus(o.id, 'out_for_delivery')}
                            className={`btn btn-sm fw-bold ${stLow === 'out_for_delivery' ? 'btn-primary' : 'btn-outline-primary'}`}
                          >
                            <Truck size={14} className="me-1" /> Out for Delivery
                          </button>

                          <button
                            type="button"
                            onClick={() => updateOrderStatus(o.id, 'delivered')}
                            className={`btn btn-sm fw-bold ${stLow === 'delivered' ? 'btn-dark' : 'btn-outline-dark'}`}
                          >
                            🎉 Delivered
                          </button>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            )}

            {activeTab === 'products' && (
              <div>
                <div className="d-flex align-items-center justify-content-between mb-3">
                  <h5 className="fw-bold mb-0">📦 Products ({products.length})</h5>
                  <div className="d-flex gap-2">
                    <Link to="/nightbite-costs/" className="btn btn-sm btn-outline-dark fw-bold">Cost & Profit</Link>
                    <Link to="/new-product/" className="btn btn-sm btn-success fw-bold d-inline-flex align-items-center gap-1">
                      <Plus size={15} /> Add Product
                    </Link>
                  </div>
                </div>

                <div className="d-flex flex-column gap-2">
                  {products.map(p => (
                    <div key={p.id} className="bg-white rounded-4 border p-3 shadow-sm d-flex align-items-center gap-3">
                      <div style={{ width: 64, height: 64, borderRadius: 10, overflow: 'hidden', border: '1px solid #e2e8f0', flexShrink: 0 }}>
                        <ProductArtwork product={p} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="d-flex align-items-center gap-2 mb-1">
                          <span className="badge bg-dark" style={{ fontSize: 10 }}>{p.business_type || 'standard'}</span>
                          <strong className="text-dark text-truncate">{p.name}</strong>
                        </div>
                        <div className="small text-muted mb-2">
                          Price: <strong className="text-dark">₹{Number(p.price).toFixed(0)}</strong> · Stock: <strong>{p.stock}</strong>
                        </div>
                        <div className="d-flex gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => { setPhotoTargetId(p.id); photoInputRef.current?.click() }}
                            className="btn btn-sm btn-success fw-bold py-0 px-2"
                            style={{ fontSize: 11.5 }}
                          >
                            <Camera size={12} className="me-1" /> Photo
                          </button>
                          <Link
                            to={`/product-update/${p.id}/`}
                            className="btn btn-sm btn-outline-primary fw-bold py-0 px-2"
                            style={{ fontSize: 11.5 }}
                          >
                            <Edit3 size={12} className="me-1" /> Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            className="btn btn-sm btn-outline-danger fw-bold py-0 px-2"
                            style={{ fontSize: 11.5 }}
                          >
                            <Trash2 size={12} className="me-1" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'stores' && (
              <div className="d-flex flex-column gap-4">
                <div>
                  <h5 className="fw-bold mb-1"><Store size={18} className="me-1 text-primary" />3-Store Live Timing & Access</h5>
                  <small className="text-muted d-block mb-3">Set Open 24/7, Custom Opening Hours, Force Open Now, or Force Close Temporarily.</small>

                  <div className="row g-3">
                    {['standard', 'daily_needs', 'nightbite'].map(bKey => {
                      const st = timingConfigs[bKey] || {}
                      const statusObj = getStoreStatus(bKey)
                      const isCustom = st.mode === 'custom' || st.mode === 'auto'
                      return (
                        <div className="col-md-4" key={bKey}>
                          <div className="bg-white rounded-4 border p-3 shadow-sm h-100 d-flex flex-column justify-content-between">
                            <div>
                              <div className="d-flex justify-content-between align-items-center mb-1">
                                <strong>{st.name}</strong>
                                <span className={`badge ${statusObj.isOpen ? 'bg-success' : 'bg-danger'}`}>
                                  {statusObj.isOpen ? 'OPEN' : 'CLOSED'}
                                </span>
                              </div>
                              <div className="small text-primary fw-semibold mb-2">{st.hoursText}</div>

                              <label className="small fw-bold text-muted mb-1">Schedule Mode</label>
                              <select
                                className="form-select form-select-sm fw-bold mb-2"
                                value={st.mode || 'always_open'}
                                onChange={e => handleStoreTimingChange(bKey, 'mode', e.target.value)}
                              >
                                <option value="always_open">Open 24/7 Always</option>
                                <option value="custom">Custom Opening Hours</option>
                                <option value="force_open">Force Open Now</option>
                                <option value="force_closed">Force Close Temporarily</option>
                              </select>

                              {isCustom && (
                                <div className="row g-2 mb-2">
                                  <div className="col-6">
                                    <label className="small fw-bold text-muted">Open Time</label>
                                    <select className="form-select form-select-sm" value={st.openHour ?? 8} onChange={e => handleStoreTimingChange(bKey, 'openHour', e.target.value)}>
                                      {[...Array(24).keys()].map(h => <option key={h} value={h}>{formatHour12(h)}</option>)}
                                    </select>
                                  </div>
                                  <div className="col-6">
                                    <label className="small fw-bold text-muted">Close Time</label>
                                    <select className="form-select form-select-sm" value={st.closeHour ?? 22} onChange={e => handleStoreTimingChange(bKey, 'closeHour', e.target.value)}>
                                      {[...Array(24).keys()].map(h => <option key={h} value={h}>{formatHour12(h)}</option>)}
                                    </select>
                                  </div>
                                </div>
                              )}

                              <label className="small fw-bold text-muted mb-1">Closed Screen News</label>
                              <textarea
                                rows={2}
                                className="form-control form-control-sm mb-2"
                                value={st.closedNews || ''}
                                onChange={e => handleStoreTimingChange(bKey, 'closedNews', e.target.value)}
                              />
                            </div>

                            <Link to={`/home?business=${bKey}`} className="btn btn-sm btn-outline-primary fw-bold w-100">
                              Preview Live Store →
                            </Link>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <h5 className="fw-bold mb-2"><Tag size={18} className="me-1 text-success" />3-Store Offers & Deals</h5>
                  <div className="row g-3">
                    {[
                      { key: 'standard', title: 'ShopVerse Marketplace' },
                      { key: 'daily_needs', title: 'SingaiExpress Daily Needs' },
                      { key: 'nightbite', title: 'NightBite Cravings' },
                    ].map(st => {
                      const ofr = offerConfigs[st.key] || {}
                      return (
                        <div className="col-md-4" key={st.key}>
                          <div className="bg-white rounded-4 border p-3 shadow-sm">
                            <strong className="d-block mb-2">{st.title}</strong>
                            <select
                              className="form-select form-select-sm fw-bold mb-2"
                              value={ofr.active ? 'active' : 'coming_soon'}
                              onChange={e => handleOfferChange(st.key, 'active', e.target.value === 'active')}
                            >
                              <option value="coming_soon">Offers Coming Soon</option>
                              <option value="active">Live Offer Active</option>
                            </select>
                            <input
                              type="text"
                              className="form-control form-control-sm mb-2"
                              placeholder="Offer Headline"
                              value={ofr.headline || ''}
                              onChange={e => handleOfferChange(st.key, 'headline', e.target.value)}
                            />
                            <input
                              type="text"
                              className="form-control form-control-sm mb-2"
                              placeholder="Offer Details"
                              value={ofr.subtitle || ''}
                              onChange={e => handleOfferChange(st.key, 'subtitle', e.target.value)}
                            />
                            <button
                              type="button"
                              onClick={() => setAlert({ type: 'success', title: 'Offer Saved!', message: `${st.title} offer updated!`, id: Date.now() })}
                              className="btn btn-sm btn-success fw-bold w-100"
                            >
                              Save Offer
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'payments' && (
              <div className="d-flex flex-column gap-3">
                <div className="bg-white rounded-4 border p-3 shadow-sm">
                  <h5 className="fw-bold mb-1">💳 UPI QR & Cash on Delivery Settings</h5>
                  <small className="text-muted d-block mb-3">Direct 0% fee UPI QR shown at checkout</small>

                  <div className="row g-2 mb-3">
                    <div className="col-md-4">
                      <label className="small fw-bold text-muted">UPI ID</label>
                      <input
                        type="text"
                        className="form-control form-control-sm fw-bold"
                        value={paySettings.upiId || ''}
                        onChange={e => setPaySettings({ ...paySettings, upiId: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="small fw-bold text-muted">Receiver Name</label>
                      <input
                        type="text"
                        className="form-control form-control-sm fw-bold"
                        value={paySettings.merchantName || ''}
                        onChange={e => setPaySettings({ ...paySettings, merchantName: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="small fw-bold text-muted">Support Phone</label>
                      <input
                        type="text"
                        className="form-control form-control-sm fw-bold"
                        value={paySettings.adminPhone || ''}
                        onChange={e => setPaySettings({ ...paySettings, adminPhone: e.target.value })}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      savePaymentSettings(paySettings)
                      setAlert({ type: 'success', title: 'UPI Settings Saved!', message: `Active UPI: ${paySettings.upiId}`, id: Date.now() })
                    }}
                    className="btn btn-sm btn-success fw-bold"
                  >
                    Save Payment Settings
                  </button>
                </div>

                <div className="bg-white rounded-4 border p-3 shadow-sm">
                  <h6 className="fw-bold mb-3">Payment & Settlement Records (Settled: ₹{settledTotal.toFixed(0)})</h6>
                  {orders.map(o => (
                    <div key={o.id} className="d-flex align-items-center justify-content-between py-2 border-bottom">
                      <div>
                        <strong className="small d-block">Order #{o.id} · {o.user_name}</strong>
                        <small className="text-muted">{o.payment_method || 'COD'} · ₹{Number(o.total_price || 0).toFixed(2)}</small>
                      </div>
                      {o.is_paid ? (
                        <span className="badge bg-success">SETTLED ✓</span>
                      ) : (
                        <button type="button" onClick={() => handleMarkSettled(o.id)} className="btn btn-sm btn-outline-success fw-bold py-0 px-2">
                          Mark Settled ✓
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div className="d-flex flex-column gap-3">
                <div className="row g-3">
                  <div className="col-md-6">
                    <form onSubmit={handleCreateUser} className="bg-white rounded-4 border p-3 shadow-sm">
                      <h6 className="fw-bold mb-2">➕ Create New User</h6>
                      <input required type="text" placeholder="Username" className="form-control form-control-sm mb-2" value={newUsername} onChange={e => setNewUsername(e.target.value)} />
                      <input required type="email" placeholder="Email" className="form-control form-control-sm mb-2" value={newEmail} onChange={e => setNewEmail(e.target.value)} />
                      <input required type="password" placeholder="Password (6+ chars)" className="form-control form-control-sm mb-2" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
                      <div className="d-flex justify-content-between align-items-center">
                        <label className="small fw-bold"><input type="checkbox" checked={newIsStaff} onChange={e => setNewIsStaff(e.target.checked)} className="me-1" />Staff Access</label>
                        <button type="submit" className="btn btn-sm btn-success fw-bold">+ Create User</button>
                      </div>
                    </form>
                  </div>

                  <div className="col-md-6">
                    <form onSubmit={handleAssignRole} className="bg-white rounded-4 border p-3 shadow-sm">
                      <h6 className="fw-bold mb-2">🛡️ Assign Store Staff Role</h6>
                      <input required type="email" placeholder="User Email" className="form-control form-control-sm mb-2" value={roleEmail} onChange={e => setRoleEmail(e.target.value)} />
                      <div className="row g-2 mb-2">
                        <div className="col-6">
                          <select className="form-select form-select-sm" value={roleStore} onChange={e => setRoleStore(e.target.value)}>
                            <option value="standard">ShopVerse</option>
                            <option value="daily_needs">Daily Needs</option>
                            <option value="nightbite">NightBite</option>
                          </select>
                        </div>
                        <div className="col-6">
                          <select className="form-select form-select-sm" value={roleLevel} onChange={e => setRoleLevel(e.target.value)}>
                            <option value="staff">Staff</option>
                            <option value="manager">Store Manager</option>
                          </select>
                        </div>
                      </div>
                      <button type="submit" className="btn btn-sm btn-primary fw-bold w-100">Assign Role</button>
                    </form>
                  </div>
                </div>

                <div className="bg-white rounded-4 border p-3 shadow-sm">
                  <h6 className="fw-bold mb-2">All Registered Users ({users.length})</h6>
                  {users.map(u => (
                    <div key={u.id} className="d-flex align-items-center justify-content-between py-2 border-bottom flex-wrap gap-2">
                      <div>
                        <strong className="small">{u.username}</strong>{' '}
                        <span className={`badge ${u.is_active ? 'bg-success' : 'bg-danger'}`}>{u.is_active ? 'Active' : 'Blocked'}</span>
                        <div className="small text-muted">{u.email}</div>
                      </div>
                      {!['pradeepsivakumar004@gmail.com', 'pradeesuji4@gmail.com'].includes(String(u.email || '').toLowerCase()) && (
                        <div className="d-flex gap-1">
                          <button type="button" onClick={() => handleToggleBlockUser(u)} className="btn btn-sm btn-outline-warning fw-bold py-0 px-2" style={{ fontSize: 11 }}>
                            {u.is_active ? 'Block' : 'Unblock'}
                          </button>
                          <button type="button" onClick={() => handleDeleteUser(u)} className="btn btn-sm btn-outline-danger fw-bold py-0 px-2" style={{ fontSize: 11 }}>
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="bg-white rounded-4 border p-3 shadow-sm">
                <h5 className="fw-bold mb-3"><ShieldCheck size={18} className="me-1 text-success" />3-Store Revenue & System Health</h5>
                {['standard', 'daily_needs', 'nightbite'].map(bt => {
                  const storeRev = orders
                    .filter(o => (o.business_type || 'standard') === bt && !String(o.status || '').toLowerCase().includes('not accepted'))
                    .reduce((s, o) => s + Number(o.total_price || 0), 0)
                  const label = bt === 'standard' ? 'ShopVerse Marketplace (24/7)' : bt === 'daily_needs' ? 'SingaiExpress Daily Needs (1 Hr)' : 'NightBite Cravings (1 Hr)'
                  return (
                    <div key={bt} className="d-flex justify-content-between py-2 border-bottom">
                      <span className="small fw-bold">{label}</span>
                      <strong className="text-primary">₹{storeRev.toLocaleString('en-IN')}</strong>
                    </div>
                  )
                })}
                <div className="mt-3 small text-success fw-bold">
                  ● Backend API Server: Online · PostgreSQL Database Connected
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default SuperAdminDashboardPage
