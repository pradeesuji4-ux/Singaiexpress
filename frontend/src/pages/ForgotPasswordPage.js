import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import './ForgotPasswordPage.css'

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const submitHandler = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')
    setLoading(true)

    try {
      const { data } = await axios.post(
        'https://singaiexpress.onrender.com/account/password-reset/',
        { email }
      )

      setMessage(data.message || 'Reset link sent. Check your email.')
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to send reset link. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="sv-reset-page">
      <div className="sv-reset-card">
        <div className="sv-reset-icon">🔐</div>

        <p className="sv-reset-eyebrow">ACCOUNT RECOVERY</p>

        <h1>Forgot <span>Password?</span></h1>

        <p className="sv-reset-description">
          No worries! Enter your registered email address and we'll send you
          a link to reset your password.
        </p>

        {message && <div className="sv-reset-success">{message}</div>}
        {error && <div className="sv-reset-error">{error}</div>}

        <form onSubmit={submitHandler}>
          <label htmlFor="reset-email">Email Address</label>

          <div className="sv-reset-input">
            <span>✉</span>
            <input
              id="reset-email"
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="sv-reset-button"
            disabled={loading}
          >
            {loading ? 'Sending...' : 'Send Reset Link →'}
          </button>
        </form>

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
