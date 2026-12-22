import { CART_ADD_ITEM, CART_REMOVE_ITEM, CART_CLEAR_ITEMS } from '../constants/index'

export const addToCart = (product, qty) => async (dispatch, getState) => {
  const prodId = product.id || product.product
  const bType = product.business_type || 'standard'
  const cleanQty = Math.max(1, Number(qty || 1))

  dispatch({
    type: CART_ADD_ITEM,
    payload: {
      product: prodId,
      name: product.name,
      image: product.image_data || product.image || '',
      image_data: product.image_data || '',
      price: Number(product.price || 0),
      stock: Number(product.stock || 10),
      business_type: bType,
      qty: cleanQty,
    },
  })

  localStorage.setItem('cartItems', JSON.stringify(getState().cartReducer.cartItems))
}

export const removeFromCart = (id, businessType = null) => (dispatch, getState) => {
  dispatch({
    type: CART_REMOVE_ITEM,
    payload: { id, business_type: businessType },
  })

  localStorage.setItem('cartItems', JSON.stringify(getState().cartReducer.cartItems))
}

export const clearCart = () => (dispatch) => {
  dispatch({ type: CART_CLEAR_ITEMS })
  localStorage.removeItem('cartItems')
}
