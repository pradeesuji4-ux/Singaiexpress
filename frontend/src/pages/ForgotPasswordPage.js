import React, { useState } from 'react'
import { Link, useHistory } from 'react-router-dom'
import axios from 'axios'
import { AuthAlertPopup } from '../utils/authAlert'
import './ForgotPasswordPage.css'

const ForgotPasswordPage = () => {
  const history = useHistory()
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [stage, setStage] = useState('email')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [popupAlert, setPopupAlert] = useState(null)

  const requestOtp = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')
    setLoading(true)

    try {
      const { data } = await axios.post('/account/password-reset/', {
        email: email.trim().toLowerCase()
      })

      setMessage(data.message || 'If registered, an OTP has been sent.')
      setStage('otp')
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to process the request. Please try again.'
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
      setError('Enter the 6-digit OTP.')
      return
    }

    setLoading(true)

    try {
      const { data } = await axios.post(
        '/account/password-reset-verify/',
        {
          email: email.trim().toLowerCase(),
          otp
        }
      )

      if (!data.reset_token) {
        throw new Error('Reset token was not returned.')
      }

      history.push('/password/reset/confirm', {
        email: email.trim().toLowerCase(),
        resetToken: data.reset_token
      })
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'OTP verification failed. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="sv-reset-page">
      <AuthAlertPopup alert={popupAlert} onClose={() => setPopupAlert(null)} />
      <div className="sv-reset-card">
        <div className="sv-reset-icon">🔐</div>
        <p className="sv-reset-eyebrow">ACCOUNT RECOVERY</p>

        <h1>Forgot <span>Password?</span></h1>

        <p className="sv-reset-description">
          {stage === 'email'
            ? 'Enter your registered email address. If the account exists, we will send a 6-digit OTP.'
            : 'Enter the 6-digit OTP sent to your email. It is valid for 30 seconds with a maximum of 3 attempts.'}
        </p>

        {message && <div className="sv-reset-success">{message}</div>}
        {error && <div className="sv-reset-error">{error}</div>}

        {stage === 'email' ? (
          <form onSubmit={requestOtp}>
            <label htmlFor="reset-email">Email Address</label>
            <div className="sv-reset-input">
              <span>✉</span>
              <input
                id="reset-email"
                type="email"
                placeholder="Enter your registered email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <button
              type="submit"
              className="sv-reset-button"
              disabled={loading}
            >
              {loading ? 'Sending...' : 'Send OTP →'}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyOtp}>
            <label htmlFor="reset-otp">6-Digit OTP</label>
            <div className="sv-reset-input">
              <span>🔢</span>
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength="6"
                required
              />
            </div>

            <button
              type="submit"
              className="sv-reset-button"
              disabled={loading || otp.length !== 6}
            >
              {loading ? 'Verifying...' : 'Verify OTP →'}
            </button>

            <button
              type="button"
              className="sv-reset-button"
              disabled={loading}
              onClick={() => {
                setStage('email')
                setOtp('')
                setMessage('')
                setError('')
              }}
            >
              Change Email
            </button>
          </form>
        )}

        <Link to="/login" className="sv-reset-back">
          ← Back to Sign In
        </Link>

        <div className="sv-reset-footer">
          🔒 Secure password recovery · ShopVerse
        </div>
      </div>
    </div>
  )
}

export default ForgotPasswordPage
// Build-Verified: 1797826492
