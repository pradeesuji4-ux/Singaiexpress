import {
    CART_ADD_ITEM,
    CART_UPDATE_QUANTITY,
    CART_REMOVE_ITEM,
    CART_CLEAR_ITEMS
} from "../constants"

const getSavedCart = () => {
    try {
        const saved = localStorage.getItem("cartItems")
        return saved ? JSON.parse(saved) : []
    } catch {
        return []
    }
}

const cartItemsFromStorage = getSavedCart()

const saveCart = (cartItems) => {
    try {
        localStorage.setItem("cartItems", JSON.stringify(cartItems))
    } catch (error) {
        console.error("Cart storage error:", error)
    }
}

export const cartReducer = (state = { cartItems: cartItemsFromStorage }, action) => {
    switch (action.type) {

        case CART_ADD_ITEM: {
            const item = action.payload
            const stock = Number(item.countInStock || 0)
            const qty = Math.min(stock, Math.max(1, Number(item.qty) || 1))

            if (!item.product || stock <= 0) return state

            const existing = state.cartItems.find(
                x => String(x.product) === String(item.product)
            )

            const cartItems = existing
                ? state.cartItems.map(x =>
                    String(x.product) === String(item.product)
                        ? { ...x, qty }
                        : x
                )
                : [...state.cartItems, { ...item, qty }]

            saveCart(cartItems)
            return { ...state, cartItems }
        }

        case CART_UPDATE_QUANTITY: {
            const { product, qty } = action.payload

            const cartItems = state.cartItems.map(item => {
                if (String(item.product) !== String(product)) return item

                const stock = Number(item.countInStock || 0)
                const safeQty = Math.min(stock, Math.max(1, Number(qty) || 1))

                return { ...item, qty: safeQty }
            })

            saveCart(cartItems)
            return { ...state, cartItems }
        }

        case CART_REMOVE_ITEM: {
            const cartItems = state.cartItems.filter(
                item => String(item.product) !== String(action.payload)
            )

            saveCart(cartItems)
            return { ...state, cartItems }
        }

        case CART_CLEAR_ITEMS: {
            saveCart([])
            return { ...state, cartItems: [] }
        }

        default:
            return state
    }
}
