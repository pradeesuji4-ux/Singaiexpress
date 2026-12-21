import React from 'react'
import { useSelector } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { ShoppingBag, ShoppingBasket, Utensils, ArrowRight, Clock, Sparkles, MapPin } from 'lucide-react'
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
    label: '8:00 AM – 8:00 PM',
    tagline: 'Milk · Eggs · Groceries · Fresh Essentials',
    description: 'Fresh milk, eggs, bread, groceries and everyday essentials delivered fast.',
    icon: ShoppingBasket,
    gradient: 'linear-gradient(135deg, #064e3b 0%, #059669 55%, #10b981 100%)',
    emoji: '🛒',
    className: 'store-daily',
    button: 'Shop Daily Needs'
  },
  {
    id: 'nightbite',
    name: 'NightBite Cravings',
    label: '4:00 PM – 10:00 PM',
    tagline: 'Burgers · Sandwiches · Shakes · Desserts',
    description: 'Hot burgers, sandwiches, fries, egg specials, milkshakes and desserts.',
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
    <main className="store-selection-page" style={{ animation: 'svCardEntrance 0.5s ease both' }}>
      <header className="store-selection-header">
        <div className="store-selection-logo">
          <div className="store-logo-icon"><ShoppingBag size={22} /></div>
          <div>
            <h1>SINGAIEXPRESS</h1>
            <span>THREE STORES · SINGAMPUNARI</span>
          </div>
        </div>
        <div className="store-selection-welcome">
          <MapPin size={15} />
          <span>SINGAMPUNARI DELIVERY</span>
        </div>
      </header>

      <section className="store-selection-intro">
        <span className="store-selection-eyebrow">
          <Sparkles size={13} style={{ marginRight: 5 }} />
          OFFICIAL STOREFRONT
        </span>
        <h2>What are you looking<br />for today?</h2>
        <p>Fast local delivery across Singampunari. Choose your store below.</p>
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
                  justifyContent: 'space-between',
                  padding: '18px 20px',
                  minHeight: '165px',
                  overflow: 'hidden'
                }}
              >
                <div className="d-flex justify-content-between align-items-center" style={{ position: 'relative', zIndex: 2 }}>
                  <span style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', fontSize: 11, fontWeight: 800, padding: '4px 11px', borderRadius: 999, letterSpacing: '0.05em' }}>
                    {store.label}
                  </span>
                  <div style={{ width: 38, height: 38, borderRadius: 12, background: 'rgba(255,255,255,0.2)', color: '#fff', display: 'grid', placeItems: 'center' }}>
                    <Icon size={20} />
                  </div>
                </div>

                <div style={{ position: 'absolute', right: 16, bottom: 10, fontSize: 64, opacity: 0.9, filter: 'drop-shadow(0 10px 18px rgba(0,0,0,0.28))' }}>
                  {store.emoji}
                </div>

                <div style={{ position: 'relative', zIndex: 2, color: '#ffffff', textAlign: 'left', maxWidth: '72%', marginTop: 24 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.95, lineHeight: 1.35 }}>{store.tagline}</div>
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
