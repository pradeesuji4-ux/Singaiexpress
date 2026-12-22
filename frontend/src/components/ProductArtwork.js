import React, { useState, useEffect } from 'react'

const API_ORIGIN = process.env.REACT_APP_API_URL || ['https:/', ['singaiexpress', 'onrender', 'com'].join('.')].join('/')

export function ProductArtwork({ product, style = {} }) {
  const [failed, setFailed] = useState(false)

  const rawData = typeof product?.image_data === 'string' ? product.image_data.trim() : ''
  const rawImg = typeof product?.image === 'string' ? product.image.trim() : ''
  const chosen = rawData.startsWith('data:image') ? rawData : (rawImg || rawData)

  let src = ''
  if (chosen) {
    if (chosen.startsWith('data:image') || chosen.startsWith('http://') || chosen.startsWith('https://')) {
      src = chosen
    } else {
      src = `${API_ORIGIN}${chosen.startsWith('/') ? '' : '/'}${chosen}`
    }
  }

  useEffect(() => {
    setFailed(false)
  }, [src])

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
  const bg = bt === 'daily_needs'
    ? 'linear-gradient(135deg, #065f46, #10b981)'
    : bt === 'nightbite'
    ? 'linear-gradient(135deg, #9f1239, #f97316)'
    : 'linear-gradient(135deg, #312e81, #4f46e5)'

  return (
    <div style={{
      width: '100%',
      height: '100%',
      background: bg,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#ffffff',
      ...style,
    }}>
      <span style={{ fontSize: 24, fontWeight: 900 }}>{(product?.name || 'SV').slice(0, 2).toUpperCase()}</span>
      <span style={{ fontSize: 10, opacity: 0.85, marginTop: 3 }}>No Photo Yet</span>
    </div>
  )
}
