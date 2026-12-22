import React, { useState, useEffect } from 'react'

const API_ORIGIN = process.env.REACT_APP_API_URL || ['https:/', ['singaiexpress', 'onrender', 'com'].join('.')].join('/')

export function ProductArtwork({ product, style = {} }) {
  const [failed, setFailed] = useState(false)
  const d1 = (product?.image_data || '').trim()
  const d2 = (product?.image || '').trim()
  const raw = d1.startsWith('data:image') ? d1 : (d2 || d1)
  const src = !raw ? '' : (raw.startsWith('http') || raw.startsWith('data:')) ? raw : `${API_ORIGIN}${raw.startsWith('/') ? '' : '/'}${raw}`

  useEffect(() => { setFailed(false) }, [src])

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={product?.name || 'Product'}
        onError={() => setFailed(true)}
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', ...style }}
      />
    )
  }

  const bt = product?.business_type || 'standard'
  const bg = bt === 'daily_needs' ? 'linear-gradient(135deg,#065f46,#10b981)' : bt === 'nightbite' ? 'linear-gradient(135deg,#9f1239,#f97316)' : 'linear-gradient(135deg,#312e81,#4f46e5)'
  return (
    <div style={{ width: '100%', height: '100%', background: bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#fff', ...style }}>
      <span style={{ fontSize: 26, fontWeight: 900 }}>{(product?.name || 'SV').slice(0, 2).toUpperCase()}</span>
      <span style={{ fontSize: 10, opacity: 0.85, marginTop: 4 }}>No Photo Yet</span>
    </div>
  )
}
