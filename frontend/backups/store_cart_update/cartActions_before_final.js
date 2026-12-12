import {
    CART_ADD_ITEM,
    CART_UPDATE_QUANTITY,
    CART_REMOVE_ITEM,
    CART_CLEAR_ITEMS
} from "../constants"

// Add product to cart
export const addToCart = (product, qty = 1) => (dispatch) => {
    if (!product || !product.id) return

    dispatch({
        type: CART_ADD_ITEM,
        payload: {
            product: product.id,
            name: product.name,
            image: product.image,
            price: Number(product.price),
            countInStock: Number(product.stock ?? product.countInStock ?? 0),
            qty: Math.max(1, Number(qty))
        }
    })
}

// Update quantity
export const updateCartQuantity = (productId, qty) => (dispatch) => {
    if (Number(qty) < 1) return

    dispatch({
        type: CART_UPDATE_QUANTITY,
        payload: {
            product: productId,
            qty: Number(qty)
        }
    })
}

// Remove product
export const removeFromCart = (productId) => (dispatch) => {
    dispatch({
        type: CART_REMOVE_ITEM,
        payload: productId
    })
}

// Clear cart
export const clearCart = () => (dispatch) => {
    dispatch({ type: CART_CLEAR_ITEMS })
}
