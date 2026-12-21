import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import { AuthAlertPopup } from '../utils/authAlert'

function SuperAdminDashboardPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('overview')
  const [alert, setAlert] = useState(null)

  const loadData = async () => {
    if (!userInfo?.token) return
    setLoading(true)
    try {
      const res = await axios.get('/account/superadmin/overview/', {
        headers: { Authorization: `Bearer ${userInfo.token}` }
      })
      setData(res.data)
    } catch (err) {
      setAlert({ type: 'error', title: 'Access Error', message: err.response?.data?.detail || 'SuperAdmin access required.' })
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

  const handleDeleteProduct = async (prodId, prodName) => {
    if (!window.confirm(`Delete "${prodName}" permanently?`)) return
    try {
      await axios.delete(`/api/product-delete/${prodId}/`, {
        headers: { Authorization: `Bearer ${userInfo.token}` }
      })
      setAlert({ type: 'success', title: 'Product Deleted', message: `${prodName} removed.` })
      loadData()
    } catch (err) {
      setAlert({ type: 'error', title: 'Delete Failed', message: err.response?.data?.detail || 'Could not delete product.' })
    }
  }

  if (loading) return <div className="container py-5 text-center"><h4>Loading SuperAdmin Command Center...</h4></div>
  if (!data) return null

  const { summary, stores, users, products, orders } = data

  return (
    <div className="container pb-5" style={{ maxWidth: 1120 }}>
      <AuthAlertPopup alert={alert} onClose={() => setAlert(null)} />

      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 p-4 rounded-4 text-white" style={{ background: 'linear-gradient(135deg, #1e1b4b, #4f46e5)' }}>
        <div>
          <span className="badge bg-warning text-dark mb-2">SUPERADMIN MASTER CONTROL</span>
          <h2 className="fw-bold mb-1">ShopVerse Command Center</h2>
          <p className="mb-0 opacity-75">Full control over all 3 stores, products, costs, money transfers & users.</p>
        </div>
        <div className="d-flex gap-2 mt-3 mt-md-0">
          <Link to="/new-product/" className="btn btn-light fw-bold">+ Add Product</Link>
          <Link to="/nightbite-costs/" className="btn btn-outline-light fw-bold">Cost Manager</Link>
        </div>
      </div>

      {/* Money & Profit Summary Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3">
          <div className="p-3 bg-white rounded-4 border shadow-sm">
            <small className="text-muted fw-bold">TOTAL REVENUE</small>
            <h4 className="fw-bold text-primary mt-1 mb-0">₹{summary.total_revenue}</h4>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="p-3 bg-white rounded-4 border shadow-sm">
            <small className="text-muted fw-bold">SETTLED TRANSFERS</small>
            <h4 className="fw-bold text-success mt-1 mb-0">₹{summary.settled_transfers}</h4>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="p-3 bg-white rounded-4 border shadow-sm">
            <small className="text-muted fw-bold">INVENTORY COST</small>
            <h4 className="fw-bold text-danger mt-1 mb-0">₹{summary.total_inventory_cost}</h4>
          </div>
        </div>
        <div className="col-6 col-md-3">
          <div className="p-3 bg-white rounded-4 border shadow-sm">
            <small className="text-muted fw-bold">NET PROFIT</small>
            <h4 className="fw-bold text-dark mt-1 mb-0">₹{summary.estimated_net_profit}</h4>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="d-flex flex-wrap gap-2 mb-4">
        {[
          ['overview', '3 Stores Overview'],
          ['products', `All Products (${products.length})`],
          ['orders', `Orders & Transfers (${orders.length})`],
          ['users', `Users & Phones (${users.length})`],
        ].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`btn fw-bold ${tab === key ? 'btn-primary' : 'btn-outline-secondary'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="row g-3">
          {stores.map(st => (
            <div className="col-md-4" key={st.business_type}>
              <div className="p-4 bg-white rounded-4 border shadow-sm h-100">
                <span className="badge bg-primary-subtle text-primary mb-2">{st.business_type.toUpperCase()}</span>
                <h5 className="fw-bold">{st.name}</h5>
                <hr />
                <p className="mb-1"><strong>Products:</strong> {st.products_count}</p>
                <p className="mb-1"><strong>Orders:</strong> {st.orders_count}</p>
                <p className="mb-1 text-success"><strong>Revenue:</strong> ₹{st.revenue}</p>
                <p className="mb-3 text-muted"><strong>Stock Cost:</strong> ₹{st.inventory_cost}</p>
                <Link to={`/home?business=${st.business_type}`} className="btn btn-sm btn-outline-primary w-100">Open Store</Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'products' && (
        <div className="table-responsive bg-white rounded-4 border p-3 shadow-sm">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Store</th><th>Product</th><th>Price</th><th>Total Cost</th><th>Profit</th><th>Stock</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id}>
                  <td><span className="badge bg-secondary">{p.business_type}</span></td>
                  <td><strong>{p.name}</strong><br /><small className="text-muted">{p.category_name}</small></td>
                  <td>₹{p.price}</td>
                  <td>₹{(Number(p.cost_price)+Number(p.packaging_cost)+Number(p.other_cost)).toFixed(2)}</td>
                  <td className="text-success fw-bold">₹{p.profit}</td>
                  <td>{p.stock}</td>
                  <td>
                    <Link to={`/product-update/${p.id}/`} className="btn btn-sm btn-outline-primary me-2">Edit</Link>
                    <button onClick={() => handleDeleteProduct(p.id, p.name)} className="btn btn-sm btn-outline-danger">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'orders' && (
        <div className="table-responsive bg-white rounded-4 border p-3 shadow-sm">
          <table className="table align-middle mb-0">
            <thead>
              <tr><th>Order #</th><th>Store</th><th>Customer</th><th>Amount</th><th>Status</th><th>Transfer Ref</th><th>Date</th></tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id}>
                  <td>#{o.id}</td>
                  <td><span className="badge bg-info text-dark">{o.business_type}</span></td>
                  <td>{o.customer_name}</td>
                  <td className="fw-bold">₹{o.total_price}</td>
                  <td><span className={`badge ${o.status === 'cancelled' ? 'bg-danger' : 'bg-success'}`}>{o.status}</span></td>
                  <td><small className="text-muted">{o.payment_reference}</small></td>
                  <td><small>{o.created_at}</small></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'users' && (
        <div className="table-responsive bg-white rounded-4 border p-3 shadow-sm">
          <table className="table align-middle mb-0">
            <thead>
              <tr><th>User</th><th>Email</th><th>Phone Number</th><th>City</th><th>Orders</th><th>Total Spent</th><th>Role</th></tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td><strong>{u.username}</strong></td>
                  <td>{u.email}</td>
                  <td className="fw-bold text-primary">{u.phone}</td>
                  <td>{u.city}</td>
                  <td>{u.orders_count}</td>
                  <td>₹{u.total_spent}</td>
                  <td>{u.is_superuser ? <span className="badge bg-warning text-dark">SuperAdmin</span> : <span className="badge bg-light text-dark">Customer</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
export default SuperAdminDashboardPage
