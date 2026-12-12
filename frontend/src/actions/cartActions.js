import {
    CART_ADD_ITEM,
    CART_UPDATE_QUANTITY,
    CART_REMOVE_ITEM,
    CART_CLEAR_ITEMS
} from "../constants"

export const addToCart = (product, qty = 1) => (dispatch) => {
    if (!product || !product.id) return

    dispatch({
        type: CART_ADD_ITEM,
        payload: {
            product: product.id,
            business_type: product.business_type || "standard",
            name: product.name,
            image: product.image,
            price: Number(product.price),
            countInStock: Number(product.stock ?? product.countInStock ?? 0),
            qty: Math.max(1, Number(qty))
        }
    })
}

export const updateCartQuantity = (productId, qty, businessType = "standard") => (dispatch) => {
    if (Number(qty) < 1) return

    dispatch({
        type: CART_UPDATE_QUANTITY,
        payload: {
            product: productId,
            qty: Number(qty),
            business_type: businessType
        }
    })
}

export const removeFromCart = (item) => (dispatch) => {
    dispatch({
        type: CART_REMOVE_ITEM,
        payload: typeof item === "object"
            ? item
            : { product: item, business_type: "standard" }
    })
}

export const clearCart = (businessType) => (dispatch) => {
    dispatch({ type: CART_CLEAR_ITEMS, payload: businessType })
}
