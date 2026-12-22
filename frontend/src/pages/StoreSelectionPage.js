import React, { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { ShoppingBag, ShoppingBasket, Utensils, ArrowUpRight, Clock, MapPin, Sparkles } from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import './StoreSelectionPage.css'

const buildPhoto = (id) => `https://pexels.com{id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=800`

const STORES = [
  {
    id: 'standard',
    name: 'ShopVerse Marketplace',
    badge: '24/7 OPEN · 2 DAYS DELIVERY',
    description: 'Latest electronics, trendy fashion, home appliances & rentals delivered across Singampunari in 2 days.',
    photos: [
      buildPhoto('5632402'),
      buildPhoto('788946'),
      buildPhoto('3394650'),
      buildPhoto('2529148'),
      buildPhoto('437037'),
      buildPhoto('18105'),
      buildPhoto('298863'),
    ],
    btnBg: 'linear-gradient(135deg, #4f46e5, #6366f1)',
    icon: ShoppingBag,
    cta: 'Open ShopVerse Marketplace',
  },
  {
    id: 'daily_needs',
    name: 'SingaiExpress Daily Needs',
    badge: '8 AM – 8 PM · 1 HR DELIVERY',
    description: 'Morning-to-evening farm fresh milk, eggs, bakery & daily essentials delivered to your home in 1 hour.',
    photos: [
      buildPhoto('264636'),
      buildPhoto('1435904'),
      buildPhoto('1132047'),
      buildPhoto('248412'),
      buildPhoto('1775043'),
      buildPhoto('162712'),
      buildPhoto('1656663'),
    ],
    btnBg: 'linear-gradient(135deg, #059669, #10b981)',
    icon: ShoppingBasket,
    cta: 'Shop Daily Needs Now',
  },
  {
    id: 'nightbite',
    name: 'NightBite Cravings',
    badge: '4 PM – 10 PM · 1 HR DELIVERY',
    description: 'Hot grilled burgers, refreshing mojitos, loaded sandwiches & crispy snacks delivered fresh in 1 hour.',
    photos: [
      buildPhoto('1639557'),
      buildPhoto('1187766'),
      buildPhoto('1600711'),
      buildPhoto('825661'),
      buildPhoto('1583884'),
      buildPhoto('3727250'),
      buildPhoto('461198'),
    ],
    btnBg: 'linear-gradient(135deg, #e11d48, #f97316)',
    icon: Utensils,
    cta: 'Order NightBite Food',
  },
]

function StoreCard({ store, userInfo, onOpen }) {
  const [activeIdx, setActiveIdx] = useState(0)
  const Icon = store.icon
  const st = getStoreStatus(store.id, userInfo)

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % store.photos.length)
    }, 2600)
    return () => clearInterval(timer)
  }, [store.photos.length])

  return (
    <article className="sv-store-box" onClick={onOpen}>
      <div>
        <div className="sv-store-media" style={{ background: store.btnBg, position: 'relative', overflow: 'hidden' }}>
          <img
            src={store.photos[activeIdx]}
            alt={store.name}
            loading="eager"
            onError={(e) => {
              e.currentTarget.onerror = null
              e.currentTarget.src = store.photos[0]
            }}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
              transition: 'opacity 0.5s ease-in-out',
            }}
          />

          <div className="sv-store-overlay">
            <div className="sv-store-top-row">
              <span className="sv-store-pill">{store.badge}</span>
              <div className="sv-store-ico"><Icon size={18} /></div>
            </div>
          </div>
        </div>

        <div className="sv-store-body">
          <h3>{store.name}</h3>
          <p>{store.description}</p>
        </div>
      </div>

      <div className="sv-store-foot">
        <div className="sv-store-status" style={{ color: st.isOpen ? '#34d399' : '#fb7185' }}>
          <Clock size={14} />
          <span>{st.statusLabel}</span>
        </div>

        <button type="button" className="sv-store-cta" style={{ background: store.btnBg }}>
          <span>{st.isOpen ? store.cta : `Browse (${st.statusLabel.split('·')[0].trim()})`}</span>
          <ArrowUpRight size={18} />
        </button>
      </div>
    </article>
  )
}

function StoreSelectionPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})

  return (
    <div className="sv-stores-shell">
      <header className="sv-topbar">
        <div className="sv-topbar-inner">
          <div className="sv-brand">
            <div className="sv-brand-box"><ShoppingBag size={19} /></div>
            <div>
              <div className="sv-brand-title">SINGAIEXPRESS</div>
              <div className="sv-brand-sub">3-IN-1 LOCAL SUPER APP</div>
            </div>
          </div>

          <div className="sv-loc-pill">
            <MapPin size={12} color="#818cf8" />
            <span>Singampunari Delivery</span>
          </div>
        </div>
      </header>

      <main className="sv-stores-main">
        <section className="sv-hero-intro">
          <div className="sv-hero-eyebrow">
            <Sparkles size={12} />
            <span>OFFICIAL STOREFRONT</span>
          </div>
          <h2>Everything you need, delivered fast.</h2>
          <p>Choose your store below — 24/7 mega marketplace, 1-hour fresh daily essentials, or evening hot food cravings.</p>
        </section>

        <section className="sv-bento-grid">
          {STORES.map(store => (
            <StoreCard
              key={store.id}
              store={store}
              userInfo={userInfo}
              onOpen={() => history.push(`/home?business=${store.id}`)}
            />
          ))}
        </section>
      </main>
    </div>
  )
}

export default StoreSelectionPage
