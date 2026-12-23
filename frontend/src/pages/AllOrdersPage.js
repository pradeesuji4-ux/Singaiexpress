import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import { Clock, CheckCircle2, XCircle, Truck, Package, RefreshCw, ShoppingBag, MapPin } from 'lucide-react'
import { STORE_CONFIGS } from '../utils/storeTiming'

function OrderCountdownBadge({ createdAt, businessType, status }) {
  const [nowMs, setNowMs] = useState(Date.now())

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const stLower = String(status || '').toLowerCase()
  if (stLower.includes('delivered')) {
    return <span className="badge bg-success">Delivered ✓</span>
  }
  if (stLower.includes('cancel') || stLower.includes('reject') || stLower.includes('not accepted')) {
    return <span className="badge bg-danger">Not Accepted</span>
  }

  const totalMinutes = businessType === 'nightbite' ? 45 : businessType === 'daily_needs' ? 60 : 2880
  const startMs = createdAt ? new Date(createdAt).getTime() : nowMs
  const targetMs = startMs + totalMinutes * 60 * 1000
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000))

  if (businessType === 'standard') {
    return (
      <span className="badge bg-primary-subtle text-primary border">
        <Clock size={11} className="me-1" />Delivery in 2 Days
      </span>
    )
  }

  const mins = Math.floor(diffSec / 60)
  const secs = diffSec % 60
  return (
    <span className="badge bg-warning text-dark fw-bold">
      <Clock size={11} className="me-1" />
      {diffSec > 0 ? `Est. ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} mins` : 'Arriving Soon'}
    </span>
  )
}

function AllOrdersPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)

  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`

  const fetchOrders = async (silent = false) => {
    if (!userInfo?.token) return
    if (!silent) setLoading(true)
    try {
      const res = await axios.get(`${apiBase}/account/orders-list/`, {
        headers: { Authorization: `Bearer ${userInfo.token}` },
      })
      setOrders(Array.isArray(res.data) ? res.data : (res.data?.orders || []))
    } catch {}
    if (!silent) setLoading(false)
  }

  useEffect(() => {
    if (!userInfo) {
      history.replace('/login')
      return
    }
    fetchOrders()
    // Auto-poll every 10 seconds so customer sees Store Accept / Reject / Out for Delivery live!
    const poller = setInterval(() => fetchOrders(true), 10000)
    return () => clearInterval(poller)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userInfo, history])

  const parseOrderStatus = (rawStatus = '') => {
    const s = String(rawStatus || 'pending').trim()
    const low = s.toLowerCase()
    if (low.startsWith('rejected:') || low.startsWith('not accepted:')) {
      return {
        stage: 'rejected',
        reason: s.split(':').slice(1).join(':').trim() || 'Item unavailable right now',
      }
    }
    if (low === 'cancelled' || low === 'rejected') {
      return { stage: 'rejected', reason: 'Store could not accept this order right now.' }
    }
    if (low === 'delivered') return { stage: 'delivered', reason: '' }
    if (low === 'out_for_delivery' || low === 'shipped') return { stage: 'out_for_delivery', reason: '' }
    if (low === 'accepted' || low === 'processing' || low === 'confirmed') return { stage: 'accepted', reason: '' }
    return { stage: 'pending', reason: '' }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f1f3f6', padding: '16px 76px 90px 14px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div style={{ maxWidth: 680, margin: '0 auto' }}>
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div>
            <h4 className="fw-bold mb-0 text-dark">My Orders & Live Tracking</h4>
            <small className="text-muted">Live store confirmation & delivery updates</small>
          </div>
          <div className="d-flex gap-2">
            <button type="button" onClick={() => fetchOrders()} className="btn btn-sm btn-light border fw-bold">
              <RefreshCw size={14} />
            </button>
            <Link to="/home?business=standard" className="btn btn-sm btn-outline-primary fw-bold">
              Shop More
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-4 border p-4 text-center">Loading your orders...</div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-4 border p-5 text-center">
            <ShoppingBag size={36} className="text-muted mb-2" />
            <h6 className="fw-bold">No orders placed yet</h6>
            <Link to="/home?business=standard" className="btn btn-primary btn-sm fw-bold mt-2">Start Shopping</Link>
          </div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {orders.map(o => {
              const bType = o.business_type || 'standard'
              const stCfg = STORE_CONFIGS[bType] || STORE_CONFIGS.standard
              const parsed = parseOrderStatus(o.status || o.order_status)
              const cleanAddr = String(o.shipping_address || '').split('|')[0].trim()

              return (
                <div key={o.id} className="bg-white rounded-4 border p-3 shadow-sm">
                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 pb-2 mb-2 border-bottom">
                    <div className="d-flex align-items-center gap-2">
                      <span
                        className="badge"
                        style={{
                          background: bType === 'nightbite' ? '#e11d48' : bType === 'daily_needs' ? '#059669' : '#2874f0',
                          color: '#ffffff',
                        }}
                      >
                        {stCfg.name}
                      </span>
                      <strong className="text-dark">Order #{o.id}</strong>
                    </div>
                    <OrderCountdownBadge createdAt={o.created_at || o.ordered_at} businessType={bType} status={o.status || o.order_status} />
                  </div>

                  {/* STORE RESPONSE STATUS BANNER */}
                  {parsed.stage === 'pending' && (
                    <div className="p-2.5 rounded-3 mb-2 small fw-bold d-flex align-items-center gap-2" style={{ background: '#fefce8', border: '1px solid #fde047', color: '#854d0e' }}>
                      <Clock size={16} />
                      <span>Waiting for {stCfg.shortName} store to accept your order...</span>
                    </div>
                  )}

                  {parsed.stage === 'accepted' && (
                    <div className="p-2.5 rounded-3 mb-2 small fw-bold d-flex align-items-center gap-2" style={{ background: '#ecfdf5', border: '1px solid #6ee7b7', color: '#065f46' }}>
                      <CheckCircle2 size={16} />
                      <span>Order Accepted by Store! Preparing your items now.</span>
                    </div>
                  )}

                  {parsed.stage === 'out_for_delivery' && (
                    <div className="p-2.5 rounded-3 mb-2 small fw-bold d-flex align-items-center gap-2" style={{ background: '#eff6ff', border: '1px solid #93c5fd', color: '#1d4ed8' }}>
                      <Truck size={16} />
                      <span>Out for Delivery! Our rider is on the way to your doorstep.</span>
                    </div>
                  )}

                  {parsed.stage === 'delivered' && (
                    <div className="p-2.5 rounded-3 mb-2 small fw-bold d-flex align-items-center gap-2" style={{ background: '#dcfce7', border: '1px solid #86efac', color: '#166534' }}>
                      <CheckCircle2 size={16} />
                      <span>Order Delivered Successfully!</span>
                    </div>
                  )}

                  {parsed.stage === 'rejected' && (
                    <div className="p-2.5 rounded-3 mb-2 small fw-bold d-flex align-items-start gap-2" style={{ background: '#fef2f2', border: '1px solid #fca5a5', color: '#dc2626' }}>
                      <XCircle size={16} style={{ marginTop: 2, flexShrink: 0 }} />
                      <div>
                        <div>Order Not Accepted by Store</div>
                        <div style={{ fontWeight: 600, fontSize: 12 }}>Reason: {parsed.reason}</div>
                      </div>
                    </div>
                  )}

                  <div className="small text-dark fw-semibold mb-1">
                    {o.items_summary || o.ordered_item || 'Order Items'}
                  </div>

                  <div className="small text-muted mb-2">
                    <MapPin size={13} className="me-1 text-danger" />
                    {cleanAddr}
                  </div>

                  <div className="d-flex align-items-center justify-content-between pt-2 border-top small">
                    <span>Total Amount: <strong>₹{Number(o.total_price || o.paid_amount || 0).toFixed(2)}</strong></span>
                    <span className="text-muted">{o.payment_method || (o.is_paid ? 'UPI Paid' : 'COD')}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default AllOrdersPage
