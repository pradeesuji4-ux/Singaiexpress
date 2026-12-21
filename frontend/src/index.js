import React from 'react';
import axios from 'axios';
import ReactDOM from 'react-dom';
import {Provider} from 'react-redux'
import store from './store'
import { logout } from './actions/userActions';
import App from './App';
import './authSession';

import { GoogleOAuthProvider } from '@react-oauth/google';
import "./App.css"
import "./index.css"

// Global API configuration
axios.defaults.baseURL = process.env.NODE_ENV === "production"
  ? (process.env.REACT_APP_API_URL || "https://singaiexpress.onrender.com")
  : "";

window.addEventListener('shopverse:auth-expired', () => {
  store.dispatch(logout(false))
  if (window.location.pathname !== '/login') {
    window.location.assign('/login')
  }
})


ReactDOM.render(
  <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
  <Provider store = {store}>
    <App />
  </Provider>
  </GoogleOAuthProvider>,
  document.getElementById('root')
);

