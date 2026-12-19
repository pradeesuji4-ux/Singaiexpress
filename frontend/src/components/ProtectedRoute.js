import React from 'react'
import { Route, Redirect } from 'react-router-dom'
import { useSelector } from 'react-redux'

/**
 * Route that needs a logged-in user.
 * Optional `allow(userInfo)` limits it to certain roles (e.g. canManageProducts).
 */
const ProtectedRoute = ({ component: Component, allow, ...rest }) => {
  const userInfo = useSelector(state => state.userLoginReducer?.userInfo)

  return (
    <Route
      {...rest}
      render={(props) => {
        if (!userInfo || !userInfo.token) {
          return (
            <Redirect
              to={{ pathname: '/login', state: { from: props.location } }}
            />
          )
        }

        if (allow && !allow(userInfo)) {
          return <Redirect to="/home" />
        }

        return <Component {...props} />
      }}
    />
  )
}

export default ProtectedRoute
