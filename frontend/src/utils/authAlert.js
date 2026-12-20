import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X, ShieldAlert } from 'lucide-react';

// Smart Email Validator (Catches missing @, typos like gamil.com, invalid domains)
export function validateEmailDetailed(rawEmail) {
  const email = (rawEmail || '').trim().toLowerCase();
  if (!email) {
    return { valid: false, field: 'email', title: 'Email Required', message: 'Please enter your email address to continue.' };
  }
  if (email.includes(' ')) {
    return { valid: false, field: 'email', title: 'Invalid Email Format', message: 'Email address cannot contain spaces. Remove any extra spaces.' };
  }
  if (!email.includes('@')) {
    return { valid: false, field: 'email', title: "Missing '@' in Email", message: `Please include '@' in your email address (for example: ${email}@gmail.com).` };
  }
  const parts = email.split('@');
  if (parts.length !== 2 || !parts[0]) {
    return { valid: false, field: 'email', title: 'Incomplete Email', message: 'Enter your username before the @ symbol (e.g., pradeep@gmail.com).' };
  }
  const domain = parts[1];
  const typos = {
    'gamil.com': 'gmail.com',
    'gmial.com': 'gmail.com',
    'gnail.com': 'gmail.com',
    'gmail.co': 'gmail.com',
    'gmail.cm': 'gmail.com',
    'yaho.com': 'yahoo.com',
    'yahoo.co': 'yahoo.com',
    'hotmal.com': 'hotmail.com',
    'outlok.com': 'outlook.com',
  };
  if (typos[domain]) {
    return {
      valid: false,
      field: 'email',
      title: 'Email Spelling Mistake',
      message: `Did you mean "${parts[0]}@${typos[domain]}"? Please correct "${domain}" and try again.`
    };
  }
  if (!domain.includes('.') || domain.startsWith('.') || domain.endsWith('.') || domain.split('.').pop().length < 2) {
    return { valid: false, field: 'email', title: 'Invalid Email Domain', message: 'Enter a valid domain extension after @ (such as .com, .in, or .org).' };
  }
  return { valid: true, email };
}

// Smart Password Validator (For Registration & Password Reset)
export function validatePasswordDetailed(password, confirmPassword = null) {
  if (!password) {
    return { valid: false, field: 'password', title: 'Password Required', message: 'Please enter a password.' };
  }
  if (password.length < 8) {
    return { valid: false, field: 'password', title: 'Password Too Short', message: `Your password has ${password.length} characters. Please use at least 8 characters (e.g., Shop@2026).` };
  }
  if (/^\d+$/.test(password)) {
    return { valid: false, field: 'password', title: 'Weak Password (Numbers Only)', message: 'Password cannot be only numbers. Add uppercase/lowercase letters and a symbol like @ or #' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, field: 'password', title: 'Missing Uppercase Letter', message: 'Add at least one capital letter (A-Z) to make your password strong.' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, field: 'password', title: 'Missing Number', message: 'Add at least one number (0-9) to your password.' };
  }
  if (confirmPassword !== null && password !== confirmPassword) {
    return { valid: false, field: 'confirmPassword', title: 'Passwords Do Not Match', message: 'Confirm password does not match your password. Please re-enter both identically.' };
  }
  return { valid: true };
}

// Parse Backend API Error into Exact User-Friendly Field Message
export function parseBackendAuthError(err, context = 'login') {
  let raw = '';
  if (typeof err === 'string') {
    try {
      const parsed = JSON.parse(err);
      raw = parsed.detail || parsed.message || Object.values(parsed).flat().join(' ');
    } catch {
      raw = err;
    }
  } else {
    const data = err?.response?.data;
    if (data) {
      raw = data.detail || data.message || (typeof data === 'object' ? Object.values(data).flat().join(' ') : String(data));
    } else {
      raw = err?.message || 'Unable to connect. Please check your internet and try again.';
    }
  }

  const lower = String(raw).toLowerCase();

  if (lower.includes('already registered') || lower.includes('already exists')) {
    if (lower.includes('username')) {
      return { field: 'username', title: 'Username Unavailable', message: 'This username is already taken. Please choose another username.' };
    }
    return { field: 'email', title: 'Email Already Registered', message: 'An account with this email already exists. Please Sign In instead.' };
  }
  if (lower.includes('not found') || lower.includes('no active account')) {
    return { field: 'email', title: 'Email Not Registered', message: 'No ShopVerse account found with this email. Please check the spelling or Create an Account.' };
  }
  if (lower.includes('invalid email or password') || lower.includes('credentials') || lower.includes('incorrect password')) {
    return { field: 'password', title: 'Incorrect Email or Password', message: 'The email or password you entered is incorrect. Check Caps Lock or click "Forgot password?" to reset.' };
  }
  if (lower.includes('otp')) {
    return { field: 'otp', title: 'OTP Verification Issue', message: raw };
  }
  if (lower.includes('password') || lower.includes('common') || lower.includes('similar')) {
    return { field: 'password', title: 'Password Requirement', message: raw };
  }
  if (lower.includes('disabled')) {
    return { field: 'email', title: 'Account Disabled', message: 'This account is currently disabled. Please contact ShopVerse support.' };
  }

  return {
    field: context === 'otp' ? 'otp' : 'general',
    title: context === 'register' ? 'Registration Alert' : 'Sign-In Alert',
    message: raw || 'Something went wrong. Please try again.'
  };
}

// Floating Alert Popup Component (Amazon / Flipkart Style)
export function AuthAlertPopup({ alert, onClose }) {
  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => {
      if (onClose) onClose();
    }, 6000);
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
        <strong>{alert.title || (isSuccess ? 'Success' : 'Action Required')}</strong>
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
