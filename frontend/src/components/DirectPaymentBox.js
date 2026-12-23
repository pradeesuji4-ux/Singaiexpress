import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import QRCode from 'qrcode'
import { QrCode, Banknote, CheckCircle2, Copy, ExternalLink, ShieldCheck } from 'lucide-react'
import { getPaymentSettings } from '../utils/paymentSettings'

function RealUpiQrImage({ upiUri }) {
  const [qrDataUrl, setQrDataUrl] = useState('')

  useEffect(() => {
    let mounted = true
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (mounted) setQrDataUrl(url)
      })
      .catch(() => {})
    return () => { mounted = false }
  }, [upiUri])

  if (!qrDataUrl) {
    return <div style={{ width: 185, height: 185, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#64748b' }}>Generating QR...</div>
  }

  return (
    <div style={{ position: 'relative', width: 185, height: 185, margin: '0 auto' }}>
      <img src={qrDataUrl} alt="Scan to pay with any UPI app" style={{ width: 185, height: 185, display: 'block', borderRadius: 8 }} />
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 34,
        height: 34,
        borderRadius: '50%',
        background: '#ffffff',
        boxShadow: '0 2px 8px rgba(15,23,42,0.2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 900,
        fontSize: 13,
        color: '#166534',
        border: '1.5px solid #e2e8f0',
      }}>
        UPI
      </div>
    </div>
  )
}

function DirectPaymentBox({ items, businessType, selectedAddressId, onSuccess }) {
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const payCfg = getPaymentSettings()

  const [method, setMethod] = useState(payCfg.enableUpi ? 'UPI' : 'COD')
  const [utrNumber, setUtrNumber] = useState('')
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`
  const totalAmount = (items || []).reduce(
    (sum, it) => sum + Number(it.price || 0) * Number(it.qty || it.quantity || 1),
    0
  )

  const upiIdToUse = payCfg.upiId || 'pradeesuji4-2@okaxis'
  const payeeName = payCfg.merchantName || 'Pradeep Sivakumar'
  const upiUri = `upi://pay?pa=${encodeURIComponent(upiIdToUse)}&pn=${encodeURIComponent(payeeName)}&am=${totalAmount.toFixed(2)}&cu=INR`

  const copyUpi = () => {
    navigator.clipboard?.writeText(upiIdToUse)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const placeOrder = async (e) => {
    e.preventDefault()
    if (!userInfo?.token) {
      setError('Please sign in to place your order.')
      return
    }
    if (!selectedAddressId) {
      setError('Please add or select a delivery address in Step 2 above.')
      return
    }
    if (method === 'UPI' && utrNumber.trim().length < 6) {
      setError('Please enter your 12-digit UPI Transaction / UTR ID after paying.')
      return
    }

    setLoading(true)
    setError('')
    try {
            let deliveryArea = localStorage.getItem('sv_delivery_area') || 'Singampunari'
      let mapsRouteUrl = ''
      const gMapsBase = ['https://www', 'google', 'com'].join('.')
      try {
        const gpsPin = JSON.parse(localStorage.getItem('sv_last_exact_gps') || 'null')
        if (gpsPin && gpsPin.lat && gpsPin.lng) {
          mapsRouteUrl = `${gMapsBase}/maps/dir/?api=1&origin=10.2016,78.4319&destination=${gpsPin.lat},${gpsPin.lng}&travelmode=driving`
          deliveryArea = `${deliveryArea} | GPS:${Number(gpsPin.lat).toFixed(5)},${Number(gpsPin.lng).toFixed(5)}`
        } else {
          mapsRouteUrl = `${gMapsBase}/maps/dir/?api=1&origin=10.2016,78.4319&destination=${encodeURIComponent(deliveryArea + ', Singampunari')}&travelmode=driving`
        }
      } catch {}
      const res = await axios.post(
        `${apiBase}/account/create-direct-order/`,
        {
          items: items.map(it => ({
            product: it.product || it.id,
            qty: Number(it.qty || it.quantity || 1),
          })),
          address_id: selectedAddressId,
          business_type: businessType || 'standard',
          payment_method: method,
          utr_number: method === 'UPI' ? utrNumber.trim() : '',
          delivery_area: deliveryArea,
        },
        {
          headers: {
            Authorization: `Bearer ${userInfo.token}`,
            'Content-Type': 'application/json',
          },
        }
      )

      onSuccess({
        ...res.data,
        customerName: userInfo.username || 'Customer',
        deliveryArea,
        mapsRouteUrl,
      })
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not place order. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={placeOrder}>
      <div className="d-flex flex-column gap-2 mb-3">
        {payCfg.enableUpi && (
          <button
            type="button"
            onClick={() => { setMethod('UPI'); setError('') }}
            className="p-3 rounded-3 border text-start d-flex align-items-center justify-content-between"
            style={{
              background: method === 'UPI' ? '#eef2ff' : '#ffffff',
              borderColor: method === 'UPI' ? '#4f46e5' : '#e2e8f0',
              borderWidth: method === 'UPI' ? 2 : 1,
            }}
          >
            <div className="d-flex align-items-center gap-2">
              <QrCode size={20} color="#4f46e5" />
              <div>
                <strong className="d-block text-dark" style={{ fontSize: 13.5 }}>Scan & Pay via UPI QR (0% Fee)</strong>
                <small className="text-muted">GPay · PhonePe · Paytm · Any UPI App</small>
              </div>
            </div>
            <span className="badge bg-primary">Instant</span>
          </button>
        )}

        {payCfg.enableCod && (
          <button
            type="button"
            onClick={() => { setMethod('COD'); setError('') }}
            className="p-3 rounded-3 border text-start d-flex align-items-center justify-content-between"
            style={{
              background: method === 'COD' ? '#ecfdf5' : '#ffffff',
              borderColor: method === 'COD' ? '#059669' : '#e2e8f0',
              borderWidth: method === 'COD' ? 2 : 1,
            }}
          >
            <div className="d-flex align-items-center gap-2">
              <Banknote size={20} color="#059669" />
              <div>
                <strong className="d-block text-dark" style={{ fontSize: 13.5 }}>Cash on Delivery (COD)</strong>
                <small className="text-muted">Pay cash when order arrives at your doorstep</small>
              </div>
            </div>
            <span className="badge bg-success">0% Fee</span>
          </button>
        )}
      </div>

      {method === 'UPI' && (
        <div className="p-3 rounded-4 border mb-3 text-center" style={{ background: '#f8fafc', borderColor: '#cbd5e1' }}>
          <div className="d-flex align-items-center justify-content-center gap-2 mb-2">
            <span style={{
              width: 26, height: 26, borderRadius: '50%', background: '#166534', color: '#fff',
              fontSize: 12, fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            }}>
              P
            </span>
            <strong className="text-dark" style={{ fontSize: 15 }}>{payeeName}</strong>
          </div>

          <div className="bg-white p-2.5 rounded-4 d-inline-block border shadow-sm mb-2">
            <RealUpiQrImage upiUri={upiUri} />
          </div>

          <div className="small text-muted fw-semibold mb-2">
            Scan to pay <strong>₹{totalAmount.toFixed(2)}</strong> with any UPI app
          </div>

          <div className="d-flex align-items-center justify-content-center gap-2 mb-2 flex-wrap">
            <span className="small text-dark fw-bold">UPI ID: {upiIdToUse}</span>
            <button type="button" onClick={copyUpi} className="btn btn-sm btn-outline-secondary py-0 px-2">
              <Copy size={12} className="me-1" />{copied ? 'Copied!' : 'Copy'}
            </button>
          </div>

          <a href={upiUri} className="btn btn-sm btn-primary fw-bold mb-3 d-inline-flex align-items-center gap-1 rounded-pill px-3">
            <ExternalLink size={13} /> Pay ₹{totalAmount.toFixed(0)} in GPay / PhonePe
          </a>

          <div className="text-start">
            <label className="form-label small fw-bold text-dark mb-1">
              Enter 12-Digit UPI Transaction / UTR ID *
            </label>
            <input
              type="text"
              required
              value={utrNumber}
              onChange={(e) => setUtrNumber(e.target.value)}
              placeholder="e.g. 435891204567"
              className="form-control form-control-sm fw-bold"
            />
            <small className="text-muted d-block mt-1" style={{ fontSize: 11 }}>
              Admin will verify your UTR payment and confirm dispatch immediately.
            </small>
          </div>
        </div>
      )}

      {error && <div className="alert alert-danger py-2 small fw-bold">{error}</div>}

      <button
        type="submit"
        disabled={loading}
        className="btn w-100 fw-bold py-2.5 text-white d-flex align-items-center justify-content-center gap-2"
        style={{
          background: method === 'UPI' ? 'linear-gradient(135deg, #4f46e5, #7c3aed)' : 'linear-gradient(135deg, #059669, #10b981)',
          borderRadius: 12,
          fontSize: 15,
        }}
      >
        <CheckCircle2 size={18} />
        <span>
          {loading
            ? 'Confirming Order...'
            : method === 'UPI'
            ? `Submit UPI Order (₹${totalAmount.toFixed(0)})`
            : `Place COD Order (₹${totalAmount.toFixed(0)})`}
        </span>
      </button>

      <div className="text-center mt-2 small text-muted">
        <ShieldCheck size={13} className="me-1 text-success" />
        100% Direct Store Order · Singampunari & Surrounding Areas
      </div>
    </form>
  )
}

export default DirectPaymentBox
