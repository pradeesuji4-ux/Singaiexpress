import React, { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { ShoppingBag, Sparkles, ArrowRight, ShoppingBasket, Utensils, MapPin, Home } from 'lucide-react'

const buildPhoto = (id) => ['https:/', ['images', 'pexels', 'com'].join('.'), 'photos', id, `pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=600`].join('/')

const FEATURED_CARDS = [
  {
    storeName: 'ShopVerse',
    badgeBg: 'rgba(99, 102, 241, 0.32)',
    badgeColor: '#c7d2fe',
    borderGlow: 'rgba(129, 140, 248, 0.35)',
    bg: '#1e1b4b',
    delayMs: 0,
    items: [
      { img: buildPhoto('437037'), title: 'Smart Watches', subtitle: '2-Day Delivery', price: '₹2,499' },
      { img: buildPhoto('788946'), title: 'Smartphones', subtitle: 'Top Brands', price: '₹14,999' },
      { img: buildPhoto('7974'), title: 'Laptops & Tech', subtitle: 'Verified Warranty', price: '₹38,999' },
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
    borderGlow: 'rgba(52, 211, 153, 0.35)',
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
    borderGlow: 'rgba(251, 146, 60, 0.38)',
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
    borderGlow: 'rgba(244, 114, 182, 0.38)',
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

function SmoothShowcaseCard({ card, slideIdx }) {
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
        background: 'linear-gradient(160deg, rgba(30, 41, 59, 0.85), rgba(15, 23, 42, 0.92))',
        backdropFilter: 'blur(14px)',
        borderRadius: 16,
        overflow: 'hidden',
        border: `1px solid ${card.borderGlow}`,
        boxShadow: '0 12px 28px rgba(0, 0, 0, 0.5)',
        cursor: 'default',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ height: 86, background: card.bg, overflow: 'hidden', position: 'relative' }}>
        {card.items.map((item, idx) => (
          <img
            key={item.title}
            src={item.img}
            alt={item.title}
            loading={idx === 0 ? 'eager' : 'lazy'}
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
      </div>

      <div style={{ padding: '9px 10px 10px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#f8fafc', marginBottom: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {current.title}
          </div>
          <div style={{ fontSize: 9.5, color: '#cbd5e1', marginBottom: 6 }}>
            {current.subtitle}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 13, fontWeight: 900, color: '#ffffff' }}>{current.price}</span>
          <span style={{
            fontSize: 8.5, fontWeight: 800, color: card.badgeColor,
            background: card.badgeBg,
            padding: '2.5px 7px', borderRadius: 6,
          }}>
            {card.storeName}
          </span>
        </div>
      </div>
    </div>
  )
}

function DeliveryRiderBanner() {
  return (
    <div style={{
      background: 'linear-gradient(135deg, rgba(49, 46, 129, 0.72), rgba(15, 23, 42, 0.9), rgba(6, 78, 59, 0.65))',
      border: '1px solid rgba(167, 139, 250, 0.35)',
      borderRadius: 18,
      padding: '11px 14px 9px',
      margin: '18px 0 22px',
      position: 'relative',
      overflow: 'hidden',
      boxShadow: '0 14px 32px rgba(0, 0, 0, 0.5)',
    }}>
      <style>{`
        @keyframes riderCruise {
          0% { transform: translateX(-85px); }
          100% { transform: translateX(calc(100vw + 40px)); }
        }
        @keyframes bikeBounce {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-2.4px); }
        }
        @keyframes wheelSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes roadScroll {
          0% { background-position: 0 0; }
          100% { background-position: -48px 0; }
        }
        @keyframes windPulse {
          0%, 100% { opacity: 0.3; transform: translateX(0); }
          50% { opacity: 0.95; transform: translateX(-6px); }
        }
      `}</style>

      {/* Top Route Labels */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 10.5, fontWeight: 800, marginBottom: 6 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#c7d2fe' }}>
          <MapPin size={12} color="#818cf8" /> SingaiExpress Hub
        </span>
        <span style={{
          fontSize: 9.5, fontWeight: 800, color: '#6ee7b7',
          background: 'rgba(16, 185, 129, 0.2)', padding: '2.5px 10px', borderRadius: 999,
          border: '1px solid rgba(52, 211, 153, 0.4)',
        }}>
          ⚡ Express Delivery On The Way
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#fde047' }}>
          <Home size={12} color="#facc15" /> Your Doorstep
        </span>
      </div>

      {/* Animated Delivery Bike Track */}
      <div style={{ position: 'relative', height: 54, width: '100%', overflow: 'hidden' }}>
        <div style={{
          position: 'absolute',
          bottom: 6,
          left: 0,
          animation: 'riderCruise 7.5s linear infinite',
          willChange: 'transform',
        }}>
          <div style={{ animation: 'bikeBounce 0.45s ease-in-out infinite', display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginRight: 4, animation: 'windPulse 0.6s ease-in-out infinite' }}>
              <span style={{ width: 14, height: 2, background: '#a78bfa', borderRadius: 2 }} />
              <span style={{ width: 20, height: 2, background: '#38bdf8', borderRadius: 2 }} />
              <span style={{ width: 10, height: 2, background: '#f472b6', borderRadius: 2 }} />
            </div>

            <svg width="74" height="44" viewBox="0 0 74 44" fill="none" xmlns="http://w3.org">
              <rect x="6" y="13" width="16" height="14" rx="3" fill="#4f46e5" stroke="#c7d2fe" strokeWidth="1.2" />
              <path d="M9 19H19" stroke="#fde047" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M26 24L31 14L40 16L43 22" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="33" cy="8" r="5" fill="#f8fafc" />
              <path d="M34 6.5H38.5C38.5 9 36.5 10.5 34 10.5V6.5Z" fill="#0f172a" />
              <path d="M14 29H48L54 20H46L42 26H24L18 22H12L14 29Z" fill="#f97316" />
              <polygon points="55,19 72,14 72,25" fill="url(#headlightGlow)" opacity="0.75" />
              <line x1="50" y1="20" x2="55" y2="33" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
              <g style={{ transformOrigin: '18px 34px', animation: 'wheelSpin 0.5s linear infinite' }}>
                <circle cx="18" cy="34" r="7" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
                <line x1="18" y1="28" x2="18" y2="40" stroke="#e2e8f0" strokeWidth="1.2" />
                <line x1="12" y1="34" x2="24" y2="34" stroke="#e2e8f0" strokeWidth="1.2" />
              </g>
              <g style={{ transformOrigin: '55px 34px', animation: 'wheelSpin 0.5s linear infinite' }}>
                <circle cx="55" cy="34" r="7" fill="#0f172a" stroke="#94a3b8" strokeWidth="2" />
                <line x1="55" y1="28" x2="55" y2="40" stroke="#e2e8f0" strokeWidth="1.2" />
                <line x1="49" y1="34" x2="61" y2="34" stroke="#e2e8f0" strokeWidth="1.2" />
              </g>
              <defs>
                <linearGradient id="headlightGlow" x1="55" y1="19" x2="72" y2="19" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#fde047" />
                  <stop offset="1" stopColor="#fde047" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* Colorful Glowing Road Strip */}
        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 6,
          background: 'linear-gradient(90deg, #312e81, #1e293b, #065f46)',
          borderRadius: 999,
          overflow: 'hidden',
        }}>
          <div style={{
            width: '100%',
            height: 2,
            marginTop: 2,
            backgroundImage: 'repeating-linear-gradient(90deg, #fde047 0px, #fde047 14px, transparent 14px, transparent 28px)',
            backgroundSize: '48px 2px',
            animation: 'roadScroll 0.6s linear infinite',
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
      {/* Multi-Color Vibrant Ambient Glow Orbs */}
      <div style={{ position: 'absolute', top: '-4%', left: '-6%', width: 320, height: 320, borderRadius: '50%', background: 'radial-gradient(circle, rgba(236,72,153,0.34), transparent 70%)', filter: 'blur(35px)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', top: '12%', right: '-8%', width: 340, height: 340, borderRadius: '50%', background: 'radial-gradient(circle, rgba(56,189,248,0.3), transparent 70%)', filter: 'blur(35px)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '18%', left: '15%', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.25), transparent 70%)', filter: 'blur(35px)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '-5%', right: '8%', width: 320, height: 320, borderRadius: '50%', background: 'radial-gradient(circle, rgba(249,115,22,0.28), transparent 70%)', filter: 'blur(35px)', pointerEvents: 'none' }} />

      <div style={{ maxWidth: 1060, width: '100%', margin: '0 auto', position: 'relative', zIndex: 2 }}>
        {/* 1. TOP PROMINENT WELCOME USER HERO SECTION */}
        <div style={{ textAlign: 'center', marginBottom: 14 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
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

          {/* BIG COLORFUL WELCOME USERNAME HEADING */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            marginBottom: 8,
          }}>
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

          <h2 style={{
            fontSize: 'clamp(18px, 3.8vw, 26px)',
            fontWeight: 800,
            color: '#f1f5f9',
            margin: '0 0 8px',
          }}>
            Discover Exceptional Products
          </h2>

          <p style={{
            fontSize: 13,
            color: '#cbd5e1',
            lineHeight: 1.5,
            maxWidth: 520,
            margin: '0 auto',
          }}>
            Singampunari's 3-in-1 Super App — ShopVerse Marketplace, SingaiExpress Daily Needs & NightBite Cravings.
          </p>
        </div>

        {/* 2. MIDDLE LIVE DELIVERY BOY ROAD ANIMATION */}
        <DeliveryRiderBanner />

        {/* 3. DESKTOP MONITOR + PHONE MOCKUP */}
        <div style={{ maxWidth: 460, margin: '0 auto 20px', position: 'relative', padding: '4px 12px 14px 0' }}>
          <div style={{
            background: 'linear-gradient(160deg, #1e1b4b 0%, #0f172a 100%)',
            borderRadius: 16,
            border: '2.5px solid rgba(167, 139, 250, 0.45)',
            padding: 12,
            boxShadow: '0 20px 44px rgba(0, 0, 0, 0.65)',
            width: '88%',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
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
                <div style={{ fontSize: 13, fontWeight: 800, lineHeight: 1.2, marginBottom: 5 }}>
                  3 Stores.<br />One Super App.
                </div>
                <div style={{ fontSize: 9, color: '#94a3b8', lineHeight: 1.35, marginBottom: 7 }}>
                  Marketplace · Daily Needs · NightBite
                </div>
                <span style={{
                  display: 'inline-block', fontSize: 9, fontWeight: 700,
                  background: 'linear-gradient(90deg, #ec4899, #8b5cf6)',
                  padding: '3px 9px', borderRadius: 999,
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
                      height: 40,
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

          <div style={{ width: '24%', height: 10, background: 'linear-gradient(180deg, #64748b, #334155)', margin: '0 auto 0 32%', borderBottomLeftRadius: 5, borderBottomRightRadius: 5 }} />
          <div style={{ width: '40%', height: 4, background: '#475569', margin: '0 auto 0 24%', borderRadius: 999 }} />

          <div style={{
            position: 'absolute',
            right: 0,
            bottom: 2,
            width: 126,
            background: 'linear-gradient(180deg, #3b0764 0%, #0f172a 100%)',
            borderRadius: 18,
            border: '2.5px solid rgba(244, 114, 182, 0.5)',
            padding: 9,
            boxShadow: '0 18px 36px rgba(0, 0, 0, 0.75)',
          }}>
            <div style={{ width: 26, height: 3, background: 'rgba(255,255,255,0.25)', borderRadius: 999, margin: '0 auto 6px' }} />
            <div style={{ fontSize: 9.5, fontWeight: 800, lineHeight: 1.2, marginBottom: 6 }}>
              Discover<br />Exceptional<br />Products
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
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
                      background: isLit ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.06)',
                      border: isLit ? `1px solid ${s.color}` : '1px solid transparent',
                      padding: '3.5px 6px', borderRadius: 6,
                      transition: 'all 0.8s ease',
                    }}
                  >
                    <SIcon size={10} color={s.color} />
                    <span style={{ fontSize: 8, fontWeight: 700 }}>{s.label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* 4. BOTTOM ROW: 4 COLORFUL AUTO-ROTATING SHOWCASE CARDS + SHOP NOW BUTTON */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: 10,
          alignItems: 'stretch',
        }}>
          {FEATURED_CARDS.map((card) => (
            <SmoothShowcaseCard key={card.storeName} card={card} slideIdx={slideIdx} />
          ))}

          {/* ONLY CLICKABLE ACTION: VIBRANT GRADIENT SHOP NOW BUTTON */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '4px 0',
          }}>
            <button
              type="button"
              onClick={() => history.push('/home?business=standard')}
              style={{
                width: '100%',
                padding: '15px 22px',
                borderRadius: 15,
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
    </div>
  )
}

export default WelcomePage
