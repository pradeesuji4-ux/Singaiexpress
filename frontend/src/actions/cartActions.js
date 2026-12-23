import { CART_ADD_ITEM, CART_REMOVE_ITEM, CART_CLEAR_ITEMS } from '../constants/index'

const readStoredCart = () => {
  try {
    const raw = localStorage.getItem('cartItems')
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export const addToCart = (product, qty) => async (dispatch) => {
  const prodId = product.id || product.product
  const bType = String(product.business_type || 'standard').trim()
  const cleanQty = Math.max(1, Number(qty || 1))

  const newItem = {
    product: prodId,
    name: product.name,
    image: product.image_data || product.image || '',
    image_data: product.image_data || '',
    price: Number(product.price || 0),
    stock: Number(product.stock || 10),
    business_type: bType,
    qty: cleanQty,
  }

  // Merge directly with latest localStorage cart so switching stores NEVER drops earlier items
  const current = readStoredCart()
  const idx = current.findIndex(
    (x) => String(x.product || x.id) === String(prodId) && String(x.business_type || 'standard') === bType
  )
  const merged = [...current]
  if (idx > -1) {
    merged[idx] = { ...merged[idx], ...newItem }
  } else {
    merged.push(newItem)
  }
  try { localStorage.setItem('cartItems', JSON.stringify(merged)) } catch {}

  dispatch({
    type: CART_ADD_ITEM,
    payload: newItem,
  })
}

export const removeFromCart = (id, businessType = null) => (dispatch) => {
  const current = readStoredCart()
  const filtered = current.filter((x) => {
    const sameId = String(x.product || x.id) === String(id)
    if (!sameId) return true
    if (businessType) {
      return String(x.business_type || 'standard') !== String(businessType)
    }
    return false
  })
  try { localStorage.setItem('cartItems', JSON.stringify(filtered)) } catch {}

  dispatch({
    type: CART_REMOVE_ITEM,
    payload: { id, business_type: businessType },
  })
}

export const clearCart = () => (dispatch) => {
  try { localStorage.removeItem('cartItems') } catch {}
  dispatch({ type: CART_CLEAR_ITEMS })
}
