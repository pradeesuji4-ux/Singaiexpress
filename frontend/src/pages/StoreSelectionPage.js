import React, { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { ShoppingBag, ShoppingBasket, Utensils, ArrowUpRight, Clock, MapPin, Sparkles } from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'
import './StoreSelectionPage.css'

const buildPhoto = (id) => ['https:/', ['images', 'pexels', 'com'].join('.'), 'photos', id, `pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=900`].join('/')

const STORES = [
  {
    id: 'standard',
    name: 'ShopVerse Marketplace',
    badge: '24/7 OPEN · 2 DAYS DELIVERY',
    tags: ['Fashion', 'Electronics', 'Home', 'Rentals'],
    description: 'Latest electronics, trendy fashion, home appliances & rentals delivered across Singampunari in 2 days.',
    photos: [
      { url: buildPhoto('5632402'), label: 'Trendy Fashion' },
      { url: buildPhoto('788946'), label: 'Smartphones & Tech' },
      { url: buildPhoto('3394650'), label: 'Wireless Audio' },
      { url: buildPhoto('2529148'), label: 'Stylish Sneakers' },
      { url: buildPhoto('437037'), label: 'Smart Watches' },
      { url: buildPhoto('18105'), label: 'Laptops & Gadgets' },
      { url: buildPhoto('4112236'), label: 'Home Appliances' },
    ],
    btnBg: 'linear-gradient(135deg, #4f46e5, #6366f1)',
    icon: ShoppingBag,
    cta: 'Open ShopVerse Marketplace',
  },
  {
    id: 'daily_needs',
    name: 'SingaiExpress Daily Needs',
    badge: '8 AM – 8 PM · 1 HR DELIVERY',
    tags: ['Fresh Milk', 'Farm Eggs', 'Bread', 'Groceries'],
    description: 'Morning-to-evening farm fresh milk, eggs, bakery & daily essentials delivered to your home in 1 hour.',
    photos: [
      { url: buildPhoto('264636'), label: 'Daily Groceries' },
      { url: buildPhoto('1435904'), label: 'Fresh Vegetables' },
      { url: buildPhoto('1132047'), label: 'Organic Fruits' },
      { url: buildPhoto('248412'), label: 'Farm Fresh Milk' },
      { url: buildPhoto('1775043'), label: 'Fresh Bakery Bread' },
      { url: buildPhoto('162712'), label: 'Farm Fresh Eggs' },
      { url: buildPhoto('2802527'), label: 'Spices & Pulses' },
    ],
    btnBg: 'linear-gradient(135deg, #059669, #10b981)',
    icon: ShoppingBasket,
    cta: 'Shop Daily Needs Now',
  },
  {
    id: 'nightbite',
    name: 'NightBite Cravings',
    badge: '4 PM – 10 PM · 1 HR DELIVERY',
    tags: ['Burgers', 'Mojitos', 'Sandwiches', 'Pizza'],
    description: 'Hot grilled burgers, refreshing mojitos, loaded sandwiches & crispy snacks delivered fresh in 1 hour.',
    photos: [
      { url: buildPhoto('1639557'), label: 'Grilled Burger' },
      { url: buildPhoto('1187766'), label: 'Chilled Mint Mojito' },
      { url: buildPhoto('1600711'), label: 'Loaded Sandwich' },
      { url: buildPhoto('825661'), label: 'Cheesy Hot Pizza' },
      { url: buildPhoto('1583884'), label: 'Crispy French Fries' },
      { url: buildPhoto('3727250'), label: 'Thick Milkshake' },
      { url: buildPhoto('461198'), label: 'Spicy Wrap & Roll' },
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
          {store.photos.map((item, idx) => (
            <img
              key={item.url}
              src={item.url}
              alt={`${store.name} - ${item.label}`}
              loading={idx === 0 ? 'eager' : 'lazy'}
              onError={(e) => { e.currentTarget.style.display = 'none' }}
              style={{
                position: idx === 0 ? 'relative' : 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: idx === activeIdx ? 1 : 0,
                transform: idx === activeIdx ? 'scale(1.04)' : 'scale(1)',
                transition: 'opacity 0.75s ease-in-out, transform 2.6s ease-out',
                pointerEvents: 'none',
              }}
            />
          ))}

          <div className="sv-store-overlay">
            <div className="sv-store-top-row">
              <span className="sv-store-pill">{store.badge}</span>
              <div className="sv-store-ico"><Icon size={18} /></div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{
                  background: 'rgba(15, 23, 42, 0.78)',
                  backdropFilter: 'blur(6px)',
                  color: '#f8fafc',
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 999,
                  border: '1px solid rgba(255,255,255,0.18)',
                }}>
                  {store.photos[activeIdx]?.label}
                </span>

                <div style={{ display: 'flex', gap: 4 }}>
                  {store.photos.map((_, i) => (
                    <span
                      key={i}
                      style={{
                        width: i === activeIdx ? 14 : 5,
                        height: 5,
                        borderRadius: 999,
                        background: i === activeIdx ? '#fff' : 'rgba(255,255,255,0.45)',
                        transition: 'all 0.3s ease',
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="sv-store-tags">
                {store.tags.map(t => <span key={t}>{t}</span>)}
              </div>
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
