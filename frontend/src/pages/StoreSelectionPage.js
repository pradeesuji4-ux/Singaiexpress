import React from 'react'
import { useSelector } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { ShoppingBag, ShoppingBasket, Utensils, ArrowUpRight, Clock, MapPin, ShieldCheck } from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'

const stores = [
  {
    id: 'standard',
    name: 'ShopVerse Marketplace',
    tag: '24/7 · 2 DAYS DELIVERY',
    subtitle: 'Fashion · Electronics · Home · Rentals',
    description: 'Curated gadgets, apparel, home essentials and flexible rentals delivered in 2 days.',
    icon: ShoppingBag,
    surface: 'linear-gradient(135deg, #0f172a 0%, #1e293b 65%, #334155 100%)',
    accent: '#0f172a',
    cta: 'Enter Marketplace',
  },
  {
    id: 'daily_needs',
    name: 'SingaiExpress Daily Needs',
    tag: '8 AM – 8 PM · 1 HR DELIVERY',
    subtitle: 'Milk · Eggs · Bread · Fresh Groceries',
    description: 'Morning-to-evening farm fresh dairy, eggs, bakery & daily staples in 1 hour.',
    icon: ShoppingBasket,
    surface: 'linear-gradient(135deg, #064e3b 0%, #047857 65%, #0d9488 100%)',
    accent: '#047857',
    cta: 'Shop Essentials',
  },
  {
    id: 'nightbite',
    name: 'NightBite Cravings',
    tag: '4 PM – 10 PM · 1 HR DELIVERY',
    subtitle: 'Burgers · Sandwiches · Shakes · Desserts',
    description: 'Freshly grilled burgers, loaded sandwiches, fries & thick shakes in 1 hour.',
    icon: Utensils,
    surface: 'linear-gradient(135deg, #7c2d12 0%, #9a3412 60%, #c2410c 100%)',
    accent: '#9a3412',
    cta: 'Explore Menu',
  },
]

function StoreSelectionPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})

  return (
    <div className="container pb-5" style={{ maxWidth: 1120 }}>
      {/* CLEAN AUTO-ALIGNED HEADER (SAFE FROM TOP-RIGHT MENU BUTTON) */}
      <header className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 pb-4" style={{ paddingRight: 58 }}>
        <div className="d-flex align-items-center gap-2">
          <div style={{ width: 42, height: 42, borderRadius: 13, background: '#0f172a', color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
            <ShoppingBag size={20} />
          </div>
          <div>
            <strong className="d-block text-dark" style={{ fontSize: 17, letterSpacing: '0.03em', lineHeight: 1.1 }}>SINGAIEXPRESS</strong>
            <small className="text-muted fw-semibold" style={{ fontSize: 11 }}>SINGAMPUNARI · 3-IN-1 PLATFORM</small>
          </div>
        </div>

        <span className="badge rounded-pill bg-white text-dark border px-3 py-2 fw-bold shadow-sm" style={{ fontSize: 11 }}>
          <MapPin size={13} className="text-primary me-1" />
          Singampunari Delivery
        </span>
      </header>

      {/* EDITORIAL INTRO */}
      <section className="mb-4 pb-1">
        <div className="d-inline-flex align-items-center gap-1 px-3 py-1 rounded-pill bg-white border mb-2 shadow-sm" style={{ fontSize: 11.5, fontWeight: 700, color: '#334155' }}>
          <ShieldCheck size={14} className="text-success" />
          <span>VERIFIED LOCAL STORES</span>
        </div>
        <h1 className="fw-bold text-dark mb-2" style={{ fontSize: 'clamp(1.75rem, 4.5vw, 2.65rem)', lineHeight: 1.15, letterSpacing: '-0.025em' }}>
          Choose your store experience
        </h1>
        <p className="text-muted mb-0" style={{ fontSize: 'clamp(0.92rem, 2vw, 1.05rem)', maxWidth: 560 }}>
          Three specialized stores tailored for your day — from 24/7 shopping to 1-hour fresh groceries and evening cravings.
        </p>
      </section>

      {/* RESPONSIVE 3-STORE GRID (1 COL MOBILE, 3 COL DESKTOP) */}
      <section className="row g-3 g-md-4">
        {stores.map((store, idx) => {
          const Icon = store.icon
          const st = getStoreStatus(store.id, userInfo)
          return (
            <div className="col-12 col-md-4" key={store.id} style={{ animationDelay: `${idx * 0.08}s` }}>
              <article className="sv-lux-card rounded-4 overflow-hidden h-100 d-flex flex-column justify-content-between">
                <div>
                  {/* ARCHITECTURAL GEOMETRIC HEADER (NO OLD EMOJIS OR BROKEN IMAGES) */}
                  <div style={{ background: store.surface, padding: '22px 20px', position: 'relative', overflow: 'hidden', color: '#fff' }}>
                    <div style={{ position: 'absolute', right: -28, top: -28, width: 130, height: 130, borderRadius: '50%', border: '18px solid rgba(255,255,255,0.08)' }} />
                    <div style={{ position: 'absolute', right: 24, bottom: -40, width: 100, height: 100, borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />

                    <div className="d-flex justify-content-between align-items-center mb-4 position-relative">
                      <span style={{ background: 'rgba(255,255,255,0.16)', backdropFilter: 'blur(8px)', fontSize: 10.5, fontWeight: 800, padding: '5px 11px', borderRadius: 999, letterSpacing: '0.05em' }}>
                        {store.tag}
                      </span>
                      <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(255,255,255,0.16)', display: 'grid', placeItems: 'center' }}>
                        <Icon size={20} />
                      </div>
                    </div>

                    <div className="position-relative">
                      <div style={{ fontSize: 12.5, fontWeight: 600, opacity: 0.88 }}>{store.subtitle}</div>
                    </div>
                  </div>

                  {/* CARD BODY */}
                  <div className="p-3 p-md-4 pb-2">
                    <h4 className="fw-bold text-dark mb-2" style={{ fontSize: 20, letterSpacing: '-0.01em' }}>{store.name}</h4>
                    <p className="text-muted small mb-3" style={{ lineHeight: 1.55 }}>{store.description}</p>
                  </div>
                </div>

                {/* CARD FOOTER */}
                <div className="px-3 px-md-4 pb-3 pb-md-4 pt-2">
                  <div className="d-flex align-items-center gap-2 mb-3 small fw-bold" style={{ color: st.isOpen ? '#059669' : '#dc2626' }}>
                    <Clock size={15} />
                    <span>{st.statusLabel}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => history.push(`/home?business=${store.id}`)}
                    className="btn w-100 text-white fw-bold py-2 px-3 rounded-3 d-flex align-items-center justify-content-between"
                    style={{ background: store.accent }}
                  >
                    <span>{st.isOpen ? store.cta : `Preview (${st.statusLabel.split('·')[0].trim()})`}</span>
                    <ArrowUpRight size={18} />
                  </button>
                </div>
              </article>
            </div>
          )
        })}
      </section>
    </div>
  )
}

export default StoreSelectionPage
