import './LoginPage.css'
import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { login, googleLogin } from '../actions/userActions'
import { GoogleLogin } from '@react-oauth/google'
import { validateEmailDetailed, parseBackendAuthError, AuthAlertPopup } from '../utils/authAlert'
import {
  ShoppingBag,
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Heart,
  Truck,
  Star,
  Tag,
  ShoppingCart,
  Sparkles
} from 'lucide-react'

const slides = [
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=2000&q=85',
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=2000&q=85',
  'https://unsplash.com',
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=2000&q=85'
]

function LoginPage({ history }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [currentSlide, setCurrentSlide] = useState(0)
  const [popupAlert, setPopupAlert] = useState(null)
  const [invalidField, setInvalidField] = useState('')
  const [didSubmitAuth, setDidSubmitAuth] = useState(false)

  const dispatch = useDispatch()
  const userLoginReducer = useSelector(state => state.userLoginReducer)
  const { error, userInfo, loading } = userLoginReducer

  // Automatic background image slider
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % slides.length)
    }, 5000)

    return () => clearInterval(timer)
  }, [])

  // Show exact popup alert when backend login fails
  useEffect(() => {
    if (error) {
      const parsed = parseBackendAuthError(error, 'login')
      setInvalidField(parsed.field)
      setPopupAlert({ type: 'error', title: parsed.title, message: parsed.message })
    }
  }, [error])

  // Redirect after successful login
  useEffect(() => {
    if (userInfo && userInfo.token) {
      setPopupAlert({ type: 'success', title: 'Welcome Back!', message: 'Signed in successfully. Opening ShopVerse...' })
      const t = setTimeout(() => history.replace('/welcome'), 600)
      return () => clearTimeout(t)
    }
  }, [history, userInfo])

  const googleSuccessHandler = (response) => {
    if (response.credential) {
      setDidSubmitAuth(true); dispatch(googleLogin(response.credential))
    }
  }

  const submitHandler = (e) => {
    e.preventDefault()
    setPopupAlert(null)
    setInvalidField('')

    const emailCheck = validateEmailDetailed(email)
    if (!emailCheck.valid) {
      setInvalidField('email')
      setPopupAlert({ type: 'error', title: emailCheck.title, message: emailCheck.message })
      return
    }
    if (!password) {
      setInvalidField('password')
      setPopupAlert({ type: 'error', title: 'Password Required', message: 'Please enter your account password to sign in.' })
      return
    }
    dispatch(login(emailCheck.email, password))
  }

  return (
    <div className="sv-login">
      <AuthAlertPopup alert={popupAlert} onClose={() => setPopupAlert(null)} />

      {/* Background slideshow */}
      <div className="sv-background">
        {slides.map((image, index) => (
          <div
            key={image}
            className={`sv-slide ${index === currentSlide ? 'sv-slide-active' : ''}`}
            style={{ backgroundImage: `url("${image}")` }}
          />
        ))}
      </div>

      {/* Dark overlay */}
      <div className="sv-overlay" />

      {/* Background decorative lights */}
      <div className="sv-glow sv-glow-one" />
      <div className="sv-glow sv-glow-two" />

      {/* Floating ecommerce icons */}
      <div className="sv-floating-icon sv-icon-bag">
        <ShoppingBag size={26} />
      </div>

      <div className="sv-floating-icon sv-icon-truck">
        <Truck size={28} />
      </div>

      <div className="sv-floating-icon sv-icon-heart">
        <Heart size={24} />
      </div>

      <div className="sv-floating-icon sv-icon-star">
        <Star size={22} />
      </div>

      <div className="sv-floating-icon sv-icon-tag">
        <Tag size={24} />
      </div>

      <div className="sv-floating-icon sv-icon-cart">
        <ShoppingCart size={25} />
      </div>

      {/* Main content */}
      <main className="sv-content">

        {/* Brand */}
        <header className="sv-brand">
          <div className="sv-brand-icon">
            <ShoppingBag size={25} />
          </div>

          <div>
            <h1>SHOPVERSE</h1>
            <p>YOUR WORLD OF SHOPPING</p>
          </div>
        </header>

        {/* Welcome text */}
        <section className="sv-welcome">
          <div className="sv-welcome-badge">
            <Sparkles size={15} />
            <span>YOUR NEXT FAVORITE IS HERE</span>
          </div>

          <h2>
            Discover more.
            <br />
            <span>Love every choice.</span>
          </h2>

          <p className="sv-welcome-description">
            Fashion, lifestyle and everyday essentials.
            Everything you love, all in one place.
          </p>

          <div className="sv-benefits">
            <div>
              <Truck size={17} />
              <span>Easy delivery</span>
            </div>

            <div>
              <Star size={17} />
              <span>Quality products</span>
            </div>

            <div>
              <Heart size={17} />
              <span>Made for you</span>
            </div>
          </div>
        </section>

        {/* Login card */}
        <section className="sv-login-card">

          <div className="sv-card-heading">
            <div className="sv-card-icon">
              <ShoppingBag size={23} />
            </div>

            <p className="sv-eyebrow">WELCOME BACK</p>

            <h3>
              Sign in to <span>ShopVerse</span>
            </h3>

            <p className="sv-card-description">
              Enter your details to continue shopping.
            </p>
          </div>

          

          {/* Login form */}
          <form onSubmit={submitHandler} className="sv-form" noValidate>

            <div className="sv-field">
              <label htmlFor="sv-email">Email Address</label>

              <div className={`sv-input-wrap ${invalidField === 'email' ? 'sv-field-invalid' : ''}`}>
                <User size={18} />

                <input
                  id="sv-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="sv-field">
              <label htmlFor="sv-password">Password</label>

              <div className={`sv-input-wrap ${invalidField === 'password' ? 'sv-field-invalid' : ''}`}>
                <Lock size={18} />

                <input
                  id="sv-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                <button
                  type="button"
                  className="sv-eye-button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div className="sv-form-options">
              <span className="sv-secure">
                <Lock size={13} />
                Secure login
              </span>

              <Link to="/password/reset" className="sv-forgot">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="sv-submit"
            >
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
              {!loading && <ArrowRight size={19} />}
            </button>
          </form>

          {/* Divider */}
          <div className="sv-divider">
            <span />
            <p>OR CONTINUE WITH</p>
            <span />
          </div>

          {/* Google login */}
          <div className="sv-google">
            <GoogleLogin
              onSuccess={googleSuccessHandler}
              onError={() => console.log('Google Login Failed')}
            />
          </div>

          {/* Register */}
          <p className="sv-register">
            New to ShopVerse?
            <Link to="/register"> Create account</Link>
          </p>

          {/* Footer */}
          <footer className="sv-card-footer">
            <Lock size={12} />
            <span>Secure shopping experience · © 2026 ShopVerse</span>
          </footer>

        </section>

        {/* Slide indicators */}
        <div className="sv-slide-dots">
          {slides.map((_, index) => (
            <button
              type="button"
              key={index}
              aria-label={`Show background ${index + 1}`}
              className={index === currentSlide ? 'sv-dot sv-dot-active' : 'sv-dot'}
              onClick={() => setCurrentSlide(index)}
            />
          ))}
        </div>

      </main>
    </div>
  )
}

export default LoginPage
// Build-Verified: 1797826492
