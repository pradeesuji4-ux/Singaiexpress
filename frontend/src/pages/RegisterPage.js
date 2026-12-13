import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import Message from '../components/Message'
import {
  ShoppingBag, User, Mail, Lock, Eye, EyeOff,
  ArrowRight, Sparkles
} from 'lucide-react'
import './RegisterPage.css'

const API = 'https://singaiexpress.onrender.com/account/'

function RegisterPage({ history }) {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState('register')
  const [seconds, setSeconds] = useState(0)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    if (step !== 'otp' || seconds <= 0) return
    const timer = setTimeout(() => {
      setSeconds(value => Math.max(0, value - 1))
    }, 1000)
    return () => clearTimeout(timer)
  }, [step, seconds])

  const sendOtp = async (e) => {
    if (e) e.preventDefault()
    setMessage('')
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match!')
      return
    }

    setLoading(true)
    try {
      const { data } = await axios.post(`${API}register/`, {
        username: username.trim(),
        email: email.trim().toLowerCase(),
        password
      })
      setStep('otp')
      setSeconds(30)
      setOtp('')
      setMessage(data.message || 'OTP sent to your email.')
    } catch (err) {
      const data = err.response && err.response.data
      setError(
        data?.message ||
        (data ? JSON.stringify(data) : err.message)
      )
    } finally {
      setLoading(false)
    }
  }

  const verifyOtp = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')

    if (!/^\d{6}$/.test(otp)) {
      setError('Enter a valid 6-digit OTP.')
      return
    }

    setLoading(true)
    try {
      const { data } = await axios.post(`${API}register-verify/`, {
        email: email.trim().toLowerCase(),
        otp
      })
      setMessage(data.message || 'Account created successfully.')
      setStep('done')
      setTimeout(() => history.push('/login'), 1500)
    } catch (err) {
      const data = err.response && err.response.data
      setError(data?.message || (data ? JSON.stringify(data) : err.message))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="sv-register-page">
      <div className="sv-register-bg">
        <div className="sv-register-orb sv-orb-one"></div>
        <div className="sv-register-orb sv-orb-two"></div>
        <div className="sv-register-grid"></div>
      </div>

      <header className="sv-register-header">
        <Link to="/" className="sv-register-brand">
          <span className="sv-register-brand-icon"><ShoppingBag size={23} /></span>
          <span>Shop<span className="sv-register-brand-gradient">Verse</span></span>
        </Link>
        <div className="sv-register-header-login">
          <span>Already a member?</span>
          <Link to="/login">Sign in</Link>
        </div>
      </header>

      <main className="sv-register-main">
        <div className="sv-register-intro">
          <div className="sv-register-badge">
            <Sparkles size={15} />
            <span>YOUR SHOPPING JOURNEY STARTS HERE</span>
          </div>
          <h1>Create your account.<span> Discover more.</span></h1>
          <p>Join ShopVerse and discover products you'll love, all in one place.</p>
        </div>

        <section className="sv-register-card">
          <div className="sv-register-card-top">
            <div className="sv-register-icon"><ShoppingBag size={25} /></div>
            <div>
              <h2>{step === 'otp' ? 'Verify Your Email' : step === 'done' ? 'Account Created' : 'Create Account'}</h2>
              <p>
                {step === 'otp'
                  ? `Enter the 6-digit OTP sent to ${email}`
                  : step === 'done'
                    ? 'Your email has been verified.'
                    : 'Enter your details to get started.'}
              </p>
            </div>
          </div>

          {message && <Message variant="success">{message}</Message>}
          {error && <Message variant="danger">{error}</Message>}

          {step === 'register' && (
            <form onSubmit={sendOtp} className="sv-register-form">
              <div className="sv-register-field">
                <label htmlFor="sv-register-username">Username</label>
                <div className="sv-register-input-wrap">
                  <User size={19} />
                  <input id="sv-register-username" type="text" placeholder="Choose a username"
                    value={username} onChange={e => setUsername(e.target.value)}
                    autoComplete="username" required />
                </div>
              </div>

              <div className="sv-register-field">
                <label htmlFor="sv-register-email">Email Address</label>
                <div className="sv-register-input-wrap">
                  <Mail size={19} />
                  <input id="sv-register-email" type="email" placeholder="Enter your email address"
                    value={email} onChange={e => setEmail(e.target.value)}
                    autoComplete="email" required />
                </div>
              </div>

              <div className="sv-register-field">
                <label htmlFor="sv-register-password">Password</label>
                <div className="sv-register-input-wrap">
                  <Lock size={19} />
                  <input id="sv-register-password" type={showPassword ? 'text' : 'password'}
                    placeholder="Create a password" value={password}
                    onChange={e => setPassword(e.target.value)}
                    autoComplete="new-password" required />
                  <button type="button" className="sv-register-eye"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility">
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <div className="sv-register-field">
                <label htmlFor="sv-register-confirm">Confirm Password</label>
                <div className="sv-register-input-wrap">
                  <Lock size={19} />
                  <input id="sv-register-confirm" type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter your password" value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    autoComplete="new-password" required />
                  <button type="button" className="sv-register-eye"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label="Toggle confirm password visibility">
                    {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <button type="submit" className="sv-register-submit" disabled={loading}>
                <span>{loading ? 'Sending OTP...' : 'Send Email OTP'}</span>
                {!loading && <ArrowRight size={20} />}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={verifyOtp} className="sv-register-form">
              <div className="sv-register-field">
                <label htmlFor="sv-register-otp">6-Digit OTP</label>
                <div className="sv-register-input-wrap">
                  <Mail size={19} />
                  <input id="sv-register-otp" type="text" inputMode="numeric"
                    maxLength="6" placeholder="Enter OTP" value={otp}
                    onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    autoComplete="one-time-code" required />
                </div>
              </div>

              <p>OTP expires in <strong>{seconds} seconds</strong>. Maximum 3 attempts.</p>

              <button type="submit" className="sv-register-submit" disabled={loading || seconds <= 0}>
                <span>{loading ? 'Verifying...' : 'Verify OTP'}</span>
                {!loading && <ArrowRight size={20} />}
              </button>

              <button type="button" className="sv-register-submit"
                disabled={loading || seconds > 0} onClick={sendOtp}>
                {seconds > 0 ? `Resend OTP in ${seconds}s` : 'Resend OTP'}
              </button>

              <button type="button" onClick={() => {
                setStep('register')
                setError('')
                setMessage('')
              }}>
                Back to registration
              </button>
            </form>
          )}

          {step === 'done' && <p>Please wait. Redirecting to Login...</p>}

          <div className="sv-register-secure">
            <Lock size={15} />
            <span>Your information is securely protected</span>
          </div>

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
