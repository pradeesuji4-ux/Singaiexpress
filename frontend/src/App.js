import React from 'react'
import { BrowserRouter as Router, Route, Switch, useLocation } from 'react-router-dom'

import ProductListPage from './pages/ProductsListPage'
import StoreSelectionPage from './pages/StoreSelectionPage'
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

const AppLayout = () => {
  const location = useLocation()

  const isAuthPage =
    location.pathname === '/' ||
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/password/reset' ||
    location.pathname.startsWith('/password/reset/confirm/')

  return (
    <>
      {!isAuthPage && <FloatingMenu />}

      <div className={isAuthPage ? 'login-fullscreen' : 'container mt-4'}>
        <Switch>
          <Route path="/" component={Login} exact />
          <Route path="/stores/" component={StoreSelectionPage} exact />
          <Route path="/home" component={ProductListPage} exact />
          <Route path="/cart/" component={CartPage} exact />
          <Route path="/wishlist/" component={WishlistPage} exact />
          <Route path="/new-product/" component={ProductCreatePage} exact />
          <Route path="/nightbite-costs/" component={NightBiteCostManagementPage} exact />
          <Route path="/product/:id/" component={ProductDetailsPage} exact />
          <Route path="/product-update/:id/" component={ProductUpdatePage} exact />
          <Route path="/product/:id/checkout/" component={CheckoutPage} exact />
          <Route path="/checkout/cart/" component={MultiCartCheckoutPage} exact />
          <Route path="/payment-status" component={PaymentStatus} exact />
          <Route path="/login" component={Login} exact />
          <Route path="/password/reset" component={ForgotPasswordPage} exact />
          <Route path="/password/reset/confirm/:uid/:token" component={ResetPasswordConfirmPage} exact />
          <Route path="/register" component={Register} exact />
          <Route path="/account" component={AccountPage} exact />
          <Route path="/account/update/" component={AccountUpdatePage} exact />
          <Route path="/account/delete/" component={DeleteUserAccountPage} exact />
          <Route path="/stripe-card-details" component={CardDetailsPage} exact />
          <Route path="/stripe-card-update" component={CardUpdatePage} exact />
          <Route path="/all-addresses/" component={AllAddressesOfUserPage} exact />
          <Route path="/all-addresses/:id/" component={AddressUpdatePage} exact />
          <Route path="/all-orders/" component={OrdersListPage} exact />
          <Route component={NotFound} />
        </Switch>
      </div>
    </>
  )
}

const App = () => {
  return (
    <Router>
      <AppLayout />
    </Router>
  )
}

export default App
