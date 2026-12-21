import React from 'react'
import { useSelector } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { ShoppingBag, ShoppingBasket, Utensils, ArrowRight, Clock, Sparkles } from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import './StoreSelectionPage.css'

const stores = [
  {
    id: 'standard',
    name: 'ShopVerse Marketplace',
    label: '24/7 MEGA STORE',
    tagline: 'Fashion · Electronics · Home · Rentals',
    description: 'Electronics, fashion, accessories, home appliances and rental items.',
    icon: ShoppingBag,
    gradient: 'linear-gradient(135deg, #1e1b4b 0%, #4338ca 55%, #0284c7 100%)',
    emoji: '🛍️',
    className: 'store-standard',
    button: 'Explore Marketplace'
  },
  {
    id: 'daily_needs',
    name: 'SingaiExpress Daily Needs',
    label: 'MORNING TO EVENING · 8 AM – 8 PM',
    tagline: 'Milk · Eggs · Groceries · Fresh Essentials',
    description: 'Fresh milk, eggs, bread, groceries and everyday essentials.',
    icon: ShoppingBasket,
    gradient: 'linear-gradient(135deg, #064e3b 0%, #059669 55%, #10b981 100%)',
    emoji: '🛒',
    className: 'store-daily',
    button: 'Shop Daily Needs'
  },
  {
    id: 'nightbite',
    name: 'NightBite Cravings',
    label: 'EVENING TO NIGHT · 4 PM – 10 PM',
    tagline: 'Burgers · Sandwiches · Shakes · Desserts',
    description: 'Burgers, sandwiches, fries, egg specials, milkshakes and desserts.',
    icon: Utensils,
    gradient: 'linear-gradient(135deg, #881337 0%, #e11d48 55%, #f97316 100%)',
    emoji: '🍔',
    className: 'store-nightbite',
    button: 'Order Food'
  }
]

function StoreSelectionPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})

  return (
    <main className="store-selection-page">
      <header className="store-selection-header">
        <div className="store-selection-logo">
          <div className="store-logo-icon"><ShoppingBag size={22} /></div>
          <div>
            <h1>SHOPVERSE</h1>
            <span>THREE STORES. ONE SUPER APP.</span>
          </div>
        </div>
        <div className="store-selection-welcome">
          <Sparkles size={16} />
          <span>{userInfo?.is_superuser ? 'SUPERADMIN MODE' : 'WELCOME TO SHOPVERSE'}</span>
        </div>
      </header>

      <section className="store-selection-intro">
        <span className="store-selection-eyebrow">CHOOSE YOUR EXPERIENCE</span>
        <h2>What are you looking<br />for today?</h2>
        <p>Select a store below. Live store timings apply automatically.</p>
      </section>

      <section className="store-selection-grid">
        {stores.map((store) => {
          const Icon = store.icon
          const st = getStoreStatus(store.id, userInfo)
          return (
            <article
              className={`store-selection-card ${store.className}`}
              key={store.id}
              style={{ transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease' }}
            >
              <div
                className="store-selection-image"
                style={{
                  background: store.gradient,
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  padding: '22px',
                  minHeight: '175px',
                  overflow: 'hidden'
                }}
              >
                <div style={{ position: 'absolute', right: 20, top: 44, fontSize: 68, opacity: 0.92, filter: 'drop-shadow(0 10px 18px rgba(0,0,0,0.25))' }}>
                  {store.emoji}
                </div>
                <span className="store-selection-label">{store.label}</span>
                <div className="store-selection-icon"><Icon size={22} /></div>
                <div style={{ position: 'relative', zIndex: 2, color: '#ffffff', textAlign: 'left', maxWidth: '72%' }}>
                  <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.9, letterSpacing: '0.02em' }}>{store.tagline}</div>
                </div>
              </div>

              <div className="store-selection-card-body">
                <h3>{store.name}</h3>
                <p>{store.description}</p>
                <div className="store-selection-hours" style={{ color: st.isOpen ? '#059669' : '#dc2626', fontWeight: 700 }}>
                  <Clock size={16} />
                  <span>{st.statusLabel}</span>
                </div>
                <button
                  type="button"
                  className="store-selection-button"
                  style={{ transition: 'transform 0.2s ease, background 0.2s ease' }}
                  onClick={() => history.push(`/home?business=${store.id}`)}
                >
                  {st.isOpen ? store.button : `Browse (${st.statusLabel})`}
                  <ArrowRight size={18} />
                </button>
              </div>
            </article>
          )
        })}
      </section>
    </main>
  )
}
export default StoreSelectionPage
