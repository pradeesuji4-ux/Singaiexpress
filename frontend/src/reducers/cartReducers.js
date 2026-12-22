import { CART_ADD_ITEM, CART_REMOVE_ITEM, CART_CLEAR_ITEMS } from '../constants/index'

export const cartReducer = (state = { cartItems: [] }, action) => {
  switch (action.type) {
    case CART_ADD_ITEM: {
      const item = action.payload
      const existIndex = state.cartItems.findIndex(
        (x) => String(x.product) === String(item.product) && (x.business_type || 'standard') === (item.business_type || 'standard')
      )

      if (existIndex > -1) {
        const updated = [...state.cartItems]
        updated[existIndex] = { ...updated[existIndex], ...item, qty: Number(item.qty || 1) }
        return { ...state, cartItems: updated }
      }
      return {
        ...state,
        cartItems: [...state.cartItems, { ...item, qty: Number(item.qty || 1) }],
      }
    }

    case CART_REMOVE_ITEM: {
      const targetId = typeof action.payload === 'object' ? action.payload.id : action.payload
      const targetBiz = typeof action.payload === 'object' ? action.payload.business_type : null

      return {
        ...state,
        cartItems: state.cartItems.filter((x) => {
          const sameId = String(x.product) === String(targetId)
          if (!sameId) return true
          if (targetBiz) {
            return (x.business_type || 'standard') !== targetBiz
          }
          return false
        }),
      }
    }

    case CART_CLEAR_ITEMS:
      return { ...state, cartItems: [] }

    default:
      return state
  }
}
