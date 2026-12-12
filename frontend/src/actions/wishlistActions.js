import axios from "axios"

import {
    WISHLIST_REQUEST,
    WISHLIST_SUCCESS,
    WISHLIST_FAIL,
    WISHLIST_ADD_SUCCESS,
    WISHLIST_REMOVE_SUCCESS,
} from "../constants"

// Fetch Wishlist
export const getWishlist = () => async (dispatch, getState) => {
    try {
        dispatch({ type: WISHLIST_REQUEST })

        const { userLoginReducer: { userInfo } } = getState()

        if (!userInfo?.token) {
            throw new Error("Please login to view your Wishlist.")
        }

        const config = {
            headers: {
                Authorization: `Bearer ${userInfo.token}`,
            },
        }

        const { data } = await axios.get("/api/wishlist/", config)

        dispatch({
            type: WISHLIST_SUCCESS,
            payload: data.products || [],
        })

    } catch (error) {
        dispatch({
            type: WISHLIST_FAIL,
            payload: error.response?.data?.detail ||
                error.response?.data?.message ||
                error.message ||
                "Failed to load Wishlist",
        })
    }
}

// Add product to Wishlist
export const addToWishlist = (product) => async (dispatch, getState) => {
    try {
        const { userLoginReducer: { userInfo } } = getState()

        if (!userInfo?.token) {
            return {
                success: false,
                message: "Please login to add products to Wishlist.",
            }
        }

        const config = {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${userInfo.token}`,
            },
        }

        await axios.post(
            "/api/wishlist/",
            { product_id: product.id },
            config
        )

        dispatch({
            type: WISHLIST_ADD_SUCCESS,
            payload: product,
        })

        return { success: true }

    } catch (error) {
        return {
            success: false,
            message: error.response?.data?.detail ||
                error.response?.data?.message ||
                error.message ||
                "Failed to add Wishlist",
        }
    }
}

// Remove product from Wishlist
export const removeFromWishlist = (productId) => async (dispatch, getState) => {
    try {
        const { userLoginReducer: { userInfo } } = getState()

        if (!userInfo?.token) {
            return {
                success: false,
                message: "Please login to remove Wishlist items.",
            }
        }

        const config = {
            headers: {
                Authorization: `Bearer ${userInfo.token}`,
            },
        }

        await axios.delete(
            `/api/wishlist/${productId}/`,
            config
        )

        dispatch({
            type: WISHLIST_REMOVE_SUCCESS,
            payload: productId,
        })

        return { success: true }

    } catch (error) {
        return {
            success: false,
            message: error.response?.data?.detail ||
                error.response?.data?.message ||
                error.message ||
                "Failed to remove Wishlist item",
        }
    }
}
