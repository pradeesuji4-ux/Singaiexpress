import React, { useEffect, useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { Link } from 'react-router-dom'
import axios from 'axios'
import {
  ShoppingBag, User, Mail, Lock, Eye, EyeOff,
  ArrowRight, Sparkles, ShieldCheck, CheckCircle2,
  AlertCircle, ArrowLeft
} from 'lucide-react'
import { validateEmailDetailed, validateUsernameDetailed, validateOtpDetailed, validatePasswordDetailed, parseBackendAuthError, AuthAlertPopup } from '../utils/authAlert'
import './RegisterPage.css'

const API = 'https://singaiexpress.onrender.com/account/'

const getErrorMessage = (err) => {
  const data = err.response && err.response.data
  if (data && data.message) return data.message
  if (data && typeof data === 'object') {
    return Object.values(data).flat().join(' ')
  }
  if (err.code === 'ECONNABORTED') {
    return 'The request is taking too long. Please try again.'
  }
  return err.message || 'Something went wrong. Please try again.'
}

function RegisterPage({ history }) {
  const googleSuccessHandler = async (response) => {
    if (!response.credential) return

    setNotice(null)
    setLoading(true)

    try {
      const { data } = await axios.post(`${API}google-register/`, {
        credential: response.credential
      }, { timeout: 30000 })

      setNotice({
        type: 'success',
        text: data.message || 'Registration successful! Please Sign In.'
      })

      setTimeout(() => history.replace('/welcome'), 1200)
    } catch (err) {
      const pErr = parseBackendAuthError(err, 'register'); setInvalidField(pErr.field); setNotice({ type: 'error', text: pErr.message }); setPopupAlert({ type: 'error', title: pErr.title, message: pErr.message })
    } finally {
      setLoading(false)
    }
  }

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [completionToken, setCompletionToken] = useState('')
  const [step, setStep] = useState('email')
  const [seconds, setSeconds] = useState(0)
  const [loading, setLoading] = useState(false)
  const [sendingOtp, setSendingOtp] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [notice, setNotice] = useState(null)
  const [popupAlert, setPopupAlert] = useState(null)
  const [invalidField, setInvalidField] = useState('')

  useEffect(() => {
    if (step !== 'otp' || seconds <= 0) return
    const timer = setTimeout(() => {
      setSeconds(value => Math.max(0, value - 1))
    }, 1000)
    return () => clearTimeout(timer)
  }, [step, seconds])

  const sendOtp = async (e) => {
    if (e) e.preventDefault()
    if (loading) return

    setInvalidField('')
    const emailCheck = validateEmailDetailed(email)
    if (!emailCheck.valid) {
      setInvalidField('email')
      setNotice({ type: 'error', text: emailCheck.message })
      setPopupAlert({ type: 'error', title: emailCheck.title, message: emailCheck.message })
      return
    }

    setNotice(null)
    setOtp('')
    setCompletionToken('')

    setLoading(true)
    setSendingOtp(true)

    try {
      const { data } = await axios.post(`${API}register/`, {
        email: email.trim().toLowerCase()
      }, { timeout: 30000 })

      setStep('otp')
      setSeconds(30)
      setNotice({
        type: 'success',
        text: data.message || 'OTP sent successfully. Please check your email.'
      })
    } catch (err) {
      // Do not leave a false countdown running if OTP sending failed.
      setStep('email')
      setSeconds(0)
      const pErr = parseBackendAuthError(err, 'register'); setInvalidField(pErr.field); setNotice({ type: 'error', text: pErr.message }); setPopupAlert({ type: 'error', title: pErr.title, message: pErr.message })
    } finally {
      setLoading(false)
      setSendingOtp(false)
    }
  }

  const verifyOtp = async (e) => {
    e.preventDefault()

    setInvalidField('')
    const otpCheck = validateOtpDetailed(otp)
    if (!otpCheck.valid) {
      setInvalidField('otp')
      setNotice({ type: 'error', text: otpCheck.message })
      setPopupAlert({ type: 'error', title: otpCheck.title, message: otpCheck.message })
      return
    }

    setNotice(null)
    setLoading(true)

    try {
      const { data } = await axios.post(`${API}register-verify/`, {
        email: email.trim().toLowerCase(),
        otp
      }, { timeout: 30000 })

      if (!data.completion_token) {
        setNotice({
          type: 'error',
          text: 'Verification session was not created. Please try again.'
        })
        return
      }

      setCompletionToken(data.completion_token)
      setStep('details')
      setSeconds(0)
      setNotice({
        type: 'success',
        text: data.message || 'Email verified successfully.'
      })
    } catch (err) {
      const pErr = parseBackendAuthError(err, 'register'); setInvalidField(pErr.field); setNotice({ type: 'error', text: pErr.message }); setPopupAlert({ type: 'error', title: pErr.title, message: pErr.message })
    } finally {
      setLoading(false)
    }
  }

  const completeRegistration = async (e) => {
    e.preventDefault()

    setInvalidField('')
    const userCheck = validateUsernameDetailed(username)
    if (!userCheck.valid) {
      setInvalidField('username')
      setNotice({ type: 'error', text: userCheck.message })
      setPopupAlert({ type: 'error', title: userCheck.title, message: userCheck.message })
      return
    }
    const passCheck = validatePasswordDetailed(password, confirmPassword, email)
    if (!passCheck.valid) {
      setInvalidField(passCheck.field)
      setNotice({ type: 'error', text: passCheck.message })
      setPopupAlert({ type: 'error', title: passCheck.title, message: passCheck.message })
      return
    }

    setNotice(null)
    setLoading(true)

    try {
      const { data } = await axios.post(`${API}register-complete/`, {
        email: email.trim().toLowerCase(),
        username: username.trim(),
        password,
        completion_token: completionToken
      }, { timeout: 30000 })

      setNotice({
        type: 'success',
        text: data.message || 'Registration successful! Redirecting to sign in...'
      })

      setTimeout(() => history.push('/welcome'), 1200)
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
        setSeconds(0)
        setNotice({
          type: 'error',
          text: message + ' Please request a new OTP.'
        })
      } else {
        const pErr = parseBackendAuthError(err, 'register'); setInvalidField(pErr.field); setNotice({ type: 'error', text: pErr.message }); setPopupAlert({ type: 'error', title: pErr.title, message: pErr.message })
      }
    } finally {
      setLoading(false)
    }
  }

  const stepIndex = ['email', 'otp', 'details'].indexOf(step)

  const title = step === 'otp'
    ? 'Verify your email'
    : step === 'details'
      ? 'Complete your account'
      : 'Create your account'

  const subtitle = step === 'otp'
    ? `Enter the 6-digit code sent to ${email}`
    : step === 'details'
      ? 'Your email is verified. Set up your account.'
      : 'Join ShopVerse and start shopping.'

  return (
    <div className="sv-register-page">
      <AuthAlertPopup alert={popupAlert} onClose={() => setPopupAlert(null)} />
      <div className="sv-register-bg">
        <div className="sv-register-orb sv-orb-one" />
        <div className="sv-register-orb sv-orb-two" />
      </div>

      <header className="sv-register-header">
        <Link to="/" className="sv-register-brand">
          <span className="sv-register-brand-icon"><ShoppingBag size={22} /></span>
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

        <div className="sv-register-progress">
          {[
            { label: 'Email', icon: Mail },
            { label: 'Verify', icon: ShieldCheck },
            { label: 'Account', icon: User }
          ].map((item, index) => {
            const StepIcon = item.icon
            return (
              <div
                key={item.label}
                className={`sv-register-progress-step ${index <= stepIndex ? 'active' : ''}`}
              >
                <span className="sv-register-progress-icon">
                  {index < stepIndex
                    ? <CheckCircle2 size={17} />
                    : <StepIcon size={17} />}
                </span>
                <span>{item.label}</span>
              </div>
            )
          })}
        </div>

        <section className="sv-register-card">
          <div className="sv-register-card-top">
            <div className="sv-register-icon"><ShoppingBag size={24} /></div>
            <div>
              <h2>{title}</h2>
              <p>{subtitle}</p>
            </div>
          </div>

          {notice && (
            <div className={`sv-register-notice ${notice.type}`} role="status" aria-live="polite">
              {notice.type === 'success'
                ? <CheckCircle2 size={19} />
                : <AlertCircle size={19} />}
              <span>{notice.text}</span>
            </div>
          )}

          {step === 'email' && (
            <form onSubmit={sendOtp} className="sv-register-form" noValidate>
              <div className="sv-register-field">
                <label htmlFor="sv-register-email">Email Address</label>
                <div className="sv-register-input-wrap">
                  <Mail size={19} />
                  <input
                    id="sv-register-email" className={invalidField === "email" ? "sv-field-invalid" : ""}
                    type="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
                <small>We'll send a verification code to this email.</small>
              </div>

              <button type="submit" className="sv-register-submit" disabled={loading}>
                <span>{sendingOtp ? 'Sending OTP...' : 'Continue with Email'}</span>
                {!sendingOtp && <ArrowRight size={19} />}
                {sendingOtp && <span className="sv-register-spinner" />}
              </button>
            </form>
          )}

          {step === 'email' && (
            <div className="sv-register-google-section">
              <div className="sv-register-google-divider">
                <span />
                <p>OR REGISTER WITH</p>
                <span />
              </div>
              <div className="sv-register-google">
                <GoogleLogin
                  onSuccess={googleSuccessHandler}
                  onError={() => setNotice({
                    type: 'error',
                    text: 'Google registration failed. Please try again.'
                  })}
                  text="continue_with"
                  shape="rectangular"
                  width="320"
                />
              </div>
            </div>
          )}

          {step === 'otp' && (
            <form onSubmit={verifyOtp} className="sv-register-form">
              <div className="sv-register-field">
                <label htmlFor="sv-register-otp">6-Digit Verification Code</label>
                <div className="sv-register-input-wrap sv-register-otp-wrap">
                  <ShieldCheck size={19} />
                  <input
                    id="sv-register-otp" className={invalidField === "otp" ? "sv-field-invalid" : ""}
                    type="text"
                    inputMode="numeric"
                    maxLength="6"
                    placeholder="Enter your 6-digit OTP"
                    value={otp}
                    onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    autoComplete="one-time-code"
                    required
                  />
                </div>
                <small>Check your inbox and enter the code we sent you.</small>
              </div>

              <button type="submit" className="sv-register-submit" disabled={loading || otp.length !== 6}>
                <span>{sendingOtp ? 'Sending OTP...' : loading ? 'Verifying...' : 'Verify Email'}</span>
                {!loading && <ArrowRight size={19} />}
                {loading && <span className="sv-register-spinner" />}
              </button>

              <button
                type="button"
                className="sv-register-resend"
                disabled={loading || seconds > 0}
                onClick={sendOtp}
              >
                {seconds > 0 ? `Resend OTP in ${seconds}s` : 'Resend OTP'}
              </button>

              <button
                type="button"
                className="sv-register-back"
                onClick={() => {
                  setStep('email')
                  setSeconds(0)
                  setOtp('')
                  setCompletionToken('')
                  setNotice(null)
                }}
              >
                <ArrowLeft size={16} /> Change email address
              </button>
            </form>
          )}

          {step === 'details' && (
            <form onSubmit={completeRegistration} className="sv-register-form" noValidate>
              <div className="sv-register-field">
                <label htmlFor="sv-register-username">Username</label>
                <div className="sv-register-input-wrap">
                  <User size={19} />
                  <input
                    id="sv-register-username" className={invalidField === "username" ? "sv-field-invalid" : ""}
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
                    id="sv-register-password" className={invalidField === "password" ? "sv-field-invalid" : ""}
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
                    id="sv-register-confirm" className={invalidField === "confirmPassword" ? "sv-field-invalid" : ""}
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
                {!loading && <ArrowRight size={19} />}
                {loading && <span className="sv-register-spinner" />}
              </button>
            </form>
          )}

          <div className="sv-register-secure">
            <ShieldCheck size={16} />
            <span>Your account details are securely protected.</span>
          </div>
        </section>

        <div className="sv-register-bottom">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </main>

      <footer className="sv-register-footer">
        <span>© {new Date().getFullYear()} ShopVerse</span>
        <span>Secure shopping starts here</span>
      </footer>
    </div>
  )
}

export default RegisterPage
// Build-Verified: 1797826492
