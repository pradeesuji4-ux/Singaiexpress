import React, { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { ShoppingBag, Sparkles, ArrowRight, ShoppingBasket, Utensils } from 'lucide-react'

const buildPhoto = (id) => ['https:/', ['images', 'pexels', 'com'].join('.'), 'photos', id, `pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=600`].join('/')

const FEATURED_CARDS = [
  {
    storeTag: 'ShopVerse Marketplace',
    bg: '#f8fafc',
    items: [
      { img: buildPhoto('437037'), title: 'Smart Watches', subtitle: '2-Day Delivery', price: '₹2,499' },
      { img: buildPhoto('788946'), title: 'Smartphones', subtitle: 'Top Brands', price: '₹14,999' },
      { img: buildPhoto('7974'), title: 'Laptops & Tech', subtitle: 'Verified Warranty', price: '₹38,999' },
      { img: buildPhoto('2529148'), title: 'Stylish Sneakers', subtitle: 'Trendy Footwear', price: '₹1,299' },
      { img: buildPhoto('5632402'), title: 'Trendy Fashion', subtitle: 'Men & Women', price: '₹799' },
      { img: buildPhoto('298863'), title: 'Casual Wear', subtitle: 'Singampunari Delivery', price: '₹649' },
      { img: buildPhoto('3394650'), title: 'Wireless Audio', subtitle: 'Pro Sound', price: '₹1,899' },
    ],
  },
  {
    storeTag: 'SingaiExpress Daily Needs',
    bg: '#ecfdf5',
    items: [
      { img: buildPhoto('248412'), title: 'Fresh Farm Milk', subtitle: '1-Hr Delivery', price: '₹65' },
      { img: buildPhoto('1435904'), title: 'Fresh Vegetables', subtitle: 'Morning Harvest', price: '₹45' },
      { img: buildPhoto('1132047'), title: 'Organic Fruits', subtitle: 'Farm Fresh', price: '₹120' },
      { img: buildPhoto('1775043'), title: 'Bakery & Bread', subtitle: 'Baked Daily', price: '₹50' },
      { img: buildPhoto('824635'), title: 'Farm Fresh Eggs', subtitle: 'Pack of 6 / 12', price: '₹72' },
      { img: buildPhoto('264636'), title: 'Daily Groceries', subtitle: '60-Min Doorstep', price: '₹199' },
      { img: buildPhoto('1656663'), title: 'Fresh Greens', subtitle: 'Clean & Hygienic', price: '₹30' },
    ],
  },
  {
    storeTag: 'NightBite Cravings',
    bg: '#fff7ed',
    items: [
      { img: buildPhoto('1639557'), title: 'Grilled Burger', subtitle: 'Hot & Loaded', price: '₹149' },
      { img: buildPhoto('1187766'), title: 'Chilled Mint Mojito', subtitle: 'Refreshing Cooler', price: '₹89' },
      { img: buildPhoto('1600711'), title: 'Club Sandwich', subtitle: 'Crispy & Cheesy', price: '₹119' },
      { img: buildPhoto('825661'), title: 'Hot Cheese Pizza', subtitle: 'Freshly Baked', price: '₹249' },
      { img: buildPhoto('1583884'), title: 'Crispy French Fries', subtitle: 'Peri-Peri Masala', price: '₹99' },
      { img: buildPhoto('3727250'), title: 'Thick Milkshake', subtitle: 'Rich Chocolate', price: '₹129' },
      { img: buildPhoto('461198'), title: 'Spicy Shawarma', subtitle: 'Evening Special', price: '₹139' },
    ],
  },
  {
    storeTag: 'All-in-One Essentials',
    bg: '#fefce8',
    items: [
      { img: buildPhoto('3394650'), title: 'Wireless Headphones', subtitle: 'Noise Cancelling', price: '₹1,899' },
      { img: buildPhoto('264636'), title: 'Home Essentials', subtitle: 'Fast Local Delivery', price: '₹299' },
      { img: buildPhoto('825661'), title: 'Evening Combos', subtitle: 'NightBite Special', price: '₹299' },
      { img: buildPhoto('5632402'), title: 'Festival Offers', subtitle: 'Singampunari Deals', price: '₹499' },
      { img: buildPhoto('1132047'), title: 'Healthy Basket', subtitle: 'Daily Fresh', price: '₹180' },
      { img: buildPhoto('1600711'), title: 'Quick Snacks', subtitle: 'Hot in 45 Mins', price: '₹110' },
      { img: buildPhoto('437037'), title: 'Smart Gadgets', subtitle: '2-Day Delivery', price: '₹1,499' },
    ],
  },
]

function WelcomePage() {
  const history = useHistory()
  const { userInfo } = useSelector((state) => state.userLoginReducer || {})
  const rawName = userInfo?.name || userInfo?.username || userInfo?.email?.split('@')[0] || 'User'
  const displayName = rawName.charAt(0).toUpperCase() + rawName.slice(1)

  const [slideIdx, setSlideIdx] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % 7)
    }, 2400)
    return () => clearInterval(timer)
  }, [])

  const desktopPhotos = [
    buildPhoto('788946'),
    buildPhoto('1435904'),
    buildPhoto('1639557'),
    buildPhoto('2529148'),
    buildPhoto('248412'),
    buildPhoto('1187766'),
    buildPhoto('437037'),
  ]

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at 20% 20%, #311068 0%, #150c38 45%, #09071a 100%)',
      color: '#ffffff',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      padding: '18px 14px 28px',
      position: 'relative',
      overflow: 'hidden',
      fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      {/* Glowing Nebula Effects */}
      <div style={{ position: 'absolute', top: '8%', left: '35%', width: 320, height: 320, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.35), transparent 70%)', filter: 'blur(30px)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '5%', right: '10%', width: 280, height: 280, borderRadius: '50%', background: 'radial-gradient(circle, rgba(59,130,246,0.3), transparent 70%)', filter: 'blur(30px)', pointerEvents: 'none' }} />

      <div style={{ maxWidth: 1060, width: '100%', margin: '0 auto', position: 'relative', zIndex: 2 }}>
        {/* TOP SPLIT SECTION: Left Welcome Hero + Right Desktop & Mobile Mockup */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 20,
          alignItems: 'center',
          marginBottom: 20,
        }}>
          {/* LEFT HERO TEXT */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12 }}>
              <div style={{
                width: 32, height: 32, borderRadius: 9,
                background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 6px 16px rgba(124,58,237,0.5)',
              }}>
                <ShoppingBag size={16} color="#fff" />
              </div>
              <span style={{ fontWeight: 800, fontSize: 16, letterSpacing: '0.02em' }}>SingaiExpress MarketPlace</span>
            </div>

            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.22)',
              padding: '4px 11px', borderRadius: 999, fontSize: 11.5, fontWeight: 700,
              color: '#e9d5ff', marginBottom: 10,
            }}>
              <Sparkles size={12} color="#facc15" />
              <span>Welcome, {displayName}!</span>
            </div>

            <h1 style={{
              fontSize: 'clamp(26px, 5vw, 42px)',
              fontWeight: 900,
              lineHeight: 1.12,
              margin: '0 0 10px',
              letterSpacing: '-0.02em',
            }}>
              Discover Exceptional Products
            </h1>

            <p style={{
              fontSize: 13,
              color: '#cbd5e1',
              lineHeight: 1.5,
              maxWidth: 420,
              margin: 0,
            }}>
              Welcome to Singampunari's 3-in-1 Super App — ShopVerse Marketplace, SingaiExpress Daily Needs & NightBite Cravings.
            </p>
          </div>

          {/* RIGHT DESKTOP MONITOR + PHONE MOCKUP */}
          <div style={{ position: 'relative', padding: '6px 12px 16px 0' }}>
            <div style={{
              background: 'linear-gradient(160deg, #1e1b4b 0%, #0f172a 100%)',
              borderRadius: 16,
              border: '2.5px solid rgba(148, 163, 184, 0.35)',
              padding: 12,
              boxShadow: '0 20px 44px rgba(0, 0, 0, 0.65)',
              width: '88%',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 10, fontWeight: 800, color: '#a5b4fc', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <ShoppingBag size={11} /> MarketPlace
                </span>
                <div style={{ display: 'flex', gap: 4 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444' }} />
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f59e0b' }} />
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 10, alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 800, lineHeight: 1.2, marginBottom: 5 }}>
                    3 Stores.<br />One Super App.
                  </div>
                  <div style={{ fontSize: 9, color: '#94a3b8', lineHeight: 1.35, marginBottom: 7 }}>
                    Marketplace · Daily Needs · NightBite
                  </div>
                  <span style={{
                    display: 'inline-block', fontSize: 9, fontWeight: 700,
                    background: 'linear-gradient(90deg, #6366f1, #8b5cf6)',
                    padding: '3px 9px', borderRadius: 999,
                  }}>
                    Live Preview
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                  <img src={desktopPhotos[slideIdx % 7]} alt="Store 1" style={{ width: '100%', height: 42, objectFit: 'cover', borderRadius: 7 }} />
                  <img src={desktopPhotos[(slideIdx + 1) % 7]} alt="Store 2" style={{ width: '100%', height: 42, objectFit: 'cover', borderRadius: 7 }} />
                  <img src={desktopPhotos[(slideIdx + 2) % 7]} alt="Store 3" style={{ width: '100%', height: 42, objectFit: 'cover', borderRadius: 7, gridColumn: 'span 2' }} />
                </div>
              </div>
            </div>

            {/* Monitor Stand */}
            <div style={{ width: '24%', height: 11, background: 'linear-gradient(180deg, #64748b, #334155)', margin: '0 auto 0 32%', borderBottomLeftRadius: 5, borderBottomRightRadius: 5 }} />
            <div style={{ width: '40%', height: 4, background: '#475569', margin: '0 auto 0 24%', borderRadius: 999 }} />

            {/* Overlapping Mobile Phone Mockup */}
            <div style={{
              position: 'absolute',
              right: 0,
              bottom: 4,
              width: 126,
              background: 'linear-gradient(180deg, #2e1065 0%, #0f172a 100%)',
              borderRadius: 18,
              border: '2.5px solid rgba(196, 181, 253, 0.45)',
              padding: 9,
              boxShadow: '0 18px 36px rgba(0, 0, 0, 0.75)',
            }}>
              <div style={{ width: 26, height: 3, background: 'rgba(255,255,255,0.25)', borderRadius: 999, margin: '0 auto 6px' }} />
              <div style={{ fontSize: 9.5, fontWeight: 800, lineHeight: 1.2, marginBottom: 6 }}>
                Discover<br />Exceptional<br />Products
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(255,255,255,0.08)', padding: '3.5px 6px', borderRadius: 6 }}>
                  <ShoppingBag size={10} color="#818cf8" />
                  <span style={{ fontSize: 8, fontWeight: 700 }}>ShopVerse</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(255,255,255,0.08)', padding: '3.5px 6px', borderRadius: 6 }}>
                  <ShoppingBasket size={10} color="#34d399" />
                  <span style={{ fontSize: 8, fontWeight: 700 }}>Daily Needs</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(255,255,255,0.08)', padding: '3.5px 6px', borderRadius: 6 }}>
                  <Utensils size={10} color="#fb923c" />
                  <span style={{ fontSize: 8, fontWeight: 700 }}>NightBite</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM ROW: 4 AUTO-ROTATING 7-ITEM SHOWCASE CARDS + SHOP NOW BUTTON */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: 10,
          alignItems: 'stretch',
        }}>
          {FEATURED_CARDS.map((card) => {
            const current = card.items[slideIdx % card.items.length]
            return (
              <div
                key={card.storeTag}
                style={{
                  background: 'rgba(15, 23, 42, 0.85)',
                  borderRadius: 14,
                  overflow: 'hidden',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.45)',
                  cursor: 'default',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <div style={{ height: 84, background: card.bg, overflow: 'hidden', position: 'relative' }}>
                  <img
                    src={current.img}
                    alt={current.title}
                    onError={(e) => { e.currentTarget.src = card.items[0].img }}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'opacity 0.4s ease' }}
                  />
                </div>
                <div style={{ padding: '8px 10px 9px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: '#f8fafc', marginBottom: 1 }}>{current.title}</div>
                    <div style={{ fontSize: 9.5, color: '#94a3b8', marginBottom: 6 }}>{current.subtitle}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 12.5, fontWeight: 800, color: '#ffffff' }}>{current.price}</span>
                    <span style={{
                      fontSize: 8.5, fontWeight: 700, color: '#e0e7ff',
                      background: 'rgba(99, 102, 241, 0.35)',
                      padding: '2.5px 7px', borderRadius: 6,
                    }}>
                      3-in-1
                    </span>
                  </div>
                </div>
              </div>
            )
          })}

          {/* ONLY CLICKABLE ACTION: SHOP NOW BUTTON */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '6px 0',
          }}>
            <button
              type="button"
              onClick={() => history.push('/home?business=standard')}
              style={{
                width: '100%',
                padding: '15px 22px',
                borderRadius: 14,
                border: '1px solid rgba(165, 180, 252, 0.5)',
                background: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)',
                color: '#ffffff',
                fontSize: 16,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: '0 12px 28px rgba(59, 130, 246, 0.5)',
              }}
            >
              <span>Shop Now</span>
              <ArrowRight size={19} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default WelcomePage
