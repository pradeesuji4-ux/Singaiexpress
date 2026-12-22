import React from 'react'

export function ProductArtwork({ product, style = {} }) {
  const name = (product?.name || '').toLowerCase()
  const bType = product?.business_type || 'standard'
  const rawImg = product?.image || ''

  // Only render external <img> if it's a valid cloudinary/https://cloudinary.com URL
  const isValidCloudImg = rawImg.startsWith('https://cloudinary.com')

  if (isValidCloudImg) {
    return (
      <img
        src={rawImg}
        alt={product?.name || 'Product'}
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', ...style }}
      />
    )
  }

  // Pick bespoke theme & crisp vector illustration based on product name / store
  let bg = 'linear-gradient(135deg, #312e81 0%, #4f46e5 100%)'
  let label = (product?.name || 'ITEM').slice(0, 2).toUpperCase()
  let iconType = 'bag'

  if (name.includes('earbud') || name.includes('headphone') || name.includes('audio') || name.includes('watch')) {
    bg = 'linear-gradient(135deg, #1e1b4b 0%, #6366f1 100%)'
    iconType = 'tech'
  } else if (name.includes('shirt') || name.includes('cotton') || name.includes('pradeep') || name.includes('dress')) {
    bg = 'linear-gradient(135deg, #3730a3 0%, #818cf8 100%)'
    iconType = 'shirt'
  } else if (name.includes('milk')) {
    bg = 'linear-gradient(135deg, #065f46 0%, #10b981 100%)'
    iconType = 'milk'
  } else if (name.includes('egg')) {
    bg = 'linear-gradient(135deg, #b45309 0%, #f59e0b 100%)'
    iconType = 'egg'
  } else if (name.includes('bread')) {
    bg = 'linear-gradient(135deg, #92400e 0%, #d97706 100%)'
    iconType = 'bread'
  } else if (name.includes('burger') || name.includes('sandwich')) {
    bg = 'linear-gradient(135deg, #9f1239 0%, #f43f5e 100%)'
    iconType = 'food'
  } else if (name.includes('shake') || name.includes('chocolate') || name.includes('drink')) {
    bg = 'linear-gradient(135deg, #701a75 0%, #d946ef 100%)'
    iconType = 'shake'
  } else if (bType === 'daily_needs') {
    bg = 'linear-gradient(135deg, #065f46 0%, #10b981 100%)'
  } else if (bType === 'nightbite') {
    bg = 'linear-gradient(135deg, #9f1239 0%, #f97316 100%)'
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: bg,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        color: '#ffffff',
        ...style
      }}
    >
      <div style={{ position: 'absolute', width: 110, height: 110, borderRadius: '50%', background: 'rgba(255,255,255,0.12)', top: -25, right: -25 }} />
      <div style={{ position: 'absolute', width: 80, height: 80, borderRadius: '50%', background: 'rgba(255,255,255,0.08)', bottom: -20, left: -20 }} />

      {iconType === 'tech' && (
        <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
        </svg>
      )}
      {iconType === 'shirt' && (
        <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
        </svg>
      )}
      {iconType === 'milk' && (
        <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 2h8" /><path d="M9 2v2.789a4 4 0 0 1-.672 2.219l-.656.984A4 4 0 0 0 7 10.212V20a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-9.789a4 4 0 0 0-.672-2.219l-.656-.984A4 4 0 0 1 15 4.788V2" />
        </svg>
      )}
      {iconType === 'egg' && (
        <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22c6.23-.05 7.87-5.57 7.5-10-.36-4.34-3.95-9.96-7.5-10-3.55.04-7.14 5.66-7.5 10-.37 4.43 1.27 9.95 7.5 10z" />
        </svg>
      )}
      {iconType === 'bread' && (
        <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 5c2.5 0 4.5 1.8 4.5 4 0 1.4-.8 2.6-2 3.3V19a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2v-6.7C3.3 11.6 2.5 10.4 2.5 9c0-2.2 2-4 4.5-4h10z" />
        </svg>
      )}
      {iconType === 'food' && (
        <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 11h18a1 1 0 0 1 1 1v.5a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 2 12.5V12a1 1 0 0 1 1-1Z" />
          <path d="M5 11V9a7 7 0 0 1 14 0v2" />
          <path d="M4 15v2a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-2" />
        </svg>
      )}
      {iconType === 'shake' && (
        <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 8h1a4 4 0 1 1 0 8h-1" /><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
        </svg>
      )}
      {iconType === 'bag' && (
        <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      )}

      <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', marginTop: 8, opacity: 0.9 }}>
        {label}
      </span>
    </div>
  )
}
