import {
    WISHLIST_REQUEST,
    WISHLIST_SUCCESS,
    WISHLIST_FAIL,
    WISHLIST_ADD_SUCCESS,
    WISHLIST_REMOVE_SUCCESS,
    WISHLIST_RESET,
} from "../constants"

export const wishlistReducer = (state = {
    loading: false,
    products: [],
    count: 0,
    error: null,
}, action) => {
    switch (action.type) {
        case WISHLIST_REQUEST:
            return { ...state, loading: true, error: null }

        case WISHLIST_SUCCESS:
            return {
                loading: false,
                products: action.payload,
                count: action.payload.length,
                error: null,
            }

        case WISHLIST_ADD_SUCCESS: {
            const exists = state.products.some(
                product => Number(product.id) === Number(action.payload.id)
            )
            if (exists) return state

            const products = [action.payload, ...state.products]
            return {
                ...state,
                products,
                count: products.length,
                loading: false,
                error: null,
            }
        }

        case WISHLIST_REMOVE_SUCCESS: {
            const products = state.products.filter(
                product => Number(product.id) !== Number(action.payload)
            )
            return {
                ...state,
                products,
                count: products.length,
                loading: false,
                error: null,
            }
        }

        case WISHLIST_FAIL:
            return { ...state, loading: false, error: action.payload }

        case WISHLIST_RESET:
            return { loading: false, products: [], count: 0, error: null }

        default:
            return state
    }
}
