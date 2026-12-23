import { CART_ADD_ITEM, CART_REMOVE_ITEM, CART_CLEAR_ITEMS } from '../constants/index'

const loadInitialCartItems = () => {
  try {
    const raw = localStorage.getItem('cartItems')
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export const cartReducer = (state = { cartItems: loadInitialCartItems() }, action) => {
  switch (action.type) {
    case CART_ADD_ITEM: {
      const item = action.payload
      const currentList = Array.isArray(state.cartItems) ? state.cartItems : []
      const existIndex = currentList.findIndex(
        (x) => String(x.product) === String(item.product) && (x.business_type || 'standard') === (item.business_type || 'standard')
      )

      let nextItems
      if (existIndex > -1) {
        nextItems = [...currentList]
        nextItems[existIndex] = { ...nextItems[existIndex], ...item, qty: Number(item.qty || 1) }
      } else {
        nextItems = [...currentList, { ...item, qty: Number(item.qty || 1) }]
      }
      try { localStorage.setItem('cartItems', JSON.stringify(nextItems)) } catch {}
      return { ...state, cartItems: nextItems }
    }

    case CART_REMOVE_ITEM: {
      const targetId = typeof action.payload === 'object' ? action.payload.id : action.payload
      const targetBiz = typeof action.payload === 'object' ? action.payload.business_type : null
      const currentList = Array.isArray(state.cartItems) ? state.cartItems : []

      const nextItems = currentList.filter((x) => {
        const sameId = String(x.product) === String(targetId)
        if (!sameId) return true
        if (targetBiz) {
          return (x.business_type || 'standard') !== targetBiz
        }
        return false
      })
      try { localStorage.setItem('cartItems', JSON.stringify(nextItems)) } catch {}
      return { ...state, cartItems: nextItems }
    }

    case CART_CLEAR_ITEMS:
      try { localStorage.removeItem('cartItems') } catch {}
      return { ...state, cartItems: [] }

    default:
      return state
  }
}
