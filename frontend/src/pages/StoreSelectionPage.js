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
    image: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//w3.org%22%20viewBox%3D%220%200%20800%20400%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g1%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%231e1b4b%22/%3E%3Cstop%20offset%3D%2255%25%22%20stop-color%3D%22%233730a3%22/%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%236366f1%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%22800%22%20height%3D%22400%22%20fill%3D%22url%28%23g1%29%22/%3E%3Ccircle%20cx%3D%22660%22%20cy%3D%2290%22%20r%3D%22140%22%20fill%3D%22rgba%28255%2C255%2C255%2C0.07%29%22/%3E%3Ccircle%20cx%3D%22720%22%20cy%3D%22310%22%20r%3D%22180%22%20fill%3D%22rgba%28129%2C140%2C248%2C0.14%29%22/%3E%3Cg%20transform%3D%22translate%28520%2C105%29%22%3E%3Crect%20x%3D%2220%22%20y%3D%2245%22%20width%3D%22130%22%20height%3D%22145%22%20rx%3D%2218%22%20fill%3D%22%23818cf8%22/%3E%3Cpath%20d%3D%22M55%2045%20C55%2015%2C%20115%2015%2C%20115%2045%22%20fill%3D%22none%22%20stroke%3D%22%23e0e7ff%22%20stroke-width%3D%2210%22%20stroke-linecap%3D%22round%22/%3E%3Crect%20x%3D%2295%22%20y%3D%2275%22%20width%3D%22115%22%20height%3D%22130%22%20rx%3D%2218%22%20fill%3D%22%23f472b6%22/%3E%3Cpath%20d%3D%22M125%2075%20C125%2048%2C%20180%2048%2C%20180%2075%22%20fill%3D%22none%22%20stroke%3D%22%23fce7f3%22%20stroke-width%3D%229%22%20stroke-linecap%3D%22round%22/%3E%3C/g%3E%3C/svg%3E',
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
    image: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//w3.org%22%20viewBox%3D%220%200%20800%20400%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g2%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23064e3b%22/%3E%3Cstop%20offset%3D%2255%25%22%20stop-color%3D%22%23047857%22/%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2310b981%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%22800%22%20height%3D%22400%22%20fill%3D%22url%28%23g2%29%22/%3E%3Ccircle%20cx%3D%22670%22%20cy%3D%22100%22%20r%3D%22150%22%20fill%3D%22rgba%28255%2C255%2C255%2C0.08%29%22/%3E%3Cg%20transform%3D%22translate%28530%2C95%29%22%3E%3Crect%20x%3D%2230%22%20y%3D%2235%22%20width%3D%2285%22%20height%3D%22155%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22/%3E%3Crect%20x%3D%2230%22%20y%3D%2275%22%20width%3D%2285%22%20height%3D%2248%22%20fill%3D%22%2334d399%22/%3E%3Crect%20x%3D%2246%22%20y%3D%2216%22%20width%3D%2253%22%20height%3D%2222%22%20rx%3D%226%22%20fill%3D%22%23a7f3d0%22/%3E%3Cellipse%20cx%3D%22165%22%20cy%3D%22155%22%20rx%3D%2246%22%20ry%3D%2236%22%20fill%3D%22%23fef3c7%22/%3E%3Ccircle%20cx%3D%22152%22%20cy%3D%22148%22%20r%3D%2214%22%20fill%3D%22%23fbbf24%22/%3E%3C/g%3E%3C/svg%3E',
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
    image: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//w3.org%22%20viewBox%3D%220%200%20800%20400%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g3%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23881337%22/%3E%3Cstop%20offset%3D%2255%25%22%20stop-color%3D%22%23be123c%22/%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23f97316%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%22800%22%20height%3D%22400%22%20fill%3D%22url%28%23g3%29%22/%3E%3Ccircle%20cx%3D%22670%22%20cy%3D%22100%22%20r%3D%22150%22%20fill%3D%22rgba%28255%2C255%2C255%2C0.08%29%22/%3E%3Cg%20transform%3D%22translate%28515%2C105%29%22%3E%3Cpath%20d%3D%22M25%2085%20C25%2025%2C%20205%2025%2C%20205%2085%20Z%22%20fill%3D%22%23fbbf24%22/%3E%3Crect%20x%3D%2218%22%20y%3D%2292%22%20width%3D%22194%22%20height%3D%2216%22%20rx%3D%228%22%20fill%3D%22%234ade80%22/%3E%3Crect%20x%3D%2215%22%20y%3D%22114%22%20width%3D%22200%22%20height%3D%2226%22%20rx%3D%2212%22%20fill%3D%22%2378350f%22/%3E%3Cpath%20d%3D%22M25%20146%20L205%20146%20C205%20172%2C%2025%20172%2C%2025%20146%20Z%22%20fill%3D%22%23f59e0b%22/%3E%3C/g%3E%3C/svg%3E',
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
                    <div style={{ width: "100%", height: "100%", background: store.overlay }} />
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