import axios from 'axios'

const authConfig = (userInfo) => ({
    headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userInfo.token}`
    }
})

// Create PaymentIntent
export const createPaymentIntentAPI = async (
    productOrItems,
    addressId,
    quantity,
    userInfo
) => {
    const payload = Array.isArray(productOrItems)
        ? { items: productOrItems.map(item => ({ product_id: item.product ?? item.product_id, quantity: item.qty ?? item.quantity })), address_id: addressId }
        : { product_id: productOrItems, address_id: addressId, quantity };
    const { data } = await axios.post(
        '/payments/create-intent/',
        payload,
        authConfig(userInfo)
    )

    return data
}

// Verify payment + create order
export const verifyPaymentAPI = async (
    paymentIntentId,
    userInfo
) => {
    const { data } = await axios.post(
        '/payments/verify-payment/',
        {
            payment_intent_id: paymentIntentId
        },
        authConfig(userInfo)
    )

    return data
}

// Create SetupIntent for saved cards
export const createSetupIntentAPI = async (userInfo) => {
    const { data } = await axios.post(
        '/payments/setup-intent/',
        {},
        authConfig(userInfo)
    )

    return data
}

// Fetch saved cards
export const fetchModernSavedCardsAPI = async (userInfo) => {
    const { data } = await axios.get(
        '/payments/saved-cards/',
        authConfig(userInfo)
    )

    return data.cards || []
}

// Delete saved card
export const deleteModernSavedCardAPI = async (
    paymentMethodId,
    userInfo
) => {
    const { data } = await axios.post(
        '/payments/delete-saved-card/',
        {
            payment_method_id: paymentMethodId
        },
        authConfig(userInfo)
    )

    return data
}
