import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import { Package, Clock, CheckCircle2, Truck, XCircle, ArrowLeft, ShoppingBag, Zap, Flame } from 'lucide-react'
import { STORE_CONFIGS } from '../utils/storeTiming'
import './ProductsListPage.css'

const STORE_BADGE = {
  standard: { label: 'ShopVerse', bg: '#eff6ff', color: '#1d4ed8', bar: '#2874f0' },
  daily_needs: { label: 'Daily Needs', bg: '#ecfdf5', color: '#047857', bar: '#0c831f' },
  nightbite: { label: 'NightBite', bg: '#fff1f2', color: '#be123c', bar: '#e23744' },
}

function OrdersListPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [storeFilter, setStoreFilter] = useState('all')

  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`

  useEffect(() => {
    if (!userInfo?.token) { history.replace('/login'); return }
    axios.get(`${apiBase}/account/my-orders/`, { headers: { Authorization: `Bearer ${userInfo.token}` } })
      .then(res => setOrders(Array.isArray(res.data) ? res.data : (res.data?.results || [])))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false))
  }, [userInfo, history, apiBase])

  const getStep = (s) => s === 'cancelled' ? -1 : s === 'delivered' ? 3 : s === 'shipped' ? 2 : 1

  const filteredOrders = storeFilter === 'all'
    ? orders
    : orders.filter(o => (o.business_type || 'standard') === storeFilter)

  return (
    <div className="sv-smooth-reveal" style={{ minHeight: '100vh', background: '#f1f3f6', paddingBottom: 70, fontFamily: 'Inter, system-ui, -apple-system, sans-serif' }}>
      {/* STICKY ORDERS HEADER (Safe right padding for floating menu button) */}
      <header style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 25, boxShadow: '0 2px 12px rgba(15,23,42,0.04)' }}>
        <div style={{ maxWidth: 820, margin: '0 auto', padding: '12px 76px 12px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <button
              type="button"
              onClick={() => history.push('/home?business=standard')}
              className="sv-btn-tap"
              style={{
                width: 34, height: 34, borderRadius: 10, border: '1px solid #e2e8f0', background: '#f8fafc',
                display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#0f172a', flexShrink: 0,
              }}
            >
              <ArrowLeft size={17} />
            </button>
            <div style={{ minWidth: 0 }}>
              <h1 style={{ fontSize: 16.5, fontWeight: 900, margin: 0, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                My Orders & Tracking
              </h1>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Live Singampunari delivery status</div>
            </div>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 820, margin: '12px auto 0', padding: '0 12px' }}>
        {/* STORE FILTER TABS */}
        <div className="sv-scroll-row" style={{ gap: 7, marginBottom: 14, paddingRight: 16 }}>
          {[
            { id: 'all', label: `All Orders (${orders.length})`, icon: Package, color: '#0f172a' },
            { id: 'standard', label: 'ShopVerse', icon: ShoppingBag, color: '#2874f0' },
            { id: 'daily_needs', label: 'Daily Needs', icon: Zap, color: '#0c831f' },
            { id: 'nightbite', label: 'NightBite', icon: Flame, color: '#e23744' },
          ].map(tab => {
            const Icon = tab.icon
            const active = storeFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStoreFilter(tab.id)}
                className="sv-btn-tap"
                style={{
                  flexShrink: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '7px 13px',
                  borderRadius: 999,
                  border: active ? 'none' : '1px solid #e2e8f0',
                  background: active ? tab.color : '#ffffff',
                  color: active ? '#ffffff' : '#334155',
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                <Icon size={13} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1, 2, 3].map(n => (
              <div key={n} style={{ background: '#ffffff', borderRadius: 16, padding: 16, border: '1px solid #e2e8f0' }}>
                <div className="sv-skel-box" style={{ height: 18, width: '45%', borderRadius: 6, marginBottom: 10 }} />
                <div className="sv-skel-box" style={{ height: 14, width: '80%', borderRadius: 6, marginBottom: 10 }} />
                <div className="sv-skel-box" style={{ height: 10, width: '100%', borderRadius: 999 }} />
              </div>
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div style={{ background: '#ffffff', borderRadius: 18, border: '1px solid #e2e8f0', padding: '40px 20px', textAlign: 'center', boxShadow: '0 4px 14px rgba(15,23,42,0.04)' }}>
            <Package size={38} color="#94a3b8" style={{ marginBottom: 10 }} />
            <h5 style={{ fontWeight: 900, color: '#0f172a', marginBottom: 4 }}>No orders found</h5>
            <p style={{ fontSize: 12.5, color: '#64748b', marginBottom: 16 }}>
              ShopVerse (2 Days) · Daily Needs (60 Mins) · NightBite (Hot 45m)
            </p>
            <Link to="/home?business=standard" className="btn btn-primary fw-bold px-4 rounded-pill">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filteredOrders.map((o, idx) => {
              const bt = o.business_type || 'standard'
              const cfg = STORE_CONFIGS[bt] || STORE_CONFIGS.standard
              const badge = STORE_BADGE[bt] || STORE_BADGE.standard
              const step = getStep(o.status)

              return (
                <div
                  key={o.id}
                  className="sv-smooth-reveal"
                  style={{
                    animationDelay: `${Math.min(idx * 30, 240)}ms`,
                    background: '#ffffff',
                    borderRadius: 16,
                    border: '1px solid #e2e8f0',
                    padding: 15,
                    boxShadow: '0 4px 14px rgba(15,23,42,0.04)',
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid #f1f5f9' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <span style={{ fontSize: 10.5, fontWeight: 900, background: badge.bg, color: badge.color, padding: '3px 9px', borderRadius: 999 }}>
                        {badge.label}
                      </span>
                      <strong style={{ fontSize: 14, color: '#0f172a' }}>Order #{o.id}</strong>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{
                        fontSize: 10.5, fontWeight: 800,
                        background: o.paid_status ? '#dcfce7' : '#fef3c7',
                        color: o.paid_status ? '#15803d' : '#b45309',
                        padding: '3px 8px', borderRadius: 6,
                      }}>
                        {o.paid_status ? 'Paid ✓' : 'COD / Pending'}
                      </span>
                      <span style={{ fontSize: 10.5, fontWeight: 700, background: '#f8fafc', border: '1px solid #e2e8f0', color: '#334155', padding: '3px 8px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <Clock size={11} /> {cfg.deliveryEta}
                      </span>
                    </div>
                  </div>

                  <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>
                    {o.ordered_item || 'Items'}
                  </div>
                  {o.address && (
                    <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>
                      📍 {o.address}
                    </div>
                  )}
                  <div style={{ fontSize: 12.5, color: '#475569', marginBottom: 12 }}>
                    Total Amount: <strong style={{ color: '#0f172a', fontSize: 14 }}>₹{Number(o.total_price || 0).toFixed(2)}</strong>
                  </div>

                  {step === -1 ? (
                    <div style={{ padding: '8px 12px', borderRadius: 10, background: '#fef2f2', color: '#dc2626', fontWeight: 800, fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <XCircle size={15} />
                      <span>Order Cancelled</span>
                    </div>
                  ) : (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800, marginBottom: 6 }}>
                        <span style={{ color: step >= 1 ? badge.color : '#94a3b8' }}>1. Placed</span>
                        <span style={{ color: step >= 2 ? badge.color : '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Truck size={13} /> 2. Out for Delivery
                        </span>
                        <span style={{ color: step >= 3 ? badge.color : '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <CheckCircle2 size={13} /> 3. Delivered
                        </span>
                      </div>
                      <div style={{ height: 7, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                        <div style={{ width: `${(step / 3) * 100}%`, height: '100%', background: badge.bar, borderRadius: 999, transition: 'width 0.5s ease' }} />
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}

export default OrdersListPage
