import {
    CART_ADD_ITEM,
    CART_UPDATE_QUANTITY,
    CART_REMOVE_ITEM,
    CART_CLEAR_ITEMS,
    CART_SET_STORE
} from "../constants"

const STORE_KEYS = {
    standard: "cart_standard",
    daily_needs: "cart_daily_needs",
    nightbite: "cart_nightbite"
}

const normalizeStore = (store) =>
    STORE_KEYS[store] ? store : "standard"

const loadCart = (store) => {
    try {
        const data = localStorage.getItem(STORE_KEYS[normalizeStore(store)])
        return data ? JSON.parse(data) : []
    } catch {
        return []
    }
}

const saveCart = (store, items) => {
    try {
        localStorage.setItem(STORE_KEYS[normalizeStore(store)], JSON.stringify(items))
    } catch (error) {
        console.error("Cart storage error:", error)
    }
}

export const cartReducer = (
    state = { activeStore: "standard", cartItems: loadCart("standard") },
    action
) => {
    switch (action.type) {

        case CART_SET_STORE: {
            const store = normalizeStore(action.payload)
            return {
                ...state,
                activeStore: store,
                cartItems: loadCart(store)
            }
        }

        case CART_ADD_ITEM: {
            const item = action.payload
            const store = normalizeStore(item.business_type)
            const currentItems = loadCart(store)
            const stock = Number(item.countInStock || 0)
            const qty = Math.min(stock, Math.max(1, Number(item.qty) || 1))

            if (!item.product || stock <= 0) return state

            const existing = currentItems.find(
                x => String(x.product) === String(item.product)
            )

            const cartItems = existing
                ? currentItems.map(x =>
                    String(x.product) === String(item.product)
                        ? { ...x, qty, business_type: store }
                        : x
                )
                : [...currentItems, { ...item, business_type: store, qty }]

            saveCart(store, cartItems)

            return { ...state, activeStore: store, cartItems }
        }

        case CART_UPDATE_QUANTITY: {
            const store = normalizeStore(action.payload.business_type || state.activeStore)
            const currentItems = loadCart(store)

            const cartItems = currentItems.map(item => {
                if (String(item.product) !== String(action.payload.product)) return item

                const stock = Number(item.countInStock || 0)
                const safeQty = Math.min(stock, Math.max(1, Number(action.payload.qty) || 1))
                return { ...item, qty: safeQty }
            })

            saveCart(store, cartItems)
            return { ...state, activeStore: store, cartItems }
        }

        case CART_REMOVE_ITEM: {
            const payload = action.payload
            const product = typeof payload === "object" ? payload.product : payload
            const store = normalizeStore(
                typeof payload === "object" ? payload.business_type : state.activeStore
            )

            const cartItems = loadCart(store).filter(
                item => String(item.product) !== String(product)
            )

            saveCart(store, cartItems)
            return { ...state, activeStore: store, cartItems }
        }

        case CART_CLEAR_ITEMS: {
            const store = normalizeStore(action.payload || state.activeStore)
            saveCart(store, [])
            return { ...state, activeStore: store, cartItems: [] }
        }

        default:
            return state
    }
}
