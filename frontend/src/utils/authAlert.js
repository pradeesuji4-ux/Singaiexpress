import React, { useEffect } from 'react';
import { CheckCircle2, X, ShieldAlert } from 'lucide-react';

export function validateEmailDetailed(rawEmail) {
  const email = (rawEmail || '').trim().toLowerCase();
  if (!email) {
    return { valid: false, field: 'email', title: 'Email Required', message: 'Please enter your email address to continue.' };
  }
  if (email.includes(' ')) {
    return { valid: false, field: 'email', title: 'Spaces Not Allowed', message: 'Remove any spaces from your email address.' };
  }
  if (!email.includes('@')) {
    return { valid: false, field: 'email', title: "Missing '@' Symbol", message: `Include '@' in your email (example: ${email}@gmail.com).` };
  }
  const parts = email.split('@');
  if (parts.length !== 2 || !parts[0]) {
    return { valid: false, field: 'email', title: 'Incomplete Email', message: 'Enter your email name before @ (example: pradeep@gmail.com).' };
  }
  if (parts[0].startsWith('.') || parts[0].endsWith('.') || parts[0].includes('..')) {
    return { valid: false, field: 'email', title: 'Invalid Email Dots', message: 'Email cannot start, end, or have consecutive dots (..) before @.' };
  }
  const domain = parts[1];
  const typos = {
    'gamil.com': 'gmail.com', 'gmial.com': 'gmail.com', 'gnail.com': 'gmail.com',
    'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.con': 'gmail.com',
    'yaho.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'yahoo.con': 'yahoo.com',
    'hotmal.com': 'hotmail.com', 'outlok.com': 'outlook.com', 'icloud.co': 'icloud.com'
  };
  if (typos[domain]) {
    return { valid: false, field: 'email', title: 'Email Spelling Mistake', message: `Did you mean "${parts[0]}@${typos[domain]}"? Fix "${domain}" and try again.` };
  }
  const domainParts = domain.split('.');
  if (domainParts.length < 2 || !domainParts[0] || domainParts[domainParts.length - 1].length < 2 || /^\d+$/.test(domainParts[domainParts.length - 1])) {
    return { valid: false, field: 'email', title: 'Invalid Email Domain', message: 'Enter a valid domain after @ (such as @gmail.com or @yahoo.com).' };
  }
  return { valid: true, email };
}

export function validateUsernameDetailed(rawUsername) {
  const u = (rawUsername || '').trim();
  if (!u) return { valid: false, field: 'username', title: 'Username Required', message: 'Please choose a username for your account.' };
  if (u.length < 3) return { valid: false, field: 'username', title: 'Username Too Short', message: 'Username must be at least 3 characters long.' };
  if (u.length > 30) return { valid: false, field: 'username', title: 'Username Too Long', message: 'Username must be under 30 characters.' };
  if (!/^[a-zA-Z0-9._-]+$/.test(u)) return { valid: false, field: 'username', title: 'Invalid Username Characters', message: 'Use only letters, numbers, dots (.), underscores (_), or hyphens (-).' };
  return { valid: true, username: u };
}

export function validateOtpDetailed(rawOtp) {
  const code = (rawOtp || '').trim();
  if (!code) return { valid: false, field: 'otp', title: 'OTP Required', message: 'Enter the 6-digit verification code sent to your email.' };
  if (!/^\d{6}$/.test(code)) return { valid: false, field: 'otp', title: 'Invalid OTP Format', message: `You entered ${code.length} digits. Please enter the exact 6-digit numeric code.` };
  return { valid: true, otp: code };
}

export function validatePasswordDetailed(password, confirmPassword = null, email = '') {
  if (!password) return { valid: false, field: 'password', title: 'Password Required', message: 'Please enter a password.' };
  if (password.includes(' ')) return { valid: false, field: 'password', title: 'Spaces Not Allowed', message: 'Password cannot contain spaces.' };
  if (password.length < 8) return { valid: false, field: 'password', title: 'Password Too Short', message: `Only ${password.length} characters entered. Use at least 8 characters (e.g., Shop@2026).` };
  if (/^\d+$/.test(password)) return { valid: false, field: 'password', title: 'Weak Password (Numbers Only)', message: 'Password cannot be only numbers. Add letters and a symbol like @ or #' };
  if (!/[A-Z]/.test(password)) return { valid: false, field: 'password', title: 'Add an Uppercase Letter', message: 'Include at least 1 capital letter (A-Z) in your password.' };
  if (!/[a-z]/.test(password)) return { valid: false, field: 'password', title: 'Add a Lowercase Letter', message: 'Include at least 1 small letter (a-z) in your password.' };
  if (!/[0-9]/.test(password)) return { valid: false, field: 'password', title: 'Add a Number', message: 'Include at least 1 number (0-9) in your password.' };
  const commonWeak = ['password123', 'admin123', 'qwerty123', 'welcome123', '12345678'];
  if (commonWeak.includes(password.toLowerCase())) return { valid: false, field: 'password', title: 'Too Common Password', message: 'This password is too easy to guess. Choose a unique password like Shop@2026.' };
  if (email && password.toLowerCase().includes(email.split('@')[0].toLowerCase()) && email.split('@')[0].length >= 4) {
    return { valid: false, field: 'password', title: 'Password Too Similar to Email', message: 'Do not include your email name inside your password.' };
  }
  if (confirmPassword !== null && password !== confirmPassword) {
    return { valid: false, field: 'confirmPassword', title: 'Passwords Do Not Match', message: 'Confirm password does not match your password above.' };
  }
  return { valid: true };
}

export function parseBackendAuthError(err, context = 'login') {
  let obj = null;
  let raw = '';

  if (typeof err === 'string') {
    try { obj = JSON.parse(err); } catch { raw = err; }
  } else if (err?.response?.data) {
    obj = typeof err.response.data === 'object' ? err.response.data : null;
    if (!obj) raw = String(err.response.data);
  } else if (err?.code === 'ECONNABORTED' || String(err?.message).toLowerCase().includes('timeout')) {
    return { field: 'general', title: 'Server Waking Up', message: 'Request timed out. Please wait 5 seconds and tap again.' };
  } else if (err?.message === 'Network Error') {
    return { field: 'general', title: 'No Internet Connection', message: 'Please check your mobile data or Wi-Fi connection and try again.' };
  } else {
    raw = err?.message || 'Unable to complete request. Please try again.';
  }

  if (obj) {
    if (obj.code === 'EMAIL_EMPTY') return { field: 'email', title: 'Email Required', message: 'Please enter your email address.' };
    if (obj.code === 'EMAIL_INVALID') return { field: 'email', title: 'Invalid Email Format', message: 'Enter a valid email address such as name@gmail.com.' };
    if (obj.code === 'PASSWORD_EMPTY') return { field: 'password', title: 'Password Required', message: 'Please enter your account password.' };
    if (obj.code === 'WRONG_PASSWORD') return { field: 'password', title: 'Incorrect Password', message: 'The password you entered is wrong. Check Caps Lock or tap "Forgot password?" to reset.' };
    if (obj.code === 'EMAIL_NOT_FOUND') return { field: 'email', title: 'Email Not Registered', message: 'No ShopVerse account exists with this email. Check spelling or tap "Create account".' };
    if (obj.code === 'GOOGLE_ONLY') return { field: 'email', title: 'Google Account Detected', message: 'This email was registered with Google. Tap "Sign in with Google" below to continue.' };
    if (obj.code === 'ACCOUNT_DISABLED') return { field: 'email', title: 'Account Disabled', message: 'This account is disabled. Please contact ShopVerse support.' };
    if (obj.code === 'EMAIL_EXISTS') return { field: 'email', title: 'Email Already Registered', message: 'An account with this email already exists. Please Sign In instead.' };
    if (obj.code === 'USERNAME_EXISTS') return { field: 'username', title: 'Username Unavailable', message: 'This username is already taken. Choose another username.' };
    raw = obj.detail || obj.message || Object.values(obj).flat().join(' ');
  }

  const lower = String(raw).toLowerCase();

  if (lower.includes('too many') || lower.includes('rate limit') || lower.includes('wait')) {
    return { field: 'general', title: 'Too Many Attempts', message: raw };
  }
  if (lower.includes('incorrect password') || lower.includes('wrong password') || lower.includes('credentials')) {
    return { field: 'password', title: 'Incorrect Password', message: 'The password you entered is incorrect. Please check and try again.' };
  }
  if (lower.includes('already registered') || lower.includes('already exists')) {
    if (lower.includes('username')) return { field: 'username', title: 'Username Unavailable', message: 'This username is already taken. Choose another.' };
    return { field: 'email', title: 'Email Already Registered', message: 'An account with this email already exists. Please Sign In instead.' };
  }
  if (lower.includes('not found') || lower.includes('not registered')) {
    return { field: 'email', title: 'Email Not Registered', message: 'No ShopVerse account found with this email address.' };
  }
  if (lower.includes('otp') || lower.includes('expired') || lower.includes('verification')) {
    return { field: 'otp', title: 'OTP Verification Error', message: raw };
  }
  if (lower.includes('password') || lower.includes('common') || lower.includes('similar')) {
    return { field: 'password', title: 'Password Requirement', message: raw };
  }

  return {
    field: context === 'otp' ? 'otp' : 'general',
    title: context === 'register' ? 'Registration Alert' : 'Authentication Alert',
    message: raw || 'Something went wrong. Please try again.'
  };
}

export function AuthAlertPopup({ alert, onClose }) {
  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => { if (onClose) onClose(); }, 6500);
    return () => clearTimeout(timer);
  }, [alert, onClose]);

  if (!alert) return null;
  const isSuccess = alert.type === 'success';

  return (
    <div className={`sv-toast-popup ${isSuccess ? 'sv-toast-success' : 'sv-toast-error'}`} role="alert" aria-live="assertive">
      <div className="sv-toast-icon">
        {isSuccess ? <CheckCircle2 size={22} /> : <ShieldAlert size={22} />}
      </div>
      <div className="sv-toast-body">
        <strong>{alert.title || (isSuccess ? 'Success' : 'Attention Needed')}</strong>
        <p>{alert.message}</p>
      </div>
      {onClose && (
        <button type="button" className="sv-toast-close" onClick={onClose} aria-label="Close alert">
          <X size={18} />
        </button>
      )}
    </div>
  );
}
