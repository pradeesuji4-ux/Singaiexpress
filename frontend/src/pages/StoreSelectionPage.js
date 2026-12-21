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
    description: 'Electronics, fashion, accessories, home appliances and rental items.',
    icon: ShoppingBag,
    image: 'https://unsplash.com',
    className: 'store-standard',
    button: 'Explore Marketplace'
  },
  {
    id: 'daily_needs',
    name: 'SingaiExpress Daily Needs',
    label: 'MORNING TO EVENING · 8 AM – 8 PM',
    description: 'Fresh milk, eggs, bread, groceries and everyday essentials.',
    icon: ShoppingBasket,
    image: 'https://unsplash.com',
    className: 'store-daily',
    button: 'Shop Daily Needs'
  },
  {
    id: 'nightbite',
    name: 'NightBite Cravings',
    label: 'EVENING TO NIGHT · 4 PM – 10 PM',
    description: 'Burgers, sandwiches, fries, egg specials, milkshakes and desserts.',
    icon: Utensils,
    image: 'https://unsplash.com',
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
            <article className={`store-selection-card ${store.className}`} key={store.id}>
              <div className="store-selection-image">
                <img src={store.image} alt={store.name} />
                <div className="store-selection-image-overlay" />
                <span className="store-selection-label">{store.label}</span>
                <div className="store-selection-icon"><Icon size={24} /></div>
              </div>
              <div className="store-selection-card-body">
                <h3>{store.name}</h3>
                <p>{store.description}</p>
                <div className="store-selection-hours" style={{ color: st.isOpen ? '#059669' : '#dc2626', fontWeight: 700 }}>
                  <Clock size={16} />
                  <span>{st.statusLabel}</span>
                </div>
                <button type="button" className="store-selection-button" onClick={() => history.push(`/home?business=${store.id}`)}>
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
