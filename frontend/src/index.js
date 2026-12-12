import React from 'react';
import axios from 'axios';
import ReactDOM from 'react-dom';
import {Provider} from 'react-redux'
import store from './store'
import App from './App';
import { GoogleOAuthProvider } from '@react-oauth/google';
import "./App.css"
import "./index.css"

// Global API configuration
axios.defaults.baseURL = process.env.NODE_ENV === "production"
  ? "https://singaiexpress.onrender.com"
  : "";

ReactDOM.render(
  <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
  <Provider store = {store}>
    <App />
  </Provider>
  </GoogleOAuthProvider>,
  document.getElementById('root')
);

