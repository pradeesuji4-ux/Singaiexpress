import React from 'react'
import { Route, Redirect } from 'react-router-dom'
import { useSelector } from 'react-redux'

function ProtectedRoute({ component: Component, allow, ...rest }) {
  const { userInfo } = useSelector(state => state.userLoginReducer || {})

  return (
    <Route
      {...rest}
      render={(props) => {
        if (!userInfo || !userInfo.token) {
          return <Redirect to={{ pathname: '/login', state: { from: props.location } }} />
        }
        if (typeof allow === 'function' && !allow(userInfo)) {
          return <Redirect to="/stores/" />
        }
        return <Component {...props} />
      }}
    />
  )
}

export default ProtectedRoute
