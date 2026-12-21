import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import { Crown, Users, ShieldCheck, Package, ShoppingCart, CreditCard, Settings, BarChart3, Server, ChevronDown, ChevronRight } from 'lucide-react'
import { AuthAlertPopup } from '../utils/authAlert'

const MODULES = [
  { id: 'users', title: 'User Management', desc: 'Create, edit, block, delete users', icon: Users, color: '#059669' },
  { id: 'roles', title: 'Role & Permission Management', desc: 'Create roles and assign permissions', icon: ShieldCheck, color: '#0284c7' },
  { id: 'products', title: 'Product Management', desc: 'Add, edit, delete all products', icon: Package, color: '#4f46e5' },
  { id: 'orders', title: 'Order Management', desc: 'View and manage all orders', icon: ShoppingCart, color: '#d97706' },
  { id: 'payments', title: 'Payment Management', desc: 'View payment records and refunds', icon: CreditCard, color: '#7c3aed' },
  { id: 'settings', title: 'Website Settings', desc: 'Manage all website configurations', icon: Settings, color: '#475569' },
  { id: 'analytics', title: 'Reports & Analytics', desc: 'Access all business reports', icon: BarChart3, color: '#e11d48' },
  { id: 'system', title: 'System Management', desc: 'Manage system-level operations', icon: Server, color: '#0f172a' },
]

function SuperAdminDashboardPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeMod, setActiveMod] = useState('users')
  const [alert, setAlert] = useState(null)

  // Create User form state
  const [newUsername, setNewUsername] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newIsStaff, setNewIsStaff] = useState(false)

  // Role assignment form state
  const [roleEmail, setRoleEmail] = useState('')
  const [roleStore, setRoleStore] = useState('standard')
  const [roleName, setRoleName] = useState('staff')

  const authHeader = { headers: { Authorization: `Bearer ${userInfo?.token}` } }

  const loadData = async () => {
    if (!userInfo?.token) return
    setLoading(true)
    try {
      const res = await axios.get('/account/superadmin/overview/', authHeader)
      setData(res.data)
    } catch (err) {
      setAlert({ type: 'error', title: 'Access Denied', message: err.response?.data?.detail || 'SuperAdmin access required.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!userInfo || !(userInfo.is_superuser || userInfo.admin || userInfo.is_staff)) {
      history.replace('/stores/')
      return
    }
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInfo, history])

  const runAction = async (payload, onSuccessReset = null) => {
    try {
      const res = await axios.post('/account/superadmin/action/', payload, authHeader)
      setAlert({ type: 'success', title: 'Success', message: res.data.detail, id: Date.now() })
      if (onSuccessReset) onSuccessReset()
      loadData()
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
      await axios.delete(`/api/product-delete/${prodId}/`, authHeader)
      setAlert({ type: 'success', title: 'Product Deleted', message: `${prodName} removed.`, id: Date.now() })
      loadData()
    } catch (err) {
      setAlert({ type: 'error', title: 'Delete Failed', message: err.response?.data?.detail || 'Could not delete.', id: Date.now() })
    }
  }

  const handleOrderStatusChange = async (orderId, newStatus) => {
    try {
      await axios.post(`/account/order-status/${orderId}/`, { status: newStatus }, authHeader)
      setAlert({ type: 'success', title: 'Order Updated', message: `Order #${orderId} -> ${newStatus.toUpperCase()}`, id: Date.now() })
      loadData()
    } catch (err) {
      setAlert({ type: 'error', title: 'Update Failed', message: err.response?.data?.detail || 'Could not update order.', id: Date.now() })
    }
  }

  if (loading) return <div className="container py-5 text-center"><h4>Loading SUPER ADMIN – Full Control...</h4></div>
  if (!data) return null

  const { summary, daily_sales = [], stores = [], users = [], memberships = [], products = [], orders = [] } = data
  const maxDailyRev = Math.max(...daily_sales.map(d => Number(d.revenue || 0)), 1)
  const maxStoreRev = Math.max(...stores.map(s => Number(s.revenue || 0)), 1)

  return (
    <div className="container pb-5" style={{ maxWidth: 960 }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      {/* EXACT REFERENCE CARD: SUPER ADMIN - FULL CONTROL */}
      <div className="rounded-4 border shadow-sm p-4 mb-4" style={{ background: '#f8fafc' }}>
        <div className="d-flex justify-content-between align-items-center pb-3 mb-3 border-bottom">
          <div className="d-flex align-items-center gap-3">
            <div style={{ width: 44, height: 44, borderRadius: 12, background: '#fef3c7', color: '#eab308', display: 'grid', placeItems: 'center' }}>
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

        {/* 8 FULL-CONTROL MODULES LIST */}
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
                className="d-flex align-items-center justify-content-between p-3 rounded-3 border"
                style={{
                  cursor: 'pointer',
                  background: isSelected ? '#ecfdf5' : '#ffffff',
                  borderColor: isSelected ? '#10b981' : '#e2e8f0',
                  transition: 'all 0.2s ease'
                }}
              >
                <div className="d-flex align-items-center gap-3">
                  <div style={{ color: '#059669' }}><Icon size={22} /></div>
                  <div>
                    <strong className="d-block text-dark" style={{ fontSize: 16 }}>{m.title}</strong>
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

      {/* SUB-WORKS WORKSPACE FOR ACTIVE MODULE */}
      <div className="bg-white rounded-4 border shadow-sm p-4">

        {/* 1. USER MANAGEMENT SUB-WORKS (CREATE, EDIT, BLOCK, DELETE) */}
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
              <div className="col-md-3"><input type="text" required className="form-control" placeholder="New Username" value={newUsername} onChange={e => setNewUsername(e.target.value)} /></div>
              <div className="col-md-3"><input type="email" required className="form-control" placeholder="User Email" value={newEmail} onChange={e => setNewEmail(e.target.value)} /></div>
              <div className="col-md-3"><input type="password" required className="form-control" placeholder="Password (6+ chars)" value={newPassword} onChange={e => setNewPassword(e.target.value)} /></div>
              <div className="col-md-3 d-flex gap-2 align-items-center">
                <label className="small fw-bold mb-0 d-flex align-items-center gap-1">
                  <input type="checkbox" checked={newIsStaff} onChange={e => setNewIsStaff(e.target.checked)} /> Staff
                </label>
                <button type="submit" className="btn btn-success fw-bold flex-fill">+ Create User</button>
              </div>
            </form>

            <div className="table-responsive">
              <table className="table align-middle">
                <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th>Sub-Works</th></tr></thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td><strong>{u.username}</strong><br /><small className="text-muted">{u.orders_count} orders · ₹{u.total_spent.toFixed(0)}</small></td>
                      <td>{u.email}</td>
                      <td className="fw-bold text-primary">{u.phone}</td>
                      <td>{u.is_active ? <span className="badge bg-success">Active</span> : <span className="badge bg-danger">Blocked</span>}</td>
                      <td>
                        {u.is_superuser ? <span className="badge bg-warning text-dark">SuperAdmin</span> : (
                          <div className="d-flex flex-wrap gap-1">
                            <button onClick={() => handleEditUser(u)} className="btn btn-sm btn-outline-primary">Edit</button>
                            <button onClick={() => runAction({ action: 'toggle_user_block', user_id: u.id })} className="btn btn-sm btn-outline-warning">
                              {u.is_active ? 'Block' : 'Unblock'}
                            </button>
                            <button onClick={() => { if (window.confirm(`Delete user ${u.username}?`)) runAction({ action: 'delete_user', user_id: u.id }) }} className="btn btn-sm btn-outline-danger">
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 2. ROLE & PERMISSION MANAGEMENT SUB-WORKS */}
        {activeMod === 'roles' && (
          <div>
            <h5 className="fw-bold mb-3">🛡️ Role & Permission Management</h5>
            <form onSubmit={e => { e.preventDefault(); runAction({ action: 'assign_role', email: roleEmail, business_type: roleStore, role: roleName }, () => setRoleEmail('')) }} className="row g-2 mb-4 p-3 bg-light rounded-3 border">
              <div className="col-md-4"><input type="email" required className="form-control" placeholder="User Email" value={roleEmail} onChange={e => setRoleEmail(e.target.value)} /></div>
              <div className="col-md-3">
                <select className="form-select" value={roleStore} onChange={e => setRoleStore(e.target.value)}>
                  <option value="standard">ShopVerse (24/7)</option>
                  <option value="daily_needs">SingaiExpress (8AM-8PM)</option>
                  <option value="nightbite">NightBite (4PM-10PM)</option>
                </select>
              </div>
              <div className="col-md-3">
                <select className="form-select" value={roleName} onChange={e => setRoleName(e.target.value)}>
                  <option value="staff">Staff</option>
                  <option value="manager">Manager</option>
                  <option value="store_admin">Store Admin</option>
                </select>
              </div>
              <div className="col-md-2"><button type="submit" className="btn btn-success w-100 fw-bold">Assign Role</button></div>
            </form>
            <div className="table-responsive">
              <table className="table align-middle">
                <thead><tr><th>User</th><th>Email</th><th>Store</th><th>Assigned Role</th><th>Action</th></tr></thead>
                <tbody>
                  {memberships.length === 0 ? <tr><td colSpan="5" className="text-muted text-center">No staff roles assigned yet.</td></tr> : memberships.map(m => (
                    <tr key={m.id}>
                      <td><strong>{m.username}</strong></td><td>{m.email}</td><td>{m.business_type}</td>
                      <td><span className="badge bg-primary">{m.role}</span></td>
                      <td><button onClick={() => runAction({ action: 'remove_role', membership_id: m.id })} className="btn btn-sm btn-outline-danger">Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. PRODUCT MANAGEMENT SUB-WORKS */}
        {activeMod === 'products' && (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">📦 Product Management ({products.length} Items)</h5>
              <div className="d-flex gap-2">
                <Link to="/new-product/" className="btn btn-sm btn-success fw-bold">+ Add New Product</Link>
                <Link to="/nightbite-costs/" className="btn btn-sm btn-outline-dark fw-bold">Cost & Profit Editor</Link>
              </div>
            </div>
            <div className="table-responsive">
              <table className="table align-middle">
                <thead><tr><th>Store</th><th>Product</th><th>Price</th><th>Cost</th><th>Profit</th><th>Stock</th><th>Actions</th></tr></thead>
                <tbody>
                  {products.length === 0 ? <tr><td colSpan="7" className="text-center text-muted py-3">No products yet. Click "+ Add New Product" to add items!</td></tr> : products.map(p => (
                    <tr key={p.id}>
                      <td><span className="badge bg-secondary">{p.business_type}</span></td>
                      <td><strong>{p.name}</strong><br /><small className="text-muted">{p.category_name}</small></td>
                      <td className="fw-bold">₹{p.price.toFixed(2)}</td>
                      <td>₹{p.total_cost.toFixed(2)}</td>
                      <td className="text-success fw-bold">₹{p.profit.toFixed(2)}</td>
                      <td>{p.stock}</td>
                      <td>
                        <Link to={`/product-update/${p.id}/`} className="btn btn-sm btn-outline-primary me-1">Edit</Link>
                        <button onClick={() => handleDeleteProduct(p.id, p.name)} className="btn btn-sm btn-outline-danger">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. ORDER MANAGEMENT SUB-WORKS */}
        {activeMod === 'orders' && (
          <div>
            <h5 className="fw-bold mb-3">🛒 Order Management ({orders.length} Orders)</h5>
            <div className="table-responsive">
              <table className="table align-middle">
                <thead><tr><th>Order</th><th>Store</th><th>Customer</th><th>Amount</th><th>Status Control</th><th>Date</th></tr></thead>
                <tbody>
                  {orders.map(o => (
                    <tr key={o.id}>
                      <td><strong>#{o.id}</strong></td>
                      <td><span className="badge bg-info text-dark">{o.business_type}</span></td>
                      <td>{o.customer_name}</td>
                      <td className="fw-bold">₹{o.total_price.toFixed(2)}</td>
                      <td>
                        <select className="form-select form-select-sm fw-bold" value={o.status} onChange={e => handleOrderStatusChange(o.id, e.target.value)}>
                          <option value="pending">Pending</option>
                          <option value="paid">Paid</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td><small>{o.created_at}</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. PAYMENT MANAGEMENT SUB-WORKS */}
        {activeMod === 'payments' && (
          <div>
            <h5 className="fw-bold mb-3">💳 Payment & Refund Records</h5>
            <div className="row g-3 mb-3">
              <div className="col-md-4"><div className="p-3 bg-light rounded-3 border"><small className="text-muted fw-bold">SETTLED TRANSFERS</small><h4 className="text-success fw-bold mb-0">₹{summary.settled_transfers.toFixed(2)}</h4></div></div>
              <div className="col-md-4"><div className="p-3 bg-light rounded-3 border"><small className="text-muted fw-bold">PENDING TRANSFERS</small><h4 className="text-warning fw-bold mb-0">₹{summary.pending_transfers.toFixed(2)}</h4></div></div>
              <div className="col-md-4"><div className="p-3 bg-light rounded-3 border"><small className="text-muted fw-bold">CANCELLED / REFUNDS</small><h4 className="text-danger fw-bold mb-0">₹{summary.refunded_amount.toFixed(2)}</h4></div></div>
            </div>
            <div className="table-responsive">
              <table className="table align-middle">
                <thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Payment Ref</th><th>Paid</th><th>Status</th></tr></thead>
                <tbody>
                  {orders.map(o => (
                    <tr key={o.id}>
                      <td>#{o.id}</td><td>{o.customer_name}</td><td className="fw-bold">₹{o.total_price.toFixed(2)}</td>
                      <td><code>{o.payment_reference}</code></td>
                      <td>{o.paid_status ? <span className="badge bg-success">Yes</span> : <span className="badge bg-secondary">No</span>}</td>
                      <td>{o.status.toUpperCase()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 6. WEBSITE SETTINGS SUB-WORKS */}
        {activeMod === 'settings' && (
          <div>
            <h5 className="fw-bold mb-3">⚙️ Website & Store Timing Configuration</h5>
            <div className="row g-3">
              {stores.map(st => (
                <div className="col-md-4" key={st.business_type}>
                  <div className="p-3 border rounded-3 bg-light">
                    <h6 className="fw-bold">{st.name}</h6>
                    <p className="small text-muted mb-2">Live IST Store Hours & Category Rules active.</p>
                    <Link to={`/home?business=${st.business_type}`} className="btn btn-sm btn-success">Open Live Store</Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. REPORTS & ANALYTICS SUB-WORKS */}
        {activeMod === 'analytics' && (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">📈 Reports & Visual Analytics</h5>
              <button onClick={loadData} className="btn btn-sm btn-outline-success fw-bold">↻ Refresh</button>
            </div>
            <div className="row g-3 mb-4">
              <div className="col-6 col-md-3"><div className="p-3 rounded-3 bg-light border"><small className="text-muted fw-bold">TOTAL REVENUE</small><h4 className="fw-bold text-primary mb-0">₹{summary.total_revenue.toFixed(2)}</h4></div></div>
              <div className="col-6 col-md-3"><div className="p-3 rounded-3 bg-light border"><small className="text-muted fw-bold">SETTLED</small><h4 className="fw-bold text-success mb-0">₹{summary.settled_transfers.toFixed(2)}</h4></div></div>
              <div className="col-6 col-md-3"><div className="p-3 rounded-3 bg-light border"><small className="text-muted fw-bold">TOTAL COST</small><h4 className="fw-bold text-danger mb-0">₹{summary.total_cost.toFixed(2)}</h4></div></div>
              <div className="col-6 col-md-3"><div className="p-3 rounded-3 bg-light border"><small className="text-muted fw-bold">NET PROFIT</small><h4 className="fw-bold text-dark mb-0">₹{summary.net_profit.toFixed(2)}</h4></div></div>
            </div>
            <div className="row g-3">
              <div className="col-md-6">
                <div className="p-3 border rounded-3 h-100">
                  <h6 className="fw-bold mb-3">📅 Last 7 Days Sales Chart</h6>
                  <div className="d-flex align-items-end justify-content-between gap-2 pt-2" style={{ height: 150 }}>
                    {daily_sales.map(d => (
                      <div key={d.date} className="text-center flex-fill d-flex flex-column justify-content-end h-100">
                        <small className="fw-bold text-success" style={{ fontSize: 10 }}>₹{Math.round(d.revenue)}</small>
                        <div style={{ height: `${Math.max(10, Math.round((d.revenue / maxDailyRev) * 100))}%`, background: 'linear-gradient(180deg, #10b981, #059669)', borderRadius: '8px 8px 3px 3px' }} />
                        <small className="text-muted fw-bold mt-1" style={{ fontSize: 10 }}>{d.date}</small>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 border rounded-3 h-100">
                  <h6 className="fw-bold mb-3">🏪 3-Store Revenue & Profit Chart</h6>
                  {stores.map(st => (
                    <div key={st.business_type} className="mb-3">
                      <div className="d-flex justify-content-between small fw-bold mb-1">
                        <span>{st.name}</span>
                        <span>₹{st.revenue.toFixed(2)}</span>
                      </div>
                      <div style={{ height: 10, background: '#f1f5f9', borderRadius: 999 }}>
                        <div style={{ width: `${Math.max(6, Math.round((st.revenue / maxStoreRev) * 100))}%`, height: '100%', background: '#10b981', borderRadius: 999 }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 8. SYSTEM MANAGEMENT SUB-WORKS */}
        {activeMod === 'system' && (
          <div>
            <h5 className="fw-bold mb-3">🗄️ System Management & Health</h5>
            <ul className="list-group">
              <li className="list-group-item d-flex justify-content-between"><span>Backend API Server</span><span className="badge bg-success">Online · 24/7 Active</span></li>
              <li className="list-group-item d-flex justify-content-between"><span>Password Hashing</span><span className="badge bg-primary">PBKDF2-SHA256 (1M Iterations + Salt)</span></li>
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
