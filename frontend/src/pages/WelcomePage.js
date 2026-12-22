import React from 'react'
import { useSelector } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { ShoppingBag, ShoppingBasket, Utensils, ArrowRight, Sparkles, ShieldCheck, Zap, Clock } from 'lucide-react'

const buildPhoto = (id) => ['https:/', ['images', 'pexels', 'com'].join('.'), 'photos', id, `pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=600`].join('/')

const SHOWCASE_STORES = [
  {
    id: 'standard',
    title: 'ShopVerse Marketplace',
    subtitle: 'Fashion · Electronics · Home',
    badge: '24/7 OPEN',
    photo: buildPhoto('788946'),
    accent: '#6366f1',
    icon: ShoppingBag,
  },
  {
    id: 'daily_needs',
    title: 'SingaiExpress Daily Needs',
    subtitle: 'Fresh Milk · Fruits · Groceries',
    badge: '1 HR DELIVERY',
    photo: buildPhoto('264636'),
    accent: '#10b981',
    icon: ShoppingBasket,
  },
  {
    id: 'nightbite',
    title: 'NightBite Cravings',
    subtitle: 'Burgers · Mojitos · Sandwiches',
    badge: 'HOT & FRESH',
    photo: buildPhoto('1639557'),
    accent: '#f97316',
    icon: Utensils,
  },
]

function WelcomePage() {
  const history = useHistory()
  const { userInfo } = useSelector((state) => state.userLoginReducer || {})
  const rawName = userInfo?.name || userInfo?.username || userInfo?.email?.split('@')[0] || 'Explorer'
  const displayName = rawName.charAt(0).toUpperCase() + rawName.slice(1)

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at 15% 15%, #1e1b4b 0%, #090d16 55%, #05070c 100%)',
      color: '#f8fafc',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '20px 18px 34px',
      position: 'relative',
      overflow: 'hidden',
      fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      {/* Ambient Glow Orbs */}
      <div style={{ position: 'absolute', top: -80, right: -60, width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.32), transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: -90, left: -70, width: 280, height: 280, borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.24), transparent 70%)', pointerEvents: 'none' }} />

      {/* Top Brand Header */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', maxWidth: 960, width: '100%', margin: '0 auto', zIndex: 2 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 12,
            background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 20px rgba(79,70,229,0.45)',
          }}>
            <ShoppingBag size={19} color="#fff" />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: '0.06em' }}>SINGAIEXPRESS</div>
            <div style={{ fontSize: 10, color: '#94a3b8', letterSpacing: '0.08em' }}>3-IN-1 MARKETPLACE</div>
          </div>
        </div>

        <span style={{
          fontSize: 11, fontWeight: 700, color: '#c7d2fe',
          background: 'rgba(99,102,241,0.16)', border: '1px solid rgba(99,102,241,0.35)',
          padding: '5px 11px', borderRadius: 999,
        }}>
          Singampunari
        </span>
      </header>

      {/* Main Hero & 3-Store Showcase */}
      <main style={{ maxWidth: 960, width: '100%', margin: '24px auto', zIndex: 2 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: 'rgba(139, 92, 246, 0.16)', border: '1px solid rgba(167, 139, 250, 0.35)',
            color: '#ddd6fe', fontSize: 11, fontWeight: 700, padding: '5px 13px', borderRadius: 999,
            marginBottom: 14, letterSpacing: '0.05em',
          }}>
            <Sparkles size={13} />
            <span>WELCOME, {displayName.toUpperCase()}!</span>
          </div>

          <h1 style={{
            fontSize: 'clamp(28px, 6vw, 44px)',
            fontWeight: 900,
            lineHeight: 1.15,
            margin: '0 0 12px',
            background: 'linear-gradient(135deg, #ffffff 30%, #a5b4fc 75%, #c084fc 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            Discover Exceptional Products
          </h1>

          <p style={{
            fontSize: 14,
            color: '#cbd5e1',
            maxWidth: 520,
            margin: '0 auto',
            lineHeight: 1.55,
          }}>
            Shop premium electronics, farm-fresh daily groceries, and hot evening food cravings — all in one unified super app.
          </p>
        </div>

        {/* 3 Store Floating Showcase Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 14,
          marginBottom: 26,
        }}>
          {SHOWCASE_STORES.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.id}
                onClick={() => history.push(`/home?business=${item.id}`)}
                style={{
                  background: 'rgba(30, 41, 59, 0.58)',
                  backdropFilter: 'blur(14px)',
                  borderRadius: 18,
                  padding: 12,
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  boxShadow: '0 14px 32px rgba(0, 0, 0, 0.45)',
                  cursor: 'pointer',
                  transition: 'transform 0.25s ease, border-color 0.25s ease',
                }}
              >
                <div style={{ position: 'relative', height: 132, borderRadius: 12, overflow: 'hidden', marginBottom: 12, background: '#1e293b' }}>
                  <img
                    src={item.photo}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  <div style={{
                    position: 'absolute', inset: 0,
                    background: 'linear-gradient(to top, rgba(9,13,22,0.8) 0%, transparent 60%)',
                  }} />
                  <span style={{
                    position: 'absolute', top: 8, left: 8,
                    background: 'rgba(15,23,42,0.8)', backdropFilter: 'blur(6px)',
                    color: '#fff', fontSize: 10, fontWeight: 800,
                    padding: '3px 9px', borderRadius: 999,
                    border: '1px solid rgba(255,255,255,0.18)',
                  }}>
                    {item.badge}
                  </span>
                  <div style={{
                    position: 'absolute', bottom: 8, right: 8,
                    width: 30, height: 30, borderRadius: 9,
                    background: item.accent,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
                  }}>
                    <Icon size={15} color="#fff" />
                  </div>
                </div>

                <div style={{ fontWeight: 800, fontSize: 15, color: '#f8fafc', marginBottom: 3 }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  {item.subtitle}
                </div>
              </div>
            )
          })}
        </div>

        {/* Trust Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginBottom: 26 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#cbd5e1', background: 'rgba(255,255,255,0.05)', padding: '6px 12px', borderRadius: 999 }}>
            <Zap size={13} color="#fbbf24" /> 1-Hour Express Delivery
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#cbd5e1', background: 'rgba(255,255,255,0.05)', padding: '6px 12px', borderRadius: 999 }}>
            <ShieldCheck size={13} color="#34d399" /> 100% Secure Checkout
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#cbd5e1', background: 'rgba(255,255,255,0.05)', padding: '6px 12px', borderRadius: 999 }}>
            <Clock size={13} color="#818cf8" /> 3 Stores · 1 Account
          </span>
        </div>

        {/* Primary Shop Now CTA Button */}
        <div style={{ textAlign: 'center' }}>
          <button
            type="button"
            onClick={() => history.push('/stores/')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: '15px 38px',
              fontSize: 16,
              fontWeight: 800,
              color: '#ffffff',
              background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #ec4899 100%)',
              border: 'none',
              borderRadius: 999,
              cursor: 'pointer',
              boxShadow: '0 12px 30px rgba(99, 102, 241, 0.5)',
              letterSpacing: '0.02em',
            }}
          >
            <span>Shop Now</span>
            <ArrowRight size={20} />
          </button>
        </div>
      </main>

      <footer style={{ textAlign: 'center', fontSize: 11, color: '#64748b', zIndex: 2 }}>
        SingaiExpress · ShopVerse Marketplace · NightBite Cravings
      </footer>
    </div>
  )
}

export default WelcomePage
