import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import {
  ShoppingBag, User, Mail, Lock, Eye, EyeOff,
  ArrowRight, Sparkles
} from 'lucide-react'
import './RegisterPage.css'

const API = 'https://singaiexpress.onrender.com/account/'

const getErrorMessage = (err) => {
  const data = err.response && err.response.data
  if (data && data.message) return data.message
  if (data && typeof data === 'object') {
    return Object.values(data).flat().join(' ')
  }
  return err.message || 'Something went wrong. Please try again.'
}

function RegisterPage({ history }) {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [completionToken, setCompletionToken] = useState('')
  const [step, setStep] = useState('email')
  const [seconds, setSeconds] = useState(0)
  const [loading, setLoading] = useState(false)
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
    if (!email.trim()) {
      window.alert('Please enter your email address.')
      return
    }

    setLoading(true)
    try {
      const { data } = await axios.post(`${API}register/`, {
        email: email.trim().toLowerCase()
      })
      setStep('otp')
      setSeconds(30)
      setOtp('')
      setCompletionToken('')
      window.alert(data.message || 'OTP sent successfully. Check your email.')
    } catch (err) {
      window.alert(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const verifyOtp = async (e) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(otp)) {
      window.alert('Enter a valid 6-digit OTP.')
      return
    }

    setLoading(true)
    try {
      const { data } = await axios.post(`${API}register-verify/`, {
        email: email.trim().toLowerCase(),
        otp
      })
      if (!data.completion_token) {
        window.alert('Verification session was not created. Please try again.')
        return
      }
      setCompletionToken(data.completion_token)
      setStep('details')
      window.alert(data.message || 'Email verified successfully.')
    } catch (err) {
      window.alert(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const completeRegistration = async (e) => {
    e.preventDefault()

    if (password !== confirmPassword) {
      window.alert('Passwords do not match.')
      return
    }

    if (password.length < 1) {
      window.alert('Please enter a password.')
      return
    }

    setLoading(true)
    try {
      const { data } = await axios.post(`${API}register-complete/`, {
        email: email.trim().toLowerCase(),
        username: username.trim(),
        password,
        completion_token: completionToken
      })
      window.alert(data.message || 'Registration successful! Please Sign In.')
      history.push('/login')
    } catch (err) {
      const message = getErrorMessage(err)
      const lowerMessage = message.toLowerCase()

      if (
        lowerMessage.includes('verification session') ||
        lowerMessage.includes('verify your email with otp')
      ) {
        setCompletionToken('')
        setOtp('')
        setStep('email')
        window.alert(message + ' Please request a new OTP.')
      } else {
        window.alert(message)
      }
    } finally {
      setLoading(false)
    }
  }

  const title = step === 'otp'
    ? 'Verify Your Email'
    : step === 'details'
      ? 'Complete Your Account'
      : 'Create Account'

  const subtitle = step === 'otp'
    ? `Enter the 6-digit OTP sent to ${email}`
    : step === 'details'
      ? 'Email verified. Set your username and password.'
      : 'Start with your email address.'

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
              <h2>{title}</h2>
              <p>{subtitle}</p>
            </div>
          </div>

          {step === 'email' && (
            <form onSubmit={sendOtp} className="sv-register-form">
              <div className="sv-register-field">
                <label htmlFor="sv-register-email">Email Address</label>
                <div className="sv-register-input-wrap">
                  <Mail size={19} />
                  <input
                    id="sv-register-email"
                    type="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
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
                  <input
                    id="sv-register-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength="6"
                    placeholder="Enter OTP"
                    value={otp}
                    onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    autoComplete="one-time-code"
                    required
                  />
                </div>
              </div>

              <p className="sv-register-secure">
                {seconds > 0
                  ? `OTP expires in ${seconds} seconds.`
                  : 'OTP time expired. Request a new OTP.'}
              </p>

              <button type="submit" className="sv-register-submit" disabled={loading}>
                <span>{loading ? 'Verifying...' : 'Verify OTP'}</span>
                {!loading && <ArrowRight size={20} />}
              </button>

              <button
                type="button"
                className="sv-register-submit"
                disabled={loading || seconds > 0}
                onClick={sendOtp}
              >
                <span>{seconds > 0 ? `Resend OTP in ${seconds}s` : 'Resend OTP'}</span>
              </button>

              <button type="button" onClick={() => setStep('email')}>
                Change Email
              </button>
            </form>
          )}

          {step === 'details' && (
            <form onSubmit={completeRegistration} className="sv-register-form">
              <div className="sv-register-field">
                <label htmlFor="sv-register-username">Username</label>
                <div className="sv-register-input-wrap">
                  <User size={19} />
                  <input
                    id="sv-register-username"
                    type="text"
                    placeholder="Choose a username"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    autoComplete="username"
                    maxLength="150"
                    required
                  />
                </div>
              </div>

              <div className="sv-register-field">
                <label htmlFor="sv-register-password">Password</label>
                <div className="sv-register-input-wrap">
                  <Lock size={19} />
                  <input
                    id="sv-register-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Create a password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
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

              <div className="sv-register-field">
                <label htmlFor="sv-register-confirm">Confirm Password</label>
                <div className="sv-register-input-wrap">
                  <Lock size={19} />
                  <input
                    id="sv-register-confirm"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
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

              <button type="submit" className="sv-register-submit" disabled={loading}>
                <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
                {!loading && <ArrowRight size={20} />}
              </button>
            </form>
          )}

          <div className="sv-register-secure">
            <Lock size={14} />
            <span>Your account details are securely protected.</span>
          </div>
        </section>

        <div className="sv-register-bottom">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </main>

      <footer className="sv-register-footer">
        <span>© ShopVerse</span>
      </footer>
    </div>
  )
}

export default RegisterPage
