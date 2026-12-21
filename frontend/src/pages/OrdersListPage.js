import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import { Package, Clock, CheckCircle2, Truck, XCircle } from 'lucide-react'
import { STORE_CONFIGS } from '../utils/storeTiming'

function OrdersListPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userInfo?.token) { history.replace('/login'); return }
    axios.get('/account/my-orders/', { headers: { Authorization: `Bearer ${userInfo.token}` } })
      .then(res => setOrders(Array.isArray(res.data) ? res.data : (res.data?.results || [])))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false))
  }, [userInfo, history])

  const getStep = (s) => s === 'cancelled' ? -1 : s === 'delivered' ? 3 : s === 'shipped' ? 2 : 1

  return (
    <div className="container pb-5" style={{ maxWidth: 820 }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div><h3 className="fw-bold mb-0">My Orders & Live Tracking</h3><small className="text-muted">Singampunari Delivery Updates</small></div>
        <Link to="/stores/" className="btn btn-sm btn-outline-primary fw-bold">Shop More</Link>
      </div>

      {loading ? <div className="text-center py-5"><h5>Loading orders...</h5></div> : orders.length === 0 ? (
        <div className="bg-white rounded-4 border p-5 text-center shadow-sm">
          <Package size={40} className="text-muted mb-2" />
          <h5 className="fw-bold">No orders yet</h5>
          <p className="text-muted mb-3">ShopVerse (2 Days) · SingaiExpress (1 Hour) · NightBite (1 Hour)</p>
          <Link to="/stores/" className="btn btn-primary fw-bold px-4 rounded-pill">Start Shopping</Link>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {orders.map(o => {
            const cfg = STORE_CONFIGS[o.business_type || 'standard'] || STORE_CONFIGS.standard
            const step = getStep(o.status)
            return (
              <div key={o.id} className="bg-white rounded-4 border p-3 p-md-4 shadow-sm">
                <div className="d-flex justify-content-between align-items-center pb-2 mb-2 border-bottom">
                  <div><span className="badge bg-primary-subtle text-primary me-2">{cfg.name}</span><strong>Order #{o.id}</strong></div>
                  <span className="badge bg-light text-dark border"><Clock size={12} className="me-1" />{cfg.deliveryEta}</span>
                </div>
                <p className="mb-1 fw-bold">{o.ordered_item || 'Items'}</p>
                <p className="small text-muted mb-3">Total: <strong className="text-dark">₹{Number(o.total_price || 0).toFixed(2)}</strong></p>
                {step === -1 ? (
                  <div className="p-2 rounded-3 bg-danger-subtle text-danger fw-bold small"><XCircle size={15} className="me-1" />Order Cancelled</div>
                ) : (
                  <div>
                    <div className="d-flex justify-content-between small fw-bold mb-1">
                      <span className={step >= 1 ? 'text-success' : 'text-muted'}>1. Confirmed</span>
                      <span className={step >= 2 ? 'text-success' : 'text-muted'}><Truck size={14} /> 2. Out for Delivery</span>
                      <span className={step >= 3 ? 'text-success' : 'text-muted'}><CheckCircle2 size={14} /> 3. Delivered</span>
                    </div>
                    <div style={{ height: 8, background: '#e2e8f0', borderRadius: 999 }}>
                      <div style={{ width: `${(step / 3) * 100}%`, height: '100%', background: '#10b981', borderRadius: 999, transition: 'width 0.5s ease' }} />
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
export default OrdersListPage
