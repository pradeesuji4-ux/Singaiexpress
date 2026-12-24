import React from 'react'
import { BrowserRouter as Router, Route, Switch, useLocation } from 'react-router-dom'

import ProductListPage from './pages/ProductsListPage'
import StoreSelectionPage from './pages/StoreSelectionPage'
import WelcomePage from './pages/WelcomePage'
import ProductDetailsPage from './pages/ProductDetailsPage'
import CheckoutPage from './pages/CheckoutPage'
import MultiCartCheckoutPage from './pages/MultiCartCheckoutPage'

import PaymentStatus from './components/PaymentStatus'
import Login from './pages/LoginPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordConfirmPage from './pages/ResetPasswordConfirmPage'
import Register from './pages/RegisterPage'
import CardUpdatePage from './pages/CardUpdatePage'
import CardDetailsPage from './pages/CardDetailsPage'
import AccountPage from './pages/AccountPage'
import AccountUpdatePage from './pages/AccountUpdatePage'
import DeleteUserAccountPage from './pages/DeleteUserAccountPage'
import AllAddressesOfUserPage from './pages/AllAddressesOfUserPage'
import AddressUpdatePage from './pages/AddressUpdatePage'
import OrdersListPage from './pages/OrdersListPage'
import ProductCreatePage from './pages/ProductCreatePage'
import ProductUpdatePage from './pages/ProductUpdatePage'
import NotFound from './pages/NotFoundPage'
import CartPage from './pages/CartPage'
import WishlistPage from './pages/WishlistPage'
import FloatingMenu from './components/FloatingMenu'
import NightBiteCostManagementPage from './pages/NightBiteCostManagementPage'
import SuperAdminDashboardPage from './pages/SuperAdminDashboardPage'
import ProtectedRoute from './components/ProtectedRoute'
import { canManageProducts, canManageCosts } from './utils/permissions'

const AppLayout = () => {
  const location = useLocation()

  const isAuthPage =
    location.pathname === '/' ||
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/welcome' ||
    location.pathname === '/password/reset' ||
    location.pathname === '/password/reset/confirm' ||
    location.pathname.startsWith('/password/reset/confirm/')

  return (
    <>
      {!isAuthPage && <FloatingMenu />}

      <div className={isAuthPage ? 'login-fullscreen' : 'w-100 m-0 p-0'}>
        {/* LIVE GLOBAL ADMIN ANNOUNCEMENT TICKER */}
        <div id="sv_global_live_ticker" style={{ background: 'linear-gradient(90deg, #0f172a, #1e1b4b, #0f172a)', color: '#fde047', fontSize: 12, fontWeight: 700, textAlign: 'center', padding: '5px 12px', letterSpacing: 0.3, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          📢 {localStorage.getItem('sv_site_notice') || 'Fast Delivery across Singampunari & surrounding villages!'}
        </div>
        <Switch>
          <Route path="/" component={Login} exact />
          <ProtectedRoute path="/welcome" component={WelcomePage} exact />
          <ProtectedRoute path="/stores/" component={StoreSelectionPage} exact />
          <ProtectedRoute path="/home" component={ProductListPage} exact />
          <ProtectedRoute path="/cart/" component={CartPage} exact />
          <ProtectedRoute path="/wishlist/" component={WishlistPage} exact />
          <ProtectedRoute path="/new-product/" component={ProductCreatePage} allow={canManageProducts} exact />
          <ProtectedRoute path="/nightbite-costs/" component={NightBiteCostManagementPage} allow={canManageCosts} exact />
          <ProtectedRoute path="/superadmin" component={SuperAdminDashboardPage} allow={u => Boolean(u?.is_superuser || u?.admin || u?.is_staff || ["pradeepsivakumar004@gmail.com","pradeesuji4@gmail.com"].includes(String(u?.email || "").toLowerCase()))} />
          <ProtectedRoute path="/product/:id/" component={ProductDetailsPage} exact />
          <ProtectedRoute path="/product-update/:id/" component={ProductUpdatePage} allow={canManageProducts} exact />
          <ProtectedRoute path="/product/:id/checkout/" component={CheckoutPage} exact />
          <ProtectedRoute path="/checkout/:id/" component={CheckoutPage} exact />
          <ProtectedRoute path="/checkout/cart/" component={MultiCartCheckoutPage} exact />
          <ProtectedRoute path="/payment-status" component={PaymentStatus} exact />
          <Route path="/login" component={Login} exact />
          <Route path="/password/reset" component={ForgotPasswordPage} exact />
          <Route path="/password/reset/confirm" component={ResetPasswordConfirmPage} exact />
          <Route path="/register" component={Register} exact />
          <ProtectedRoute path="/account" component={AccountPage} exact />
          <ProtectedRoute path="/account/update/" component={AccountUpdatePage} exact />
          <ProtectedRoute path="/account/delete/" component={DeleteUserAccountPage} exact />
          <ProtectedRoute path="/stripe-card-details" component={CardDetailsPage} exact />
          <ProtectedRoute path="/stripe-card-update" component={CardUpdatePage} exact />
          <ProtectedRoute path="/all-addresses/" component={AllAddressesOfUserPage} exact />
          <ProtectedRoute path="/address-update/:id/" component={AddressUpdatePage} exact />
          <ProtectedRoute path="/all-addresses/:id/" component={AddressUpdatePage} exact />
          <ProtectedRoute path="/all-orders/" component={OrdersListPage} exact />
          <Route component={NotFound} />
        </Switch>
      </div>
    </>
  )
}

const App = () => {
  return (
    <Router>
      <div className="sv-sky-stage" aria-hidden="true">
        <div className="sv-cloud sv-c1" />
        <div className="sv-cloud sv-c2" />
        <div className="sv-cloud sv-c3" />
        <div className="sv-cloud sv-c4" />
      </div>
      <AppLayout />
    </Router>
  )
}

export default App
