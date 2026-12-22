import React, { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { ShoppingBag, Sparkles, ArrowRight, ShoppingBasket, Utensils, Store, Home } from 'lucide-react'

const buildPhoto = (id) => ['https:/', ['images', 'pexels', 'com'].join('.'), 'photos', id, `pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=600`].join('/')

const FEATURED_CARDS = [
  {
    storeName: 'ShopVerse',
    badgeBg: 'rgba(99, 102, 241, 0.32)',
    badgeColor: '#c7d2fe',
    bg: '#1e1b4b',
    delayMs: 0,
    items: [
      { img: buildPhoto('437037'), title: 'Smart Watches', subtitle: '2-Day Delivery', price: '₹2,499' },
      { img: buildPhoto('788946'), title: 'Smartphones', subtitle: 'Top Brands', price: '₹14,999' },
      { img: buildPhoto('374074'), title: 'Laptops & Tech', subtitle: 'Verified Warranty', price: '₹38,999' },
      { img: buildPhoto('2529148'), title: 'Stylish Sneakers', subtitle: 'Trendy Footwear', price: '₹1,299' },
      { img: buildPhoto('5632402'), title: 'Trendy Fashion', subtitle: 'Men & Women', price: '₹799' },
      { img: buildPhoto('298863'), title: 'Casual Wear', subtitle: 'Singampunari Delivery', price: '₹649' },
      { img: buildPhoto('3394650'), title: 'Wireless Audio', subtitle: 'Pro Sound', price: '₹1,899' },
    ],
  },
  {
    storeName: 'Daily Needs',
    badgeBg: 'rgba(16, 185, 129, 0.3)',
    badgeColor: '#a7f3d0',
    bg: '#064e3b',
    delayMs: 350,
    items: [
      { img: buildPhoto('248412'), title: 'Fresh Farm Milk', subtitle: '1-Hr Delivery', price: '₹65' },
      { img: buildPhoto('1435904'), title: 'Fresh Vegetables', subtitle: 'Morning Harvest', price: '₹45' },
      { img: buildPhoto('1132047'), title: 'Organic Fruits', subtitle: 'Farm Fresh', price: '₹120' },
      { img: buildPhoto('1775043'), title: 'Bakery & Bread', subtitle: 'Baked Daily', price: '₹50' },
      { img: buildPhoto('824635'), title: 'Farm Fresh Eggs', subtitle: 'Pack of 6 / 12', price: '₹72' },
      { img: buildPhoto('264636'), title: 'Daily Groceries', subtitle: '60-Min Doorstep', price: '₹199' },
      { img: buildPhoto('1656663'), title: 'Fresh Greens', subtitle: 'Clean & Hygienic', price: '₹30' },
    ],
  },
  {
    storeName: 'NightBite',
    badgeBg: 'rgba(249, 115, 22, 0.32)',
    badgeColor: '#fed7aa',
    bg: '#7c2d12',
    delayMs: 700,
    items: [
      { img: buildPhoto('1639557'), title: 'Grilled Burger', subtitle: 'Hot & Loaded', price: '₹149' },
      { img: buildPhoto('1187766'), title: 'Chilled Mint Mojito', subtitle: 'Refreshing Cooler', price: '₹89' },
      { img: buildPhoto('1600711'), title: 'Club Sandwich', subtitle: 'Crispy & Cheesy', price: '₹119' },
      { img: buildPhoto('825661'), title: 'Hot Cheese Pizza', subtitle: 'Freshly Baked', price: '₹249' },
      { img: buildPhoto('1583884'), title: 'Crispy French Fries', subtitle: 'Peri-Peri Masala', price: '₹99' },
      { img: buildPhoto('3727250'), title: 'Thick Milkshake', subtitle: 'Rich Chocolate', price: '₹129' },
      { img: buildPhoto('461198'), title: 'Spicy Shawarma', subtitle: 'Evening Special', price: '₹139' },
    ],
  },
  {
    storeName: '3-in-1 Deals',
    badgeBg: 'rgba(236, 72, 153, 0.32)',
    badgeColor: '#fbcfe8',
    bg: '#500724',
    delayMs: 1050,
    items: [
      { img: buildPhoto('3394650'), title: 'Wireless Headphones', subtitle: 'ShopVerse · 2 Days', price: '₹1,899' },
      { img: buildPhoto('264636'), title: 'Home Essentials', subtitle: 'Daily Needs · 1 Hr', price: '₹299' },
      { img: buildPhoto('825661'), title: 'Evening Combos', subtitle: 'NightBite · Hot 1 Hr', price: '₹299' },
      { img: buildPhoto('5632402'), title: 'Festival Offers', subtitle: 'ShopVerse · 2 Days', price: '₹499' },
      { img: buildPhoto('1132047'), title: 'Healthy Basket', subtitle: 'Daily Needs · 1 Hr', price: '₹180' },
      { img: buildPhoto('1600711'), title: 'Quick Snacks', subtitle: 'NightBite · Hot 1 Hr', price: '₹110' },
      { img: buildPhoto('437037'), title: 'Smart Gadgets', subtitle: 'ShopVerse · 2 Days', price: '₹1,499' },
    ],
  },
]

function MergedShowcaseTile({ card, slideIdx, index }) {
  const [localIdx, setLocalIdx] = useState(0)

  useEffect(() => {
    const t = setTimeout(() => {
      setLocalIdx(slideIdx % card.items.length)
    }, card.delayMs)
    return () => clearTimeout(t)
  }, [slideIdx, card.delayMs, card.items.length])

  const current = card.items[localIdx]

  return (
    <div
      style={{
        background: 'rgba(255, 255, 255, 0.03)',
        borderRight: index % 2 === 0 ? '1px solid rgba(255, 255, 255, 0.08)' : 'none',
        borderBottom: index < 2 ? '1px solid rgba(255, 255, 255, 0.08)' : 'none',
        overflow: 'hidden',
        cursor: 'default',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ height: 84, background: card.bg, overflow: 'hidden', position: 'relative' }}>
        {card.items.map((item, idx) => (
          <img
            key={item.title}
            src={item.img}
            alt={item.title}
            loading={idx === 0 ? 'eager' : 'lazy'}
            onError={(e) => { e.currentTarget.src = card.items[0].img }}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: idx === localIdx ? 1 : 0,
              transform: idx === localIdx ? 'scale(1.06)' : 'scale(1)',
              transition: 'opacity 1.15s cubic-bezier(0.4, 0, 0.2, 1), transform 4.2s ease-out',
              pointerEvents: 'none',
            }}
          />
        ))}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(15,23,42,0.85) 0%, transparent 55%)' }} />
        <span style={{
          position: 'absolute',
          top: 7,
          right: 7,
          fontSize: 8.5,
          fontWeight: 800,
          color: card.badgeColor,
          background: 'rgba(15, 23, 42, 0.72)',
          backdropFilter: 'blur(6px)',
          padding: '2.5px 7px',
          borderRadius: 999,
          border: '1px solid rgba(255,255,255,0.14)',
        }}>
          {card.storeName}
        </span>
      </div>

      <div style={{ padding: '8px 10px 10px', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {current.title}
          </div>
          <div style={{ fontSize: 9.5, color: '#94a3b8' }}>
            {current.subtitle}
          </div>
        </div>
        <span style={{ fontSize: 12.5, fontWeight: 900, color: '#ffffff', flexShrink: 0 }}>{current.price}</span>
      </div>
    </div>
  )
}

function MergedDeliveryTrack() {
  const [stage, setStage] = useState(0)

  useEffect(() => {
    let t1, t2, loop
    const runCycle = () => {
      setStage(0)
      t1 = setTimeout(() => setStage(1), 2200)
      t2 = setTimeout(() => setStage(2), 6200)
    }
    runCycle()
    loop = setInterval(runCycle, 8500)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearInterval(loop)
    }
  }, [])

  const stageBadges = [
    { text: '📦 Picking Product & Packing into Box...', color: '#fde047' },
    { text: '🛵 Rider On The Way to Singampunari...', color: '#38bdf8' },
    { text: '🏠 Handing Over Parcel at Your Doorstep! ✓', color: '#34d399' },
  ]
  const currentBadge = stageBadges[stage]

  return (
    <div style={{
      padding: '14px 14px 10px',
      borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      <style>{`
        @keyframes parcelDropIn {
          0% { transform: translate(-18px, -16px) scale(0.75) rotate(-12deg); opacity: 0.4; }
          60% { transform: translate(-4px, -10px) scale(1.05) rotate(4deg); opacity: 1; }
          100% { transform: translate(0px, 0px) scale(1) rotate(0deg); opacity: 1; }
        }
        @keyframes bikeVibrate {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-2.4px); }
        }
        @keyframes spinTire {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes roadDashMove {
          0% { background-position: 0 0; }
          100% { background-position: -48px 0; }
        }
        @keyframes handoverWave {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(-18deg); }
        }
      `}</style>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 8 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, fontWeight: 800, color: '#c7d2fe' }}>
          <Store size={13} color="#818cf8" /> Store Hub
        </span>

        <span style={{
          fontSize: 10,
          fontWeight: 800,
          color: currentBadge.color,
          background: 'rgba(255, 255, 255, 0.07)',
          padding: '3px 10px',
          borderRadius: 999,
          transition: 'all 0.4s ease',
          whiteSpace: 'nowrap',
        }}>
          {currentBadge.text}
        </span>

        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10.5, fontWeight: 800, color: '#fde047' }}>
          <Home size={13} color="#facc15" /> Doorstep
        </span>
      </div>

      <div style={{ position: 'relative', height: 60, width: '100%' }}>
        <div style={{
          position: 'absolute',
          left: 4,
          bottom: 8,
          width: 34,
          height: 38,
          borderRadius: 8,
          background: 'rgba(99, 102, 241, 0.2)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1,
        }}>
          <span style={{ fontSize: 15 }}>{stage === 0 ? '🎁' : '🏪'}</span>
          <span style={{ fontSize: 7.5, fontWeight: 800, color: '#c7d2fe' }}>HUB</span>
        </div>

        <div style={{
          position: 'absolute',
          right: 4,
          bottom: 8,
          width: 36,
          height: 38,
          borderRadius: 8,
          background: stage === 2 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(250, 204, 21, 0.14)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.4s ease',
          zIndex: 1,
        }}>
          <span style={{ fontSize: 16 }}>{stage === 2 ? '🎉' : '🏠'}</span>
          <span style={{ fontSize: 7.5, fontWeight: 800, color: '#fde047' }}>HOME</span>
        </div>

        <div style={{
          position: 'absolute',
          bottom: 7,
          left: stage === 0 ? '36px' : stage === 1 ? '44%' : 'calc(100% - 122px)',
          transition: stage === 0
            ? 'left 0.4s ease'
            : stage === 1
            ? 'left 3.8s cubic-bezier(0.25, 0.8, 0.25, 1)'
            : 'left 1.8s ease-out',
          zIndex: 3,
        }}>
          <div style={{ animation: stage === 1 ? 'bikeVibrate 0.35s ease-in-out infinite' : 'none', position: 'relative' }}>
            {stage === 0 && (
              <div style={{
                position: 'absolute',
                top: -12,
                left: 2,
                background: '#facc15',
                color: '#0f172a',
                fontSize: 9,
                fontWeight: 900,
                padding: '1px 5px',
                borderRadius: 5,
                animation: 'parcelDropIn 1.4s ease-out forwards',
              }}>
                📦 +1
              </div>
            )}

            {stage === 2 && (
              <div style={{
                position: 'absolute',
                top: -14,
                right: -6,
                background: '#10b981',
                color: '#ffffff',
                fontSize: 9,
                fontWeight: 900,
                padding: '2px 6px',
                borderRadius: 6,
                animation: 'handoverWave 0.8s ease-in-out infinite',
              }}>
                📦 Delivered!
              </div>
            )}

            <svg width="82" height="46" viewBox="0 0 82 48" fill="none">
              {stage === 1 && (
                <g opacity="0.85">
                  <rect x="0" y="16" width="10" height="2" rx="1" fill="#38bdf8" />
                  <rect x="2" y="22" width="13" height="2" rx="1" fill="#a78bfa" />
                  <rect x="0" y="28" width="8" height="2" rx="1" fill="#f472b6" />
                </g>
              )}
              <rect x="14" y="14" width="17" height="15" rx="3" fill="#4f46e5" stroke="#c7d2fe" strokeWidth="1.4" />
              <line x1="17" y1="20" x2="28" y2="20" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M34 26L39 15L49 17L52 24" stroke="#38bdf8" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="41" cy="9" r="5.5" fill="#f8fafc" />
              <path d="M42 7H47C47 10 45 11.5 42 11.5V7Z" fill="#0f172a" />
              <path d="M22 31H56L62 21H54L50 28H32L26 24H20L22 31Z" fill="#f97316" />
              <line x1="58" y1="21" x2="63" y2="36" stroke="#e2e8f0" strokeWidth="2.8" strokeLinecap="round" />
              <polygon points="63,20 81,14 81,27" fill="#fde047" opacity="0.32" />
              <g style={{ transformOrigin: '26px 37px', animation: stage === 1 ? 'spinTire 0.45s linear infinite' : 'none' }}>
                <circle cx="26" cy="37" r="7.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2.2" />
                <line x1="26" y1="30" x2="26" y2="44" stroke="#94a3b8" strokeWidth="1.4" />
                <line x1="19" y1="37" x2="33" y2="37" stroke="#94a3b8" strokeWidth="1.4" />
              </g>
              <g style={{ transformOrigin: '63px 37px', animation: stage === 1 ? 'spinTire 0.45s linear infinite' : 'none' }}>
                <circle cx="63" cy="37" r="7.5" fill="#0f172a" stroke="#cbd5e1" strokeWidth="2.2" />
                <line x1="63" y1="30" x2="63" y2="44" stroke="#94a3b8" strokeWidth="1.4" />
                <line x1="56" y1="37" x2="70" y2="37" stroke="#94a3b8" strokeWidth="1.4" />
              </g>
            </svg>
          </div>
        </div>

        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 5,
          background: 'rgba(255,255,255,0.08)',
          borderRadius: 999,
          overflow: 'hidden',
        }}>
          <div style={{
            width: '100%',
            height: 2,
            marginTop: 1.5,
            backgroundImage: 'repeating-linear-gradient(90deg, #fde047 0px, #fde047 14px, transparent 14px, transparent 28px)',
            backgroundSize: '48px 2px',
            animation: stage === 1 ? 'roadDashMove 0.5s linear infinite' : 'none',
          }} />
        </div>
      </div>
    </div>
  )
}

function WelcomePage() {
  const history = useHistory()
  const { userInfo } = useSelector((state) => state.userLoginReducer || {})
  const rawName = userInfo?.name || userInfo?.username || userInfo?.email?.split('@')[0] || 'User'
  const displayName = rawName.charAt(0).toUpperCase() + rawName.slice(1)

  const [slideIdx, setSlideIdx] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % 7)
    }, 4200)
    return () => clearInterval(timer)
  }, [])

  const desktopPhotos = [
    buildPhoto('788946'),
    buildPhoto('1435904'),
    buildPhoto('1639557'),
    buildPhoto('2529148'),
    buildPhoto('248412'),
    buildPhoto('1187766'),
    buildPhoto('437037'),
  ]

  const activeStoreHighlight = slideIdx % 3

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at 15% 12%, #3b0764 0%, #1e1b4b 38%, #0f172a 72%, #06131f 100%)',
      color: '#ffffff',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      padding: '22px 14px 32px',
      position: 'relative',
      overflow: 'hidden',
      fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      {/* Multi-Color Ambient Glows */}
      <div style={{ position: 'absolute', top: '-4%', left: '-6%', width: 320, height: 320, borderRadius: '50%', background: 'radial-gradient(circle, rgba(236,72,153,0.34), transparent 70%)', filter: 'blur(35px)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', top: '12%', right: '-8%', width: 340, height: 340, borderRadius: '50%', background: 'radial-gradient(circle, rgba(56,189,248,0.3), transparent 70%)', filter: 'blur(35px)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '12%', left: '15%', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.25), transparent 70%)', filter: 'blur(35px)', pointerEvents: 'none' }} />

      <div style={{ maxWidth: 980, width: '100%', margin: '0 auto', position: 'relative', zIndex: 2 }}>
        {/* 1. TOP WELCOME USER GREETING */}
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 10,
              background: 'linear-gradient(135deg, #6366f1, #ec4899)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 6px 18px rgba(236,72,153,0.45)',
            }}>
              <ShoppingBag size={17} color="#fff" />
            </div>
            <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '0.03em', color: '#f8fafc' }}>
              SingaiExpress MarketPlace
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 6 }}>
            <Sparkles size={26} color="#facc15" />
            <h1 style={{
              fontSize: 'clamp(30px, 6.8vw, 52px)',
              fontWeight: 900,
              lineHeight: 1.1,
              margin: 0,
              background: 'linear-gradient(90deg, #fde047 0%, #fb7185 35%, #c084fc 70%, #38bdf8 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em',
            }}>
              Welcome, {displayName}!
            </h1>
            <Sparkles size={26} color="#38bdf8" />
          </div>

          <h2 style={{ fontSize: 'clamp(17px, 3.8vw, 24px)', fontWeight: 800, color: '#f1f5f9', margin: '0 0 6px' }}>
            Discover Exceptional Products
          </h2>

          <p style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.5, maxWidth: 500, margin: '0 auto' }}>
            Singampunari's 3-in-1 Super App — ShopVerse Marketplace, SingaiExpress Daily Needs & NightBite Cravings.
          </p>
        </div>

        {/* 2. ONE SINGLE UNIFIED MERGED GLASS CANVAS (Delivery Animation + Device Mockup + 4 Store Tiles) */}
        <div style={{
          background: 'linear-gradient(165deg, rgba(30, 27, 75, 0.68) 0%, rgba(15, 23, 42, 0.86) 100%)',
          backdropFilter: 'blur(18px)',
          borderRadius: 24,
          border: '1px solid rgba(255, 255, 255, 0.14)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.6)',
          overflow: 'hidden',
          marginBottom: 20,
        }}>
          {/* Section A: Merged Delivery Story Track */}
          <MergedDeliveryTrack />

          {/* Section B: Merged Desktop & Mobile Preview */}
          <div style={{
            padding: '16px 14px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(255, 255, 255, 0.015)',
          }}>
            <div style={{ maxWidth: 440, margin: '0 auto', position: 'relative', padding: '2px 12px 10px 0' }}>
              <div style={{
                background: 'rgba(15, 23, 42, 0.65)',
                borderRadius: 14,
                border: '1.5px solid rgba(167, 139, 250, 0.3)',
                padding: 11,
                width: '88%',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 }}>
                  <span style={{ fontSize: 10, fontWeight: 800, color: '#a5b4fc', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <ShoppingBag size={11} /> MarketPlace
                  </span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444' }} />
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f59e0b' }} />
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 10, alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, lineHeight: 1.2, marginBottom: 4 }}>
                      3 Stores.<br />One Super App.
                    </div>
                    <div style={{ fontSize: 9, color: '#94a3b8', lineHeight: 1.35, marginBottom: 6 }}>
                      Marketplace · Daily Needs · NightBite
                    </div>
                    <span style={{
                      display: 'inline-block', fontSize: 8.5, fontWeight: 700,
                      background: 'linear-gradient(90deg, #ec4899, #8b5cf6)',
                      padding: '2.5px 9px', borderRadius: 999,
                    }}>
                      Live Preview
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                    {[0, 1, 2].map((offset) => (
                      <div
                        key={offset}
                        style={{
                          position: 'relative',
                          height: 38,
                          borderRadius: 7,
                          overflow: 'hidden',
                          gridColumn: offset === 2 ? 'span 2' : 'auto',
                          background: '#1e293b',
                        }}
                      >
                        {desktopPhotos.map((url, pIdx) => (
                          <img
                            key={url + offset}
                            src={url}
                            alt="Showcase"
                            style={{
                              position: 'absolute',
                              inset: 0,
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              opacity: pIdx === (slideIdx + offset) % 7 ? 1 : 0,
                              transition: 'opacity 1.2s ease-in-out',
                            }}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{
                position: 'absolute',
                right: 0,
                bottom: 4,
                width: 122,
                background: 'linear-gradient(180deg, rgba(59, 7, 100, 0.92), rgba(15, 23, 42, 0.96))',
                borderRadius: 16,
                border: '1.5px solid rgba(244, 114, 182, 0.4)',
                padding: 8,
                boxShadow: '0 12px 28px rgba(0, 0, 0, 0.6)',
              }}>
                <div style={{ width: 24, height: 2.5, background: 'rgba(255,255,255,0.25)', borderRadius: 999, margin: '0 auto 5px' }} />
                <div style={{ fontSize: 9, fontWeight: 800, lineHeight: 1.2, marginBottom: 5 }}>
                  Discover<br />Exceptional<br />Products
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3.5 }}>
                  {[
                    { label: 'ShopVerse', icon: ShoppingBag, color: '#818cf8' },
                    { label: 'Daily Needs', icon: ShoppingBasket, color: '#34d399' },
                    { label: 'NightBite', icon: Utensils, color: '#fb923c' },
                  ].map((s, idx) => {
                    const SIcon = s.icon
                    const isLit = activeStoreHighlight === idx
                    return (
                      <div
                        key={s.label}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 5,
                          background: isLit ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.05)',
                          border: isLit ? `1px solid ${s.color}` : '1px solid transparent',
                          padding: '3px 6px', borderRadius: 6,
                          transition: 'all 0.8s ease',
                        }}
                      >
                        <SIcon size={9.5} color={s.color} />
                        <span style={{ fontSize: 8, fontWeight: 700 }}>{s.label}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Section C: Merged 2x2 Seamless Showcase Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
          }}>
            {FEATURED_CARDS.map((card, idx) => (
              <MergedShowcaseTile key={card.storeName} card={card} slideIdx={slideIdx} index={idx} />
            ))}
          </div>
        </div>

        {/* 3. STANDALONE VIBRANT "SHOP NOW" BUTTON */}
        <div>
          <button
            type="button"
            onClick={() => history.push('/home?business=standard')}
            style={{
              width: '100%',
              padding: '15px 24px',
              borderRadius: 16,
              border: '1px solid rgba(255, 255, 255, 0.35)',
              background: 'linear-gradient(135deg, #4f46e5 0%, #9333ea 50%, #ec4899 100%)',
              color: '#ffffff',
              fontSize: 16,
              fontWeight: 900,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              boxShadow: '0 12px 30px rgba(147, 51, 234, 0.55)',
            }}
          >
            <span>Shop Now</span>
            <ArrowRight size={19} />
          </button>
        </div>
      </div>
    </div>
  )
}

export default WelcomePage
