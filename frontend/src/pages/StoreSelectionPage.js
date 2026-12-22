import React from 'react'
import { useSelector } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { ShoppingBag, ShoppingBasket, Utensils, ArrowUpRight, Clock, MapPin, Sparkles } from 'lucide-react'
import { getStoreStatus } from '../utils/storeTiming'

const STORES = [
  {
    id: 'standard',
    name: 'ShopVerse Marketplace',
    badge: '24/7 OPEN · 2 DAYS DELIVERY',
    highlights: ['Fashion', 'Electronics', 'Home', 'Rentals'],
    description: 'Curated electronics, trendy fashion, home essentials & rentals delivered across Singampunari in 2 days.',
    icon: ShoppingBag,
    cardGradient: 'from-slate-900 via-indigo-950 to-slate-900',
    accentBtn: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    pillBg: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30',
    cta: 'Open Marketplace',
  },
  {
    id: 'daily_needs',
    name: 'SingaiExpress Daily Needs',
    badge: '8 AM – 8 PM · 1 HOUR DELIVERY',
    highlights: ['Fresh Milk', 'Farm Eggs', 'Bread', 'Groceries'],
    description: 'Morning-to-evening farm fresh milk, eggs, bakery & daily essentials delivered to your doorstep in 1 hour.',
    icon: ShoppingBasket,
    cardGradient: 'from-emerald-950 via-teal-900 to-emerald-950',
    accentBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    pillBg: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
    cta: 'Shop Daily Needs',
  },
  {
    id: 'nightbite',
    name: 'NightBite Cravings',
    badge: '4 PM – 10 PM · 1 HOUR DELIVERY',
    highlights: ['Burgers', 'Sandwiches', 'Shakes', 'Desserts'],
    description: 'Freshly grilled burgers, loaded sandwiches, crispy snacks & thick milkshakes delivered hot in 1 hour.',
    icon: Utensils,
    cardGradient: 'from-rose-950 via-orange-950 to-stone-900',
    accentBtn: 'bg-rose-600 hover:bg-rose-700 text-white',
    pillBg: 'bg-rose-500/20 text-rose-200 border-rose-400/30',
    cta: 'Order Food Now',
  },
]

function StoreSelectionPage() {
  const history = useHistory()
  const { userInfo } = useSelector(state => state.userLoginReducer || {})

  return (
    <div className="w-full min-h-screen bg-[#f4f5f7] pb-12">
      {/* FULL-BLEED TOP HEADER */}
      <header className="w-full bg-white border-b border-slate-200/80 px-3 sm:px-6 py-3.5 pr-16 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white grid place-items-center shadow-sm">
              <ShoppingBag size={20} />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 leading-none mb-0.5">
                SINGAIEXPRESS
              </h1>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-0">
                3-in-1 Local Super App
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700">
            <MapPin size={13} className="text-indigo-600" />
            <span>Singampunari Delivery</span>
          </div>
        </div>
      </header>

      {/* MAIN BENTO CONTENT */}
      <main className="w-full max-w-7xl mx-auto px-3 sm:px-6 pt-5 sm:pt-8">
        {/* HERO BENTO BANNER */}
        <div className="w-full rounded-3xl bg-white border border-slate-200/90 p-5 sm:p-7 mb-5 shadow-sm">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold mb-2.5">
            <Sparkles size={13} />
            <span>CHOOSE YOUR STORE</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-1.5">
            Everything you need, delivered fast.
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mb-0">
            Select from our three dedicated local stores — 24/7 mega marketplace, 1-hour fresh daily groceries, or evening hot food cravings.
          </p>
        </div>

        {/* 3-STORE BENTO GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {STORES.map(store => {
            const Icon = store.icon
            const status = getStoreStatus(store.id, userInfo)
            return (
              <article
                key={store.id}
                onClick={() => history.push(`/home?business=${store.id}`)}
                className="group cursor-pointer rounded-3xl bg-white border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* DARK GRADIENT BENTO HEADER */}
                  <div className={`bg-gradient-to-br ${store.cardGradient} p-5 text-white relative overflow-hidden`}>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className={`px-3 py-1 rounded-full text-[10.5px] font-extrabold tracking-wider border ${store.pillBg}`}>
                        {store.badge}
                      </span>
                      <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md grid place-items-center text-white">
                        <Icon size={20} />
                      </div>
                    </div>

                    <h3 className="text-xl font-extrabold tracking-tight text-white mb-2">
                      {store.name}
                    </h3>

                    <div className="flex flex-wrap gap-1.5">
                      {store.highlights.map(tag => (
                        <span key={tag} className="px-2.5 py-0.5 rounded-lg bg-white/10 text-white/90 text-xs font-semibold">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* BODY */}
                  <div className="p-5 pb-3">
                    <p className="text-sm text-slate-600 leading-relaxed mb-0">
                      {store.description}
                    </p>
                  </div>
                </div>

                {/* FOOTER */}
                <div className="p-5 pt-2">
                  <div className={`flex items-center gap-1.5 text-xs font-bold mb-3.5 ${status.isOpen ? 'text-emerald-600' : 'text-rose-600'}`}>
                    <Clock size={14} />
                    <span>{status.statusLabel}</span>
                  </div>

                  <button
                    type="button"
                    className={`w-full py-3 px-4 rounded-2xl font-bold text-sm flex items-center justify-between shadow-sm transition-transform active:scale-98 ${store.accentBtn}`}
                  >
                    <span>{status.isOpen ? store.cta : `Browse (${status.statusLabel.split('·')[0].trim()})`}</span>
                    <ArrowUpRight size={18} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </main>
    </div>
  )
}

export default StoreSelectionPage
