import React, { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import axios from 'axios'

const ResetPasswordConfirmPage = () => {
  const { uid, token } = useParams()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const submitHandler = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const { data } = await axios.post(
        'https://singaiexpress.onrender.com/account/password-reset-confirm/',
        {
          uid,
          token,
          password
        }
      )

      setMessage(data.message || 'Password reset successfully.')
      setPassword('')
      setConfirmPassword('')
    } catch (err) {
      const errorData = err.response?.data
      const errorMessage = errorData?.message

      setError(
        Array.isArray(errorMessage)
          ? errorMessage.join(' ')
          : errorMessage || 'Unable to reset password. Link may be expired.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0d0d1c',
      color: 'white',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '25px'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '480px',
        background: '#171729',
        padding: '35px',
        borderRadius: '20px',
        border: '1px solid #34344b'
      }}>
        <div style={{ fontSize: '55px' }}>🔐</div>

        <p style={{
          color: '#ffad83',
          letterSpacing: '4px',
          fontWeight: 'bold'
        }}>
          ACCOUNT RECOVERY
        </p>

        <h1>Reset <span style={{ color: '#d34de8' }}>Password</span></h1>

        <p style={{ color: '#a8a8bd', lineHeight: 1.7 }}>
          Enter your new password and confirm it below.
        </p>

        {message && (
          <div style={{
            background: '#123c2b',
            color: '#7ff0ae',
            padding: '15px',
            borderRadius: '10px',
            marginBottom: '20px'
          }}>
            {message}
            <p>
              <Link to="/login" style={{ color: '#ffad83' }}>
                Go to Sign In →
              </Link>
            </p>
          </div>
        )}

        {error && (
          <div style={{
            background: '#421d2a',
            color: '#ffaaaa',
            padding: '15px',
            borderRadius: '10px',
            marginBottom: '20px'
          }}>
            {error}
          </div>
        )}

        {!message && (
          <form onSubmit={submitHandler}>
            <label>New Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new password"
              required
              minLength="8"
              style={{
                display: 'block',
                width: '100%',
                boxSizing: 'border-box',
                padding: '15px',
                margin: '10px 0 22px',
                borderRadius: '10px',
                background: '#242439',
                color: 'white',
                border: '1px solid #45455e'
              }}
            />

            <label>Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              required
              style={{
                display: 'block',
                width: '100%',
                boxSizing: 'border-box',
                padding: '15px',
                margin: '10px 0 22px',
                borderRadius: '10px',
                background: '#242439',
                color: 'white',
                border: '1px solid #45455e'
              }}
            />

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '17px',
                border: 'none',
                borderRadius: '12px',
                background: 'linear-gradient(90deg,#9b35ed,#ff665d)',
                color: 'white',
                fontSize: '17px',
                fontWeight: 'bold'
              }}
            >
              {loading ? 'Updating...' : 'Reset Password →'}
            </button>
          </form>
        )}

        <p style={{ marginTop: '25px' }}>
          <Link to="/login" style={{ color: '#c68aff' }}>
            ← Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  )
}

export default ResetPasswordConfirmPage
