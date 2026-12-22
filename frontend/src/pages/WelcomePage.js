import React from 'react'
import { useSelector } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { ShoppingBag, Sparkles, ArrowRight, ShoppingBasket, Utensils } from 'lucide-react'

const buildPhoto = (id) => ['https:/', ['images', 'pexels', 'com'].join('.'), 'photos', id, `pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=600`].join('/')

const FEATURED_CARDS = [
  {
    title: 'ShopVerse Tech',
    subtitle: 'Smart Watches & Gadgets',
    price: '₹2,499',
    store: 'standard',
    bg: '#f8fafc',
    img: buildPhoto('437037'),
  },
  {
    title: 'Daily Fresh Milk',
    subtitle: 'SingaiExpress 1-Hr Delivery',
    price: '₹65',
    store: 'daily_needs',
    bg: '#ecfdf5',
    img: buildPhoto('248412'),
  },
  {
    title: 'NightBite Burger',
    subtitle: 'Hot Grilled & Loaded',
    price: '₹149',
    store: 'nightbite',
    bg: '#fff7ed',
    img: buildPhoto('1639557'),
  },
  {
    title: 'Wireless Audio',
    subtitle: 'Noise Cancelling Pro',
    price: '₹1,899',
    store: 'standard',
    bg: '#fefce8',
    img: buildPhoto('3394650'),
  },
]

function WelcomePage() {
  const history = useHistory()
  const { userInfo } = useSelector((state) => state.userLoginReducer || {})
  const rawName = userInfo?.name || userInfo?.username || userInfo?.email?.split('@')[0] || 'User'
  const displayName = rawName.charAt(0).toUpperCase() + rawName.slice(1)

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at 20% 20%, #311068 0%, #150c38 45%, #09071a 100%)',
      color: '#ffffff',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      padding: '24px 16px',
      position: 'relative',
      overflow: 'hidden',
      fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      {/* Glowing Nebula Effects */}
      <div style={{ position: 'absolute', top: '8%', left: '35%', width: 340, height: 340, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.35), transparent 70%)', filter: 'blur(30px)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '5%', right: '10%', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.3), transparent 70%)', filter: 'blur(30px)', pointerEvents: 'none' }} />

      <div style={{ maxWidth: 1060, width: '100%', margin: '0 auto', position: 'relative', zIndex: 2 }}>
        {/* TOP SPLIT SECTION: Left Welcome Hero + Right Desktop & Mobile Mockup */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 28,
          alignItems: 'center',
          marginBottom: 28,
        }}>
          {/* LEFT HERO TEXT */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{
                width: 34, height: 34, borderRadius: 10,
                background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 6px 16px rgba(124,58,237,0.5)',
              }}>
                <ShoppingBag size={18} color="#fff" />
              </div>
              <span style={{ fontWeight: 800, fontSize: 17, letterSpacing: '0.02em' }}>SingaiExpress MarketPlace</span>
            </div>

            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.22)',
              padding: '5px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700,
              color: '#e9d5ff', marginBottom: 14,
            }}>
              <Sparkles size={13} color="#facc15" />
              <span>Welcome, {displayName}!</span>
            </div>

            <h1 style={{
              fontSize: 'clamp(30px, 5vw, 46px)',
              fontWeight: 900,
              lineHeight: 1.12,
              margin: '0 0 14px',
              letterSpacing: '-0.02em',
            }}>
              Discover<br />Exceptional<br />Products
            </h1>

            <p style={{
              fontSize: 14,
              color: '#cbd5e1',
              lineHeight: 1.55,
              maxWidth: 420,
              margin: 0,
            }}>
              Welcome to our 3-in-1 store — ShopVerse Marketplace, SingaiExpress Daily Needs, and NightBite Cravings delivered fast to your doorstep.
            </p>
          </div>

          {/* RIGHT DESKTOP MONITOR + PHONE MOCKUP */}
          <div style={{ position: 'relative', padding: '10px 14px 20px 0' }}>
            {/* Desktop Screen Frame */}
            <div style={{
              background: 'linear-gradient(160deg, #1e1b4b 0%, #0f172a 100%)',
              borderRadius: 18,
              border: '3px solid rgba(148, 163, 184, 0.35)',
              padding: 14,
              boxShadow: '0 24px 50px rgba(0, 0, 0, 0.65)',
              width: '88%',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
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
                  <div style={{ fontSize: 14, fontWeight: 800, lineHeight: 1.2, marginBottom: 6 }}>
                    3 Stores.<br />One Super App.
                  </div>
                  <div style={{ fontSize: 9, color: '#94a3b8', lineHeight: 1.4, marginBottom: 8 }}>
                    Marketplace · Daily Needs · NightBite
                  </div>
                  <span style={{
                    display: 'inline-block', fontSize: 9, fontWeight: 700,
                    background: 'linear-gradient(90deg, #6366f1, #8b5cf6)',
                    padding: '4px 10px', borderRadius: 999,
                  }}>
                    Explore Now
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <img src={buildPhoto('788946')} alt="Tech" style={{ width: '100%', height: 48, objectFit: 'cover', borderRadius: 8 }} />
                  <img src={buildPhoto('1435904')} alt="Fresh" style={{ width: '100%', height: 48, objectFit: 'cover', borderRadius: 8 }} />
                  <img src={buildPhoto('2529148')} alt="Shoes" style={{ width: '100%', height: 48, objectFit: 'cover', borderRadius: 8, gridColumn: 'span 2' }} />
                </div>
              </div>
            </div>

            {/* Monitor Stand */}
            <div style={{ width: '26%', height: 14, background: 'linear-gradient(180deg, #64748b, #334155)', margin: '0 auto 0 31%', borderBottomLeftRadius: 6, borderBottomRightRadius: 6 }} />
            <div style={{ width: '42%', height: 5, background: '#475569', margin: '0 auto 0 23%', borderRadius: 999 }} />

            {/* Overlapping Mobile Phone Mockup */}
            <div style={{
              position: 'absolute',
              right: 0,
              bottom: 6,
              width: 132,
              background: 'linear-gradient(180deg, #2e1065 0%, #0f172a 100%)',
              borderRadius: 20,
              border: '3px solid rgba(196, 181, 253, 0.45)',
              padding: 10,
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.75)',
            }}>
              <div style={{ width: 28, height: 3, background: 'rgba(255,255,255,0.25)', borderRadius: 999, margin: '0 auto 8px' }} />
              <div style={{ fontSize: 10, fontWeight: 800, lineHeight: 1.2, marginBottom: 6 }}>
                Discover<br />Exceptional<br />Products
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(255,255,255,0.08)', padding: '4px 6px', borderRadius: 7 }}>
                  <ShoppingBag size={10} color="#818cf8" />
                  <span style={{ fontSize: 8, fontWeight: 700 }}>ShopVerse</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(255,255,255,0.08)', padding: '4px 6px', borderRadius: 7 }}>
                  <ShoppingBasket size={10} color="#34d399" />
                  <span style={{ fontSize: 8, fontWeight: 700 }}>Daily Needs</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(255,255,255,0.08)', padding: '4px 6px', borderRadius: 7 }}>
                  <Utensils size={10} color="#fb923c" />
                  <span style={{ fontSize: 8, fontWeight: 700 }}>NightBite</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM ROW: 4 PRODUCT SHOWCASE CARDS + SHOP NOW BUTTON */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 12,
          alignItems: 'stretch',
        }}>
          {FEATURED_CARDS.map((card) => (
            <div
              key={card.title}
              onClick={() => history.push(`/home?business=${card.store}`)}
              style={{
                background: 'rgba(15, 23, 42, 0.85)',
                borderRadius: 14,
                overflow: 'hidden',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                boxShadow: '0 10px 25px rgba(0, 0, 0, 0.45)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ height: 96, background: card.bg, overflow: 'hidden' }}>
                <img src={card.img} alt={card.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </div>
              <div style={{ padding: '10px 10px 11px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#f8fafc', marginBottom: 2 }}>{card.title}</div>
                  <div style={{ fontSize: 10, color: '#94a3b8', marginBottom: 8 }}>{card.subtitle}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 13, fontWeight: 800, color: '#ffffff' }}>{card.price}</span>
                  <span style={{
                    fontSize: 9, fontWeight: 700, color: '#fff',
                    background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                    padding: '3px 8px', borderRadius: 6,
                  }}>
                    Explore
                  </span>
                </div>
              </div>
            </div>
          ))}

          {/* SHOP NOW ACTION CARD */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '12px 6px',
          }}>
            <button
              type="button"
              onClick={() => history.push('/stores/')}
              style={{
                width: '100%',
                padding: '16px 22px',
                borderRadius: 14,
                border: '1px solid rgba(165, 180, 252, 0.45)',
                background: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)',
                color: '#ffffff',
                fontSize: 16,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: '0 12px 28px rgba(59, 130, 246, 0.45)',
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
