import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import { Crown, Users, ShieldCheck, Package, ShoppingCart, CreditCard, Settings, BarChart3, Server, ChevronDown, ChevronRight } from 'lucide-react'
import { AuthAlertPopup } from '../utils/authAlert'
import { compressImageFile } from '../utils/imageCompress'
import { getStoreConfigs, saveStoreConfig, formatHour12 } from '../utils/storeTiming'
import { getStoreOffers, saveStoreOffer } from '../utils/storeOffers'
import { getDeliveryAreas, saveDeliveryAreas } from '../utils/deliveryAreas'
import { getPaymentSettings, savePaymentSettings } from '../utils/paymentSettings'
import { SINGAMPUNARI_CENTER, getDeliveryRadiusKm, setDeliveryRadiusKm } from '../utils/singampunariRadius'

const getApiBase = () => {
  if (process.env.REACT_APP_API_URL) return process.env.REACT_APP_API_URL.replace(/\/$/, '');
  const host = ['singaiexpress', 'onrender', 'com'].join('.');
  return ['https', host].join('://');
};


const MODULES = [
  { id: 'users', title: 'User Management', desc: 'Create, edit, block, delete users', icon: Users },
  { id: 'roles', title: 'Role & Permission Management', desc: 'Create roles and assign permissions', icon: ShieldCheck },
  { id: 'products', title: 'Product Management', desc: 'Add, edit, delete all products', icon: Package },
  { id: 'orders', title: 'Order Management', desc: 'View and manage all orders', icon: ShoppingCart },
  { id: 'payments', title: 'Payment Management', desc: 'View payment records and refunds', icon: CreditCard },
  { id: 'settings', title: 'Website Settings', desc: 'Manage all website configurations', icon: Settings },
  { id: 'analytics', title: 'Reports & Analytics', desc: 'Access all business reports', icon: BarChart3 },
  { id: 'system', title: 'System Management', desc: 'Manage system-level operations', icon: Server },
]

function SuperAdminDashboardPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeMod, setActiveMod] = useState('users')
  const [alert, setAlert] = useState(null)

  const [newUsername, setNewUsername] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newIsStaff, setNewIsStaff] = useState(false)

  const [roleEmail, setRoleEmail] = useState('')
  const [roleStore, setRoleStore] = useState('standard')
  const [roleName, setRoleName] = useState('staff')

  const getToken = () => {
    if (userInfo?.token) return userInfo.token
    try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' }
  }
  const authHeader = { headers: { Authorization: `Bearer ${getToken()}` } }

  const loadData = async () => {
    if (!userInfo?.token) return
    setLoading(true)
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
      setAlert({ type: 'error', title: 'Access Denied', message: err.response?.data?.detail || 'SuperAdmin access required.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const isAdminUser = Boolean(
      userInfo?.is_superuser || userInfo?.admin || userInfo?.is_staff || ["pradeepsivakumar004@gmail.com","pradeesuji4@gmail.com"].includes(String(userInfo?.email || "").toLowerCase())
    )
    if (!isAdminUser) {
      history.replace('/home?business=standard')
      return
    }
    loadData()
    const sv_admin_order_poller = setInterval(() => {
      axios.get(`${getApiBase()}/account/superadmin/overview/`, authHeader)
        .then(r => {
          setData(r.data)
          const ord = r.data?.orders || []
          if (ord.length > 0) {
            const lid = Number(ord[0].id || 0)
            const pid = Number(localStorage.getItem('sv_last_seen_order_id') || 0)
            if (pid > 0 && lid > pid) {
              playNewOrderRingtone()
              setAlert({
                type: 'success',
                title: `🔔 NEW ORDER #${lid} RECEIVED!`,
                message: `${ord[0].customer_name || 'Customer'} placed a new order (₹${ord[0].total_price})`,
                id: Date.now(),
              })
            }
            if (lid > pid) localStorage.setItem('sv_last_seen_order_id', String(lid))
          }
        })
        .catch(() => {})
    }, 12000)
    return () => clearInterval(sv_admin_order_poller)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInfo, history])

  const runAction = async (payload, onSuccessReset = null) => {
    try {
      const res = await axios.post(`${getApiBase()}/account/superadmin/action/`, payload, authHeader)
      setAlert({ type: 'success', title: 'Success', message: res.data.detail, id: Date.now() })
      if (onSuccessReset) onSuccessReset()
      loadData()
    const sv_admin_order_poller = setInterval(() => {
      axios.get(`${getApiBase()}/account/superadmin/overview/`, authHeader)
        .then(r => {
          setData(r.data)
          const ord = r.data?.orders || []
          if (ord.length > 0) {
            const lid = Number(ord[0].id || 0)
            const pid = Number(localStorage.getItem('sv_last_seen_order_id') || 0)
            if (pid > 0 && lid > pid) {
              playNewOrderRingtone()
              setAlert({
                type: 'success',
                title: `🔔 NEW ORDER #${lid} RECEIVED!`,
                message: `${ord[0].customer_name || 'Customer'} placed a new order (₹${ord[0].total_price})`,
                id: Date.now(),
              })
            }
            if (lid > pid) localStorage.setItem('sv_last_seen_order_id', String(lid))
          }
        })
        .catch(() => {})
    }, 12000)
    return () => clearInterval(sv_admin_order_poller)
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
      setAlert({ type: 'success', title: 'Product Deleted', message: `${prodName} removed.`, id: Date.now() })
      loadData()
    const sv_admin_order_poller = setInterval(() => {
      axios.get(`${getApiBase()}/account/superadmin/overview/`, authHeader)
        .then(r => {
          setData(r.data)
          const ord = r.data?.orders || []
          if (ord.length > 0) {
            const lid = Number(ord[0].id || 0)
            const pid = Number(localStorage.getItem('sv_last_seen_order_id') || 0)
            if (pid > 0 && lid > pid) {
              playNewOrderRingtone()
              setAlert({
                type: 'success',
                title: `🔔 NEW ORDER #${lid} RECEIVED!`,
                message: `${ord[0].customer_name || 'Customer'} placed a new order (₹${ord[0].total_price})`,
                id: Date.now(),
              })
            }
            if (lid > pid) localStorage.setItem('sv_last_seen_order_id', String(lid))
          }
        })
        .catch(() => {})
    }, 12000)
    return () => clearInterval(sv_admin_order_poller)
    } catch (err) {
      setAlert({ type: 'error', title: 'Delete Failed', message: err.response?.data?.detail || 'Could not delete.', id: Date.now() })
    }
  }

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

  const handleRejectOrderWithReason = (orderId) => {
    const reason = window.prompt(
      'Enter reason why this order cannot be accepted (shown to customer):',
      'Product currently out of stock'
    )
    if (reason === null) return
    const cleanReason = reason.trim() || 'Product currently out of stock'
    handleOrderStatusChange(orderId, `Not Accepted: ${cleanReason}`)
  }

  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      await axios.post(`${getApiBase()}/account/order-status/${orderId}/`, { status: newStatus }, authHeader)
      setAlert({ type: 'success', title: 'Order Updated', message: `Order #${orderId} -> ${newStatus.toUpperCase()}`, id: Date.now() })
      loadData()
    const sv_admin_order_poller = setInterval(() => {
      axios.get(`${getApiBase()}/account/superadmin/overview/`, authHeader)
        .then(r => {
          setData(r.data)
          const ord = r.data?.orders || []
          if (ord.length > 0) {
            const lid = Number(ord[0].id || 0)
            const pid = Number(localStorage.getItem('sv_last_seen_order_id') || 0)
            if (pid > 0 && lid > pid) {
              playNewOrderRingtone()
              setAlert({
                type: 'success',
                title: `🔔 NEW ORDER #${lid} RECEIVED!`,
                message: `${ord[0].customer_name || 'Customer'} placed a new order (₹${ord[0].total_price})`,
                id: Date.now(),
              })
            }
            if (lid > pid) localStorage.setItem('sv_last_seen_order_id', String(lid))
          }
        })
        .catch(() => {})
    }, 12000)
    return () => clearInterval(sv_admin_order_poller)
    } catch (err) {
      setAlert({ type: 'error', title: 'Update Failed', message: err.response?.data?.detail || 'Could not update order.', id: Date.now() })
    }
  }

  const handleStoreTimingUpdate = (bType, field, value) => {
    const isNumeric = field === 'openHour' || field === 'closeHour'
    const updated = { ...timingConfigs[bType], [field]: isNumeric ? Number(value) : value }
    const savedAll = saveStoreConfig(bType, updated)
    setTimingConfigs(savedAll)
    setAlert({ type: 'success', title: 'Store Timing Updated!', message: `${savedAll[bType].name} updated!`, id: Date.now() })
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
      setAlert({ type: 'success', title: 'Photo Uploaded!', message: `Photo saved for "${prodName}"!`, id: Date.now() })
      loadData()
    const sv_admin_order_poller = setInterval(() => {
      axios.get(`${getApiBase()}/account/superadmin/overview/`, authHeader)
        .then(r => {
          setData(r.data)
          const ord = r.data?.orders || []
          if (ord.length > 0) {
            const lid = Number(ord[0].id || 0)
            const pid = Number(localStorage.getItem('sv_last_seen_order_id') || 0)
            if (pid > 0 && lid > pid) {
              playNewOrderRingtone()
              setAlert({
                type: 'success',
                title: `🔔 NEW ORDER #${lid} RECEIVED!`,
                message: `${ord[0].customer_name || 'Customer'} placed a new order (₹${ord[0].total_price})`,
                id: Date.now(),
              })
            }
            if (lid > pid) localStorage.setItem('sv_last_seen_order_id', String(lid))
          }
        })
        .catch(() => {})
    }, 12000)
    return () => clearInterval(sv_admin_order_poller)
    } catch (err) {
      setAlert({ type: 'error', title: 'Upload Failed', message: err.response?.data?.detail || 'Could not upload photo.', id: Date.now() })
    }
  }

  const [timingConfigs, setTimingConfigs] = useState(() => getStoreConfigs())
  const [deliveryRadiusKm, setDeliveryRadiusKmState] = useState(() => getDeliveryRadiusKm())
  const [offerConfigs, setOfferConfigs] = useState(() => getStoreOffers())
  const [deliveryAreas, setDeliveryAreas] = useState(() => getDeliveryAreas())
  const [paySettings, setPaySettings] = useState(() => getPaymentSettings())
  const [newAreaInput, setNewAreaInput] = useState('')

  const handleTimingChange = (bKey, field, val) => {
    const parsedVal = (field === 'openHour' || field === 'closeHour') ? Number(val) : val
    const updated = { ...timingConfigs[bKey], [field]: parsedVal }
    const allSaved = saveStoreConfig(bKey, updated)
    setTimingConfigs(allSaved)
    setAlert({
      type: 'success',
      title: 'Store Status Updated!',
      message: `${allSaved[bKey].name} is now set to "${parsedVal === 'always_open' ? 'Force Open Now' : parsedVal === 'force_closed' ? 'Force Closed' : 'Auto Schedule'}"`,
      id: Date.now(),
    })
  }

  const handleOfferFieldChange = (bType, field, value) => {
    const updated = { ...offerConfigs[bType], [field]: value }
    setOfferConfigs(saveStoreOffer(bType, updated))
  }

  const handleSaveOfferToast = (storeName) => {
    setAlert({ type: 'success', title: 'Offer Updated!', message: `Live offer settings saved for ${storeName}.`, id: Date.now() })
  }

  const handleAddDeliveryArea = (e) => {
    e.preventDefault()
    const trimmed = newAreaInput.trim()
    if (!trimmed) return
    const updated = saveDeliveryAreas([...deliveryAreas, trimmed])
    setDeliveryAreas(updated)
    setNewAreaInput('')
    setAlert({ type: 'success', title: 'Delivery Area Added', message: `"${trimmed}" is now live in the store header!`, id: Date.now() })
  }

  const handleRemoveDeliveryArea = (areaName) => {
    if (deliveryAreas.length <= 1) {
      setAlert({ type: 'error', title: 'Cannot Remove', message: 'At least 1 delivery area is required.', id: Date.now() })
      return
    }
    const updated = saveDeliveryAreas(deliveryAreas.filter(a => a !== areaName))
    setDeliveryAreas(updated)
    setAlert({ type: 'info', title: 'Area Removed', message: `"${areaName}" removed from delivery list.`, id: Date.now() })
  }

  const handlePaySettingChange = (field, val) => {
    setPaySettings(savePaymentSettings({ [field]: val }))
  }

  if (loading) return <div className="container py-5 text-center"><h4>Loading SUPER ADMIN – Full Control...</h4></div>
  if (!data) return null

  const { summary, daily_sales = [], stores = [], users = [], memberships = [], products = [], orders = [] } = data
  const maxDailyRev = Math.max(...daily_sales.map(d => Number(d.revenue || 0)), 1)
  const maxStoreRev = Math.max(...stores.map(s => Number(s.revenue || 0)), 1)

  return (
    <div className="container pb-5" style={{ maxWidth: 960, animation: 'svCardEntrance 0.45s ease both' }}>
      <style>{`
        .sa-mod-card { transition: all 0.25s cubic-bezier(0.22, 1, 0.36, 1); cursor: pointer; }
        .sa-mod-card:hover { transform: translateY(-2px); box-shadow: 0 10px 22px -8px rgba(16, 185, 129, 0.25); }
        .sa-mod-card:active { transform: scale(0.985); }
        .sa-panel-fade { animation: svFadePanel 0.35s cubic-bezier(0.22, 1, 0.36, 1) both; }
        @keyframes svFadePanel { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* TOP MASTER CARD */}
      <div className="rounded-4 border shadow-sm p-3 p-md-4 mb-4" style={{ background: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)' }}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-3 mb-3 border-bottom" style={{ paddingRight: 52 }}>
          <div className="d-flex align-items-center gap-3">
            <div style={{ width: 46, height: 46, borderRadius: 14, background: '#fef3c7', color: '#eab308', display: 'grid', placeItems: 'center', boxShadow: '0 6px 14px rgba(234,179,8,0.2)' }}>
              <Crown size={25} />
            </div>
            <div>
              <h4 className="fw-bold mb-0 text-dark" style={{ lineHeight: 1.2 }}>SUPER ADMIN – Full Control</h4>
              <small className="text-muted">Tap any module below to open its sub-works</small>
            </div>
          </div>
          <span className="badge rounded-pill px-3 py-2 fw-bold" style={{ background: '#dcfce7', color: '#15803d', fontSize: 13 }}>
            All Access
          </span>
        </div>

        <div className="d-flex flex-column gap-2">
          {MODULES.map(m => {
            const Icon = m.icon
            const isSelected = activeMod === m.id
            return (
              <div
                key={m.id}
                onClick={() => setActiveMod(m.id)}
                role="button"
                tabIndex={0}
                className="sa-mod-card d-flex align-items-center justify-content-between p-3 rounded-3 border"
                style={{
                  background: isSelected ? '#ecfdf5' : '#ffffff',
                  borderColor: isSelected ? '#10b981' : '#e2e8f0',
                }}
              >
                <div className="d-flex align-items-center gap-3">
                  <div style={{ color: '#059669' }}><Icon size={22} /></div>
                  <div>
                    <strong className="d-block text-dark" style={{ fontSize: 15.5 }}>{m.title}</strong>
                    <small className="text-muted">{m.desc}</small>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <span className="badge rounded-pill px-3 py-1 fw-bold" style={{ background: '#dcfce7', color: '#15803d', fontSize: 12.5 }}>
                    Allow
                  </span>
                  {isSelected ? <ChevronDown size={17} className="text-success" /> : <ChevronRight size={17} className="text-muted" />}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* SUB-WORKS WORKSPACE (MOBILE-OPTIMIZED CARDS + SMOOTH FADE) */}
      <div key={activeMod} className="sa-panel-fade bg-white rounded-4 border shadow-sm p-3 p-md-4">

        {/* 1. USER MANAGEMENT */}
        {activeMod === 'users' && (
          <div>
            <h5 className="fw-bold mb-3">👥 User Management — Create, Edit, Block & Delete</h5>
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
              {users.map(u => (
                <div key={u.id} className="p-3 rounded-3 border bg-light d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div>
                    <div className="d-flex align-items-center gap-2">
                      <strong>{u.username}</strong>
                      {u.is_superuser ? <span className="badge bg-warning text-dark">SuperAdmin</span> : (u.is_active ? <span className="badge bg-success">Active</span> : <span className="badge bg-danger">Blocked</span>)}
                    </div>
                    <div className="small text-muted">{u.email}</div>
                    <div className="small">📞 <strong>{u.phone}</strong> · {u.orders_count} orders · ₹{u.total_spent.toFixed(0)}</div>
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

        {/* 2. ROLE & PERMISSION MANAGEMENT */}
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

        {/* 3. PRODUCT MANAGEMENT */}
        {activeMod === 'products' && (
          <div>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h5 className="fw-bold mb-0">📦 Product Management ({products.length})</h5>
              <div className="d-flex gap-2">
                <Link to="/new-product/" className="btn btn-sm btn-success fw-bold">+ Add Product</Link>
                <Link to="/nightbite-costs/" className="btn btn-sm btn-outline-dark fw-bold">Cost & Profit</Link>
              </div>
            </div>
            <div className="d-flex flex-column gap-2">
              {products.length === 0 ? <p className="text-muted text-center py-3">No products yet. Tap "+ Add Product" above!</p> : products.map(p => (
                <div key={p.id} className="p-3 rounded-3 border bg-light d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div className="d-flex align-items-center gap-3">
                    <div style={{ width: 52, height: 52, borderRadius: 10, overflow: 'hidden', background: '#e2e8f0', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {p.image ? (
                        <img src={p.image} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <span className="fw-bold text-muted small">No Pic</span>
                      )}
                    </div>
                    <div>
                      <span className="badge bg-secondary me-2">{p.business_type}</span><strong>{p.name}</strong>
                      <div className="small text-muted">Price: ₹{p.price.toFixed(0)} · Cost: ₹{p.total_cost.toFixed(0)} · Profit: <strong className="text-success">₹{p.profit.toFixed(0)}</strong> · Stock: {p.stock}</div>
                    </div>
                  </div>
                  <div className="d-flex flex-wrap gap-2">
                    <label className="btn btn-sm btn-success fw-bold mb-0" style={{ cursor: 'pointer' }}>
                      📷 Photo
                      <input type="file" accept="image/*" hidden onChange={e => handleDirectPhotoUpload(p.id, p.name, e.target.files[0])} />
                    </label>
                    <Link to={`/product-update/${p.id}/`} className="btn btn-sm btn-outline-primary">Edit</Link>
                    <button onClick={() => handleDeleteProduct(p.id, p.name)} className="btn btn-sm btn-outline-danger">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. ORDER MANAGEMENT */}
        {activeMod === 'orders' && (
          <div>
            <h5 className="fw-bold mb-3">🛒 Order Management ({orders.length})</h5>
            <div className="d-flex flex-column gap-2">
              {orders.length === 0 ? <p className="text-muted text-center">No orders yet.</p> : orders.map(o => (
                <div key={o.id} className="p-3 rounded-3 border bg-light d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div style={{ maxWidth: '72%' }}>
                    <strong>#{o.id} · {o.customer_name}</strong> <span className="badge bg-info text-dark">{o.business_type}</span>{' '}
                    <span className={`badge ${o.paid_status ? 'bg-success' : 'bg-warning text-dark'}`}>
                      {o.paid_status ? 'PAID VERIFIED ✓' : (String(o.payment_reference || '').startsWith('UPI') ? '⏳ VERIFY UPI PAYMENT' : 'COD / PENDING')}
                    </span>
                    <div className="small text-primary fw-bold">📞 {o.customer_phone || 'Check Address'} · ₹{o.total_price.toFixed(2)}</div>
                    {o.payment_reference && <div className="small fw-bold text-indigo">🧾 Ref: {o.payment_reference}</div>}
                    <div className="small text-muted">📍 {o.address}</div>
                    <div className="small text-dark fw-semibold">🛍️ {o.items}</div>
                  </div>
                  <select className="form-select form-select-sm fw-bold" style={{ width: 'auto' }} value={o.status} onChange={e => handleOrderStatusChange(o.id, e.target.value)}>
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. PAYMENT MANAGEMENT */}
        {activeMod === 'payments' && (
          <div>
            <h5 className="fw-bold mb-3">💳 Payment & Money Transfer Records</h5>
            <div className="row g-2 mb-3">
              <div className="col-4"><div className="p-2 p-md-3 bg-light rounded-3 border"><small className="text-muted fw-bold">SETTLED</small><h5 className="text-success fw-bold mb-0">₹{summary.settled_transfers.toFixed(0)}</h5></div></div>
              <div className="col-4"><div className="p-2 p-md-3 bg-light rounded-3 border"><small className="text-muted fw-bold">PENDING</small><h5 className="text-warning fw-bold mb-0">₹{summary.pending_transfers.toFixed(0)}</h5></div></div>
              <div className="col-4"><div className="p-2 p-md-3 bg-light rounded-3 border"><small className="text-muted fw-bold">REFUNDS</small><h5 className="text-danger fw-bold mb-0">₹{summary.refunded_amount.toFixed(0)}</h5></div></div>
            </div>
            <div className="d-flex flex-column gap-2">
              {orders.map(o => (
                <div key={o.id} className="p-3 rounded-3 border bg-light d-flex justify-content-between align-items-center">
                  <div><strong>#{o.id} · {o.customer_name}</strong><div className="small text-muted">Ref: {o.payment_reference}</div></div>
                  <div className="text-end"><strong>₹{o.total_price.toFixed(2)}</strong><div><span className="badge bg-success">{o.status.toUpperCase()}</span></div></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. WEBSITE SETTINGS */}
        {activeMod === 'settings' && (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-3">
              
      {/* 5 KM SINGAMPUNARI DELIVERY RADIUS CONTROL */}
      <div className="bg-white rounded-4 border p-3 shadow-sm mb-3">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div>
            <h6 className="fw-bold mb-0 text-dark">📍 Delivery Radius Around Singampunari Bus Stand</h6>
            <small className="text-muted">Center: {SINGAMPUNARI_CENTER.name} · Current Limit: <strong>{deliveryRadiusKm} km</strong></small>
          </div>
          <div className="d-flex align-items-center gap-2">
            <input
              type="number"
              min="1"
              max="50"
              step="0.5"
              value={deliveryRadiusKm}
              onChange={(e) => setDeliveryRadiusKmState(e.target.value)}
              className="form-control form-control-sm fw-bold text-center"
              style={{ width: 80 }}
            />
            <span className="small fw-bold text-muted">KM</span>
            <button
              type="button"
              onClick={() => {
                const saved = setDeliveryRadiusKm(deliveryRadiusKm)
                setDeliveryRadiusKmState(saved)
                if (typeof setAlert === 'function') {
                  setAlert({ type: 'success', title: 'Delivery Radius Updated!', message: `Orders now accepted within ${saved} km of Singampunari Bus Stand.`, id: Date.now() })
                }
              }}
              className="btn btn-sm btn-primary fw-bold"
            >
              Save Radius
            </button>
          </div>
        </div>
      </div>

      <div>
                <h5 className="fw-bold mb-0">⚙️ 3-Store Live Timing & Access Control</h5>
                <small className="text-muted">Control opening hours, 24/7 mode, or instant open/close for all 3 stores.</small>
              </div>
            </div>
            <div className="row g-3">
              {['standard', 'daily_needs', 'nightbite'].map(bKey => {
                const cfg = timingConfigs[bKey] || {}
                return (
                  <div className="col-md-4" key={bKey}>
                    <div className="p-3 border rounded-3 bg-light h-100 d-flex flex-column justify-content-between">
                      <div>
                        <div className="d-flex justify-content-between align-items-start mb-2">
                          <h6 className="fw-bold mb-0">{cfg.name}</h6>
                          <span className={`badge ${cfg.mode === 'force_closed' ? 'bg-danger' : 'bg-success'}`}>
                            {cfg.mode === 'force_closed' ? 'CLOSED' : 'ACTIVE'}
                          </span>
                        </div>
                        <p className="small text-primary fw-bold mb-3">Current: {cfg.hoursText}</p>

                        <div className="mb-2">
                          <label className="form-label small fw-bold text-muted mb-1">Schedule Mode</label>
                          <select
                            className="form-select form-select-sm"
                            value={cfg.mode || 'scheduled'}
                            onChange={e => handleStoreTimingUpdate(bKey, 'mode', e.target.value)}
                          >
                            <option value="24_7">Open 24/7 Always</option>
                            <option value="scheduled">Custom Opening Hours</option>
                            <option value="force_open">Force Open Now</option>
                            <option value="force_closed">Force Close Temporarily</option>
                          </select>
                        </div>

                        {cfg.mode === 'scheduled' && (
                          <div className="row g-2 mb-3">
                            <div className="col-6">
                              <label className="form-label small fw-bold text-muted mb-1">Open Time</label>
                              <select
                                className="form-select form-select-sm"
                                value={cfg.startHour}
                                onChange={e => handleStoreTimingUpdate(bKey, 'startHour', e.target.value)}
                              >
                                {Array.from({ length: 24 }, (_, i) => (
                                  <option key={i} value={i}>{formatHour12(i)}</option>
                                ))}
                              </select>
                            </div>
                            <div className="col-6">
                              <label className="form-label small fw-bold text-muted mb-1">Close Time</label>
                              <select
                                className="form-select form-select-sm"
                                value={cfg.endHour}
                                onChange={e => handleStoreTimingUpdate(bKey, 'endHour', e.target.value)}
                              >
                                {Array.from({ length: 24 }, (_, i) => (
                                  <option key={i} value={i}>{formatHour12(i)}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                        )}
                      </div>

                      {bKey !== 'standard' && (
                        <div className="mb-2">
                          <label className="form-label small fw-bold text-muted mb-1">Closed Screen News / Update</label>
                          <textarea
                            rows={2}
                            className="form-control form-control-sm"
                            value={cfg.closedNews || ''}
                            onChange={e => handleStoreTimingUpdate(bKey, 'closedNews', e.target.value)}
                          />
                        </div>
                      )}
                      <Link to={`/home?business=${bKey}`} className="btn btn-sm btn-outline-primary fw-bold w-100 mt-2">
                        Preview Live Store →
                      </Link>
                    </div>
                  </div>
                )
              })}
            </div>
            <hr className="my-4" />
            <div className="mb-3">
              <h5 className="fw-bold mb-0">🎁 3-Store Offers & Deals Manager</h5>
              <small className="text-muted">Publish live offers for any of the 3 stores, or keep it as "Offers Coming Soon".</small>
            </div>
            <div className="row g-3">
              {[
                { key: 'standard', label: 'ShopVerse Marketplace' },
                { key: 'daily_needs', label: 'SingaiExpress Daily Needs' },
                { key: 'nightbite', label: 'NightBite Cravings' },
              ].map(st => {
                const off = offerConfigs[st.key] || {}
                return (
                  <div className="col-md-4" key={st.key}>
                    <div className="p-3 border rounded-3 bg-light h-100 d-flex flex-column justify-content-between">
                      <div>
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <h6 className="fw-bold mb-0">{st.label}</h6>
                          <span className={`badge ${off.active ? 'bg-success' : 'bg-secondary'}`}>
                            {off.active ? 'LIVE OFFER' : 'COMING SOON'}
                          </span>
                        </div>

                        <div className="mb-2">
                          <label className="form-label small fw-bold text-muted mb-1">Offer Status</label>
                          <select
                            className="form-select form-select-sm"
                            value={off.active ? 'live' : 'soon'}
                            onChange={e => handleOfferFieldChange(st.key, 'active', e.target.value === 'live')}
                          >
                            <option value="soon">Offers Coming Soon</option>
                            <option value="live">Publish Live Offer</option>
                          </select>
                        </div>

                        <div className="mb-2">
                          <label className="form-label small fw-bold text-muted mb-1">Offer Headline</label>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            value={off.title || ''}
                            placeholder="e.g. Flat 20% OFF Today!"
                            onChange={e => handleOfferFieldChange(st.key, 'title', e.target.value)}
                          />
                        </div>

                        <div className="mb-2">
                          <label className="form-label small fw-bold text-muted mb-1">Offer Details</label>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            value={off.subtitle || ''}
                            placeholder="e.g. On orders above ₹499 in Singampunari"
                            onChange={e => handleOfferFieldChange(st.key, 'subtitle', e.target.value)}
                          />
                        </div>

                        <div className="mb-2">
                          <label className="form-label small fw-bold text-muted mb-1">Promo Code (Optional)</label>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            value={off.code || ''}
                            placeholder="e.g. SINGAI20"
                            onChange={e => handleOfferFieldChange(st.key, 'code', e.target.value.toUpperCase())}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSaveOfferToast(st.label)}
                        className="btn btn-sm btn-success fw-bold w-100 mt-2"
                      >
                        Save Offer Settings
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
            <hr className="my-4" />
            <div className="mb-3">
              <h5 className="fw-bold mb-0">💳 UPI QR Code & Cash on Delivery Settings (0% Fee)</h5>
              <small className="text-muted">Set your own UPI ID for QR Scan & Pay and your WhatsApp number for instant order alerts.</small>
            </div>
            <div className="p-3 border rounded-3 bg-light mb-4">
              <div className="row g-2">
                <div className="col-md-4">
                  <label className="form-label small fw-bold text-muted mb-1">Your UPI ID (GPay / PhonePe)</label>
                  <input type="text" className="form-control form-control-sm" value={paySettings.upiId || ''} onChange={e => handlePaySettingChange('upiId', e.target.value)} placeholder="yourname@okaxis" />
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-bold text-muted mb-1">Shop / Receiver Name</label>
                  <input type="text" className="form-control form-control-sm" value={paySettings.merchantName || ''} onChange={e => handlePaySettingChange('merchantName', e.target.value)} />
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-bold text-muted mb-1">Admin WhatsApp (with 91)</label>
                  <input type="text" className="form-control form-control-sm" value={paySettings.adminWhatsapp || ''} onChange={e => handlePaySettingChange('adminWhatsapp', e.target.value)} placeholder="919876543210" />
                </div>
              </div>
              <button type="button" onClick={() => setAlert({ type: 'success', title: 'UPI & WhatsApp Saved!', message: 'Checkout QR Code & WhatsApp alerts updated!', id: Date.now() })} className="btn btn-sm btn-success fw-bold mt-2">
                Save UPI & Alert Settings
              </button>
            </div>
            <hr className="my-4" />
            <div className="mb-3">
              <h5 className="fw-bold mb-0">📍 Delivery Areas & Villages Manager</h5>
              <small className="text-muted">Add or remove villages/areas shown in the "Deliver to:" selector across all 3 stores.</small>
            </div>
            <div className="p-3 border rounded-3 bg-light">
              <form onSubmit={handleAddDeliveryArea} className="d-flex gap-2 mb-3" style={{ maxWidth: 460 }}>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Enter new village or area name (e.g. Eriyur)"
                  value={newAreaInput}
                  onChange={e => setNewAreaInput(e.target.value)}
                />
                <button type="submit" className="btn btn-sm btn-primary fw-bold px-3 text-nowrap">
                  + Add Area
                </button>
              </form>
              <div className="d-flex flex-wrap gap-2">
                {deliveryAreas.map(area => (
                  <span
                    key={area}
                    className="badge bg-white text-dark border d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill shadow-sm"
                    style={{ fontSize: 12 }}
                  >
                    <span>📍 {area}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveDeliveryArea(area)}
                      className="btn-close"
                      style={{ fontSize: 9 }}
                      aria-label={`Remove ${area}`}
                    />
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 7. REPORTS & ANALYTICS */}
        {activeMod === 'analytics' && (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">📈 Reports & Visual Analytics</h5>
              <button onClick={loadData} className="btn btn-sm btn-outline-success fw-bold">↻ Refresh</button>
            </div>
            <div className="row g-2 mb-4">
              <div className="col-6 col-md-3"><div className="p-3 rounded-3 bg-light border"><small className="text-muted fw-bold">REVENUE</small><h4 className="fw-bold text-primary mb-0">₹{summary.total_revenue.toFixed(0)}</h4></div></div>
              <div className="col-6 col-md-3"><div className="p-3 rounded-3 bg-light border"><small className="text-muted fw-bold">SETTLED</small><h4 className="fw-bold text-success mb-0">₹{summary.settled_transfers.toFixed(0)}</h4></div></div>
              <div className="col-6 col-md-3"><div className="p-3 rounded-3 bg-light border"><small className="text-muted fw-bold">COST</small><h4 className="fw-bold text-danger mb-0">₹{summary.total_cost.toFixed(0)}</h4></div></div>
              <div className="col-6 col-md-3"><div className="p-3 rounded-3 bg-light border"><small className="text-muted fw-bold">NET PROFIT</small><h4 className="fw-bold text-dark mb-0">₹{summary.net_profit.toFixed(0)}</h4></div></div>
            </div>
            <div className="row g-3">
              <div className="col-md-6">
                <div className="p-3 border rounded-3 h-100">
                  <h6 className="fw-bold mb-3">📅 Last 7 Days Sales Chart</h6>
                  <div className="d-flex align-items-end justify-content-between gap-2 pt-2" style={{ height: 150 }}>
                    {daily_sales.map(d => (
                      <div key={d.date} className="text-center flex-fill d-flex flex-column justify-content-end h-100">
                        <small className="fw-bold text-success" style={{ fontSize: 10 }}>₹{Math.round(d.revenue)}</small>
                        <div style={{ height: `${Math.max(10, Math.round((d.revenue / maxDailyRev) * 100))}%`, background: 'linear-gradient(180deg, #10b981, #059669)', borderRadius: '8px 8px 3px 3px', transition: 'height 0.5s ease' }} />
                        <small className="text-muted fw-bold mt-1" style={{ fontSize: 10 }}>{d.date}</small>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 border rounded-3 h-100">
                  <h6 className="fw-bold mb-3">🏪 3-Store Revenue Chart</h6>
                  {stores.map(st => (
                    <div key={st.business_type} className="mb-3">
                      <div className="d-flex justify-content-between small fw-bold mb-1">
                        <span>{st.name}</span>
                        <span>₹{st.revenue.toFixed(0)}</span>
                      </div>
                      <div style={{ height: 10, background: '#f1f5f9', borderRadius: 999 }}>
                        <div style={{ width: `${Math.max(6, Math.round((st.revenue / maxStoreRev) * 100))}%`, height: '100%', background: '#10b981', borderRadius: 999, transition: 'width 0.5s ease' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 8. SYSTEM MANAGEMENT */}
        {activeMod === 'system' && (
          <div>
            <h5 className="fw-bold mb-3">🗄️ System Management & Health</h5>
            <ul className="list-group">
              <li className="list-group-item d-flex justify-content-between"><span>Backend API Server</span><span className="badge bg-success">Online · 24/7 Active</span></li>
              <li className="list-group-item d-flex justify-content-between"><span>Password Security</span><span className="badge bg-primary text-wrap text-end" style={{ maxWidth: 185 }}>PBKDF2-SHA256 · 1M + Salt</span></li>
              <li className="list-group-item d-flex justify-content-between"><span>Total Users</span><strong>{summary.total_users}</strong></li>
              <li className="list-group-item d-flex justify-content-between"><span>Total Categories</span><strong>{summary.total_categories}</strong></li>
              <li className="list-group-item d-flex justify-content-between"><span>Total Products</span><strong>{summary.total_products}</strong></li>
            </ul>
          </div>
        )}

      </div>
    </div>
  )
}
export default SuperAdminDashboardPage