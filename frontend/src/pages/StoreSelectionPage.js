import React from 'react'
import { useSelector } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { ShoppingBag, ShoppingBasket, Utensils, ArrowUpRight, Clock, MapPin, Sparkles } from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import './StoreSelectionPage.css'

const STORES = [
  {
    id: 'standard',
    name: 'ShopVerse Marketplace',
    badge: '24/7 OPEN · 2 DAYS DELIVERY',
    tags: ['Fashion', 'Electronics', 'Home', 'Rentals'],
    description: 'Latest electronics, trendy fashion, home appliances & rentals delivered across Singampunari in 2 days.',
    image: 'https://unsplash.com',
    overlay: 'linear-gradient(180deg, rgba(15,23,42,0.35) 0%, rgba(49,46,129,0.88) 100%)',
    btnBg: 'linear-gradient(135deg, #312e81, #4f46e5)',
    icon: ShoppingBag,
    cta: 'Open ShopVerse Marketplace',
  },
  {
    id: 'daily_needs',
    name: 'SingaiExpress Daily Needs',
    badge: '8 AM – 8 PM · 1 HR DELIVERY',
    tags: ['Fresh Milk', 'Farm Eggs', 'Bread', 'Groceries'],
    description: 'Morning-to-evening farm fresh milk, eggs, bakery & daily essentials delivered to your home in 1 hour.',
    image: 'https://unsplash.com',
    overlay: 'linear-gradient(180deg, rgba(6,78,59,0.3) 0%, rgba(4,120,87,0.9) 100%)',
    btnBg: 'linear-gradient(135deg, #065f46, #059669)',
    icon: ShoppingBasket,
    cta: 'Shop Daily Needs Now',
  },
  {
    id: 'nightbite',
    name: 'NightBite Cravings',
    badge: '4 PM – 10 PM · 1 HR DELIVERY',
    tags: ['Burgers', 'Sandwiches', 'Shakes', 'Desserts'],
    description: 'Hot grilled burgers, loaded sandwiches, crispy snacks & thick milkshakes delivered fresh in 1 hour.',
    image: 'https://unsplash.com',
    overlay: 'linear-gradient(180deg, rgba(136,19,55,0.3) 0%, rgba(190,18,60,0.9) 100%)',
    btnBg: 'linear-gradient(135deg, #9f1239, #e11d48)',
    icon: Utensils,
    cta: 'Order NightBite Food',
  },
]

function StoreSelectionPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})

  return (
    <div className="sv-stores-shell">
      <header className="sv-topbar">
        <div className="sv-topbar-inner">
          <div className="sv-brand">
            <div className="sv-brand-box"><ShoppingBag size={20} /></div>
            <div>
              <div className="sv-brand-title">SINGAIEXPRESS</div>
              <div className="sv-brand-sub">3-IN-1 LOCAL SUPER APP</div>
            </div>
          </div>

          <div className="sv-loc-pill">
            <MapPin size={13} color="#4f46e5" />
            <span>Singampunari Delivery</span>
          </div>
        </div>
      </header>

      <main className="sv-stores-main">
        <section className="sv-hero-intro">
          <div className="sv-hero-eyebrow">
            <Sparkles size={13} />
            <span>OFFICIAL STOREFRONT</span>
          </div>
          <h2>Everything you need,<br />delivered fast.</h2>
          <p>Choose your store below — 24/7 mega marketplace, 1-hour fresh daily essentials, or evening hot food cravings.</p>
        </section>

        <section className="sv-bento-grid">
          {STORES.map(store => {
            const Icon = store.icon
            const st = getStoreStatus(store.id, userInfo)
            return (
              <article className="sv-store-box" key={store.id} onClick={() => history.push(`/home?business=${store.id}`)}>
                <div>
                  <div className="sv-store-media">
                    <img src={store.image} alt={store.name} />
                    <div className="sv-store-overlay" style={{ background: store.overlay }}>
                      <div className="sv-store-top-row">
                        <span className="sv-store-pill">{store.badge}</span>
                        <div className="sv-store-ico"><Icon size={19} /></div>
                      </div>
                      <div className="sv-store-tags">
                        {store.tags.map(t => <span key={t}>{t}</span>)}
                      </div>
                    </div>
                  </div>

                  <div className="sv-store-body">
                    <h3>{store.name}</h3>
                    <p>{store.description}</p>
                  </div>
                </div>

                <div className="sv-store-foot">
                  <div className="sv-store-status" style={{ color: st.isOpen ? '#059669' : '#dc2626' }}>
                    <Clock size={15} />
                    <span>{st.statusLabel}</span>
                  </div>

                  <button type="button" className="sv-store-cta" style={{ background: store.btnBg }}>
                    <span>{st.isOpen ? store.cta : `Browse (${st.statusLabel.split('·')[0].trim()})`}</span>
                    <ArrowUpRight size={18} />
                  </button>
                </div>
              </article>
            )
          })}
        </section>
      </main>
    </div>
  )
}

export default StoreSelectionPage
