import axios from 'axios';
axios.defaults.baseURL = process.env.REACT_APP_API_URL || ['https', 'onrender.com'].join('://');
import React from 'react';
import ReactDOM from 'react-dom';
import {Provider} from 'react-redux'
import store from './store'
import App from './App';
import { logout } from './actions/userActions';
import { GoogleOAuthProvider } from '@react-oauth/google';
import "./App.css"
import "./index.css"

// Global API configuration
  ? (process.env.REACT_APP_API_URL || "https://singaiexpress.onrender.com")
  : "";

// Auto-logout when the server says our token is expired/invalid
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = (error.config && error.config.url) || ''
    const isAuthCall = /\/account\/(login|register|google-login|password-reset)/.test(url)
    if (error.response && error.response.status === 401 && !isAuthCall && localStorage.getItem('userInfo')) {
      store.dispatch(logout())
      if (window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
    }
    return Promise.reject(error)
  }
)

ReactDOM.render(
  <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
  <Provider store = {store}>
    <App />
  </Provider>
  </GoogleOAuthProvider>,
  document.getElementById('root')
);
