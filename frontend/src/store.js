import {createStore, applyMiddleware} from 'redux'
import { composeWithDevTools} from 'redux-devtools-extension'
import thunk from 'redux-thunk'
import allReducers from './reducers/index'


const cartItemsFromStorage = (() => {
  try {
    const raw = localStorage.getItem('cartItems')
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
})()


const middleware = [thunk]

const userInfoFromStorage = localStorage.getItem('userInfo') ? JSON.parse(localStorage.getItem('userInfo')) : null

let initialState = {
    userLoginReducer: { userInfo: userInfoFromStorage }
}

const store = createStore(allReducers, initialState, composeWithDevTools(applyMiddleware(...middleware)))

store.subscribe(() => {
  try {
    const items = store.getState()?.cartReducer?.cartItems
    if (Array.isArray(items)) {
      localStorage.setItem('cartItems', JSON.stringify(items))
    }
  } catch {}
})

export default store
