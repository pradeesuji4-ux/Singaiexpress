import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { register } from '../actions/userActions'
import Message from '../components/Message'
import {
  ShoppingBag,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles
} from 'lucide-react'
import './RegisterPage.css'

function RegisterPage({ history, variant }) {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const dispatch = useDispatch()

  const userRegisterReducer = useSelector(state => state.userRegisterReducer)
  const { error, userInfo, loading } = userRegisterReducer

  useEffect(() => {
    if (userInfo) {
      history.push('/login')
    }
  }, [history, userInfo])

  const submitHandler = (e) => {
    e.preventDefault()
    setMessage('')

    if (password !== confirmPassword) {
      setMessage('Passwords do not match!')
    } else {
      dispatch(register(username.trim(), email.trim().toLowerCase(), password))
    }
  }

  return (
    <div className="sv-register-page">

      {/* Background */}
      <div className="sv-register-bg">
        <div className="sv-register-orb sv-orb-one"></div>
        <div className="sv-register-orb sv-orb-two"></div>
        <div className="sv-register-grid"></div>
      </div>

      {/* Header */}
      <header className="sv-register-header">
        <Link to="/" className="sv-register-brand">
          <span className="sv-register-brand-icon">
            <ShoppingBag size={23} />
          </span>
          <span>Shop<span className="sv-register-brand-gradient">Verse</span></span>
        </Link>

        <div className="sv-register-header-login">
          <span>Already a member?</span>
          <Link to="/login">Sign in</Link>
        </div>
      </header>

      {/* Main */}
      <main className="sv-register-main">

        <div className="sv-register-intro">
          <div className="sv-register-badge">
            <Sparkles size={15} />
            <span>YOUR SHOPPING JOURNEY STARTS HERE</span>
          </div>

          <h1>
            Create your account.
            <span> Discover more.</span>
          </h1>

          <p>
            Join ShopVerse and discover products you'll love,
            all in one place.
          </p>
        </div>

        <section className="sv-register-card">

          <div className="sv-register-card-top">
            <div className="sv-register-icon">
              <ShoppingBag size={25} />
            </div>

            <div>
              <h2>Create Account</h2>
              <p>Enter your details to get started.</p>
            </div>
          </div>

          {message && <Message variant="danger">{message}</Message>}
          {error && <Message variant="danger">{error}</Message>}

          <form onSubmit={submitHandler} className="sv-register-form">

            {/* Username */}
            <div className="sv-register-field">
              <label htmlFor="sv-register-username">Username</label>

              <div className="sv-register-input-wrap">
                <User size={19} />

                <input
                  id="sv-register-username"
                  type="text"
                  placeholder="Choose a username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div className="sv-register-field">
              <label htmlFor="sv-register-email">Email Address</label>

              <div className="sv-register-input-wrap">
                <Mail size={19} />

                <input
                  id="sv-register-email"
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="sv-register-field">
              <label htmlFor="sv-register-password">Password</label>

              <div className="sv-register-input-wrap">
                <Lock size={19} />

                <input
                  id="sv-register-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  className="sv-register-eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* Confirm password */}
            <div className="sv-register-field">
              <label htmlFor="sv-register-confirm">Confirm Password</label>

              <div className="sv-register-input-wrap">
                <Lock size={19} />

                <input
                  id="sv-register-confirm"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  className="sv-register-eye"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="sv-register-submit"
              disabled={loading}
            >
              <span>{loading ? 'Creating account...' : 'Create Account'}</span>
              {!loading && <ArrowRight size={20} />}
            </button>

            <div className="sv-register-secure">
              <Lock size={15} />
              <span>Your information is securely protected</span>
            </div>

          </form>

          <div className="sv-register-bottom">
            Already have an account?
            <Link to="/login"> Sign in</Link>
          </div>

        </section>

        <footer className="sv-register-footer">
          © ShopVerse · Your shopping destination
        </footer>

      </main>
    </div>
  )
}

export default RegisterPage
