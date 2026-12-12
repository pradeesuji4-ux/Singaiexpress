import React from 'react'
import { useHistory } from 'react-router-dom'
import {
  ShoppingBag,
  ShoppingBasket,
  Utensils,
  ArrowRight,
  Clock,
  Sparkles
} from 'lucide-react'
import './StoreSelectionPage.css'

const stores = [
  {
    id: 'standard',
    name: 'Standard Store',
    label: 'EVERYTHING YOU LOVE',
    description: 'Discover electronics, fashion, accessories, home appliances and more.',
    hours: 'Open 24 Hours',
    icon: ShoppingBag,
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1000&q=85',
    className: 'store-standard',
    button: 'Explore Store'
  },
  {
    id: 'daily_needs',
    name: 'Daily Needs Express',
    label: 'YOUR DAILY ESSENTIALS',
    description: 'Groceries, milk, eggs, bread, snacks, drinks and everyday essentials.',
    hours: '10:00 AM – 8:00 PM',
    icon: ShoppingBasket,
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1000&q=85',
    className: 'store-daily',
    button: 'Shop Daily Needs'
  },
  {
    id: 'nightbite',
    name: 'NightBite',
    label: 'CRAVINGS START HERE',
    description: 'Burgers, sandwiches, fries, nuggets, omelettes, shakes and refreshing drinks.',
    hours: '5:00 PM – 10:00 PM',
    icon: Utensils,
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1000&q=85',
    className: 'store-nightbite',
    button: 'Order Food'
  }
]

function StoreSelectionPage() {
  const history = useHistory()

  const openStore = (business) => {
    history.push(`/home?business=${business}`)
  }

  return (
    <main className="store-selection-page">
      <header className="store-selection-header">
        <div className="store-selection-logo">
          <div className="store-logo-icon">
            <ShoppingBag size={22} />
          </div>
          <div>
            <h1>SHOPVERSE</h1>
            <span>ONE PLATFORM. THREE EXPERIENCES.</span>
          </div>
        </div>

        <div className="store-selection-welcome">
          <Sparkles size={16} />
          <span>WELCOME TO SHOPVERSE</span>
        </div>
      </header>

      <section className="store-selection-intro">
        <span className="store-selection-eyebrow">YOUR SHOPPING DESTINATION</span>
        <h2>What are you looking<br />for today?</h2>
        <p>Choose your store and discover something you love.</p>
      </section>

      <section className="store-selection-grid">
        {stores.map((store) => {
          const Icon = store.icon

          return (
            <article className={`store-selection-card ${store.className}`} key={store.id}>
              <div className="store-selection-image">
                <img src={store.image} alt={store.name} />
                <div className="store-selection-image-overlay" />
                <span className="store-selection-label">{store.label}</span>
                <div className="store-selection-icon">
                  <Icon size={24} />
                </div>
              </div>

              <div className="store-selection-card-body">
                <h3>{store.name}</h3>
                <p>{store.description}</p>

                <div className="store-selection-hours">
                  <Clock size={16} />
                  <span>{store.hours}</span>
                </div>

                <button
                  type="button"
                  className="store-selection-button"
                  onClick={() => openStore(store.id)}
                >
                  {store.button}
                  <ArrowRight size={18} />
                </button>
              </div>
            </article>
          )
        })}
      </section>

      <footer className="store-selection-footer">
        <span>SHOPVERSE</span>
        <p>Everything you need, all in one place.</p>
      </footer>
    </main>
  )
}

export default StoreSelectionPage
