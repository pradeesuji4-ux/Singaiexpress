import {
    PRODUCTS_LIST_REQUEST,
    PRODUCTS_LIST_SUCCESS,
    PRODUCTS_LIST_FAIL,
    STANDARD_PRODUCTS_LIST_REQUEST,
    STANDARD_PRODUCTS_LIST_SUCCESS,
    STANDARD_PRODUCTS_LIST_FAIL,

    PRODUCT_DETAILS_REQUEST,
    PRODUCT_DETAILS_SUCCESS,
    PRODUCT_DETAILS_FAIL,

    CREATE_PRODUCT_REQUEST,
    CREATE_PRODUCT_SUCCESS,
    CREATE_PRODUCT_FAIL,

    DELETE_PRODUCT_REQUEST,
    DELETE_PRODUCT_SUCCESS,
    DELETE_PRODUCT_FAIL,

    UPDATE_PRODUCT_REQUEST,
    UPDATE_PRODUCT_SUCCESS,
    UPDATE_PRODUCT_FAIL,

    CHANGE_DELIVERY_STATUS_REQUEST,
    CHANGE_DELIVERY_STATUS_SUCCESS,
    CHANGE_DELIVERY_STATUS_FAIL,

} from '../constants/index'

import axios from 'axios'


// products list
export const getProductsList = (businessType = null) => async (dispatch) => {
    try {
        dispatch({
            type: PRODUCTS_LIST_REQUEST
        })

        const endpoint = businessType
            ? `/api/products/?business_type=${encodeURIComponent(businessType)}`
            : "/api/products/"

        const { data } = await axios.get(endpoint)

        const productData = Array.isArray(data)
            ? data
            : Array.isArray(data.results)
                ? data.results
                : []

        dispatch({
            type: PRODUCTS_LIST_SUCCESS,
            payload: productData
        })

    } catch (error) {
        dispatch({
            type: PRODUCTS_LIST_FAIL,
            payload:
                error.response?.data?.detail ||
                error.message ||
                "Failed to load products"
        })
    }
}


// Standard Store: server-side search, filters, sorting and pagination
let standardRequestSequence = 0

export const getStandardProductsList = (filters = {}) => async (dispatch) => {
    const requestId = ++standardRequestSequence
    try {
        dispatch({
            type: STANDARD_PRODUCTS_LIST_REQUEST,
            payload: { requestId }
        })

        const params = new URLSearchParams()
        params.set("business_type", "standard")
        params.set("page_size", "8")
        params.set("page", String(filters.page || 1))
        params.set("sort", filters.sort || "-created_at")

        if (filters.search) params.set("search", filters.search)
        if (filters.category && filters.category !== "all") {
            params.set("category", filters.category)
        }
        if (filters.min_price != null && filters.min_price !== "") params.set("min_price", filters.min_price)
        if (filters.max_price != null && filters.max_price !== "") params.set("max_price", filters.max_price)
        if (filters.in_stock) params.set("in_stock", "true")

        const { data } = await axios.get(`/api/products/?${params.toString()}`)

        dispatch({
            type: STANDARD_PRODUCTS_LIST_SUCCESS,
            meta: { requestId },
            payload: {
                results: Array.isArray(data.results) ? data.results : [],
                count: Number(data.count || 0),
                next: data.next || null,
                previous: data.previous || null
            }
        })
    } catch (error) {
        dispatch({
            type: STANDARD_PRODUCTS_LIST_FAIL,
            meta: { requestId },
            payload:
                error.response?.data?.message ||
                error.response?.data?.detail ||
                error.message ||
                "Failed to load Standard Store products"
        })
    }
}


export const getProductDetails = (id) => async (dispatch) => {
    try {
        dispatch({
            type: PRODUCT_DETAILS_REQUEST
        })

        const userInfo = JSON.parse(localStorage.getItem('userInfo') || 'null'); const cfg = userInfo?.token ? { headers: { Authorization: `Bearer ${userInfo.token}` } } : {}; const { data } = await axios.get(`/api/product/${id}/`, cfg)

        dispatch({
            type: PRODUCT_DETAILS_SUCCESS,
            payload: data.product
        })

    } catch (error) {
        dispatch({
            type: PRODUCT_DETAILS_FAIL,
            payload:
                error.response?.data?.detail ||
                error.message ||
                "Failed to load product"
        })
    }
}


// create product
export const createProduct = (product) => async (dispatch, getState) => {

    try {
        dispatch({
            type: CREATE_PRODUCT_REQUEST
        })

        // login reducer
        const {
            userLoginReducer: { userInfo },
        } = getState()

        const config = {
            headers: {
                "Content-Type": "multipart/form-data",
                Authorization: `Bearer ${userInfo.token}`
            }
        }

        // api call
        const { data } = await axios.post(
            "/api/product-create/",
            product,
            config
        )

        dispatch({
            type: CREATE_PRODUCT_SUCCESS,
            payload: data
        })
    } catch (error) {
        dispatch({
            type: CREATE_PRODUCT_FAIL,
            payload: error.response && error.response.data.detail ? error.response.data.detail : error.message
        })
    }
}

// delete product
export const deleteProduct = (id) => async (dispatch, getState) => {
    try {
        dispatch({
            type: DELETE_PRODUCT_REQUEST
        })

        // login reducer
        const {
            userLoginReducer: { userInfo },
        } = getState()

        const config = {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${userInfo.token}`
            }
        }

        // api call
        const { data } = await axios.delete(
            `/api/product-delete/${id}/`,
            config
        )

        dispatch({
            type: DELETE_PRODUCT_SUCCESS,
            payload: data
        })

    } catch (error) {
        dispatch({
            type: DELETE_PRODUCT_FAIL,
            payload: error.response && error.response.data.detail ? error.response.data.detail : error.message
        })
    }
}

// update product
export const updateProduct = (id, product) => async (dispatch, getState) => {

    try {
        dispatch({
            type: UPDATE_PRODUCT_REQUEST
        })

        // login reducer
        const {
            userLoginReducer: { userInfo },
        } = getState()

        const config = {
            headers: {
                "Content-Type": "multipart/form-data",
                Authorization: `Bearer ${userInfo.token}`
            }
        }

        // api call
        const { data } = await axios.put(
            `/api/product-update/${id}/`,
            product,
            config
        )

        dispatch({
            type: UPDATE_PRODUCT_SUCCESS,
            payload: data
        })

    } catch (error) {
        dispatch({
            type: UPDATE_PRODUCT_FAIL,
            payload: error.response && error.response.data.detail ? error.response.data.detail : error.message
        })
    }
}


// change ordered product delivery status
export const changeDeliveryStatus = (id, product) => async (dispatch, getState) => {

    try {
        dispatch({
            type: CHANGE_DELIVERY_STATUS_REQUEST
        })

        // login reducer
        const {
            userLoginReducer: { userInfo },
        } = getState()

        const config = {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${userInfo.token}`
            }
        }

        // api call
        const { data } = await axios.put(
            `/account/change-order-status/${id}/`,
            product,
            config
        )

        dispatch({
            type: CHANGE_DELIVERY_STATUS_SUCCESS,
            payload: data
        })

    } catch (error) {
        dispatch({
            type: CHANGE_DELIVERY_STATUS_FAIL,
            payload: error.response && error.response.data.detail ? error.response.data.detail : error.message
        })
    }
}
