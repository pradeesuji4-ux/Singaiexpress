import React, { useState } from 'react'
import { loadStripe } from '@stripe/stripe-js'
import {
    Elements,
    PaymentElement,
    useStripe,
    useElements
} from '@stripe/react-stripe-js'
import { useSelector } from 'react-redux'
import {
    createPaymentIntentAPI,
    verifyPaymentAPI
} from '../actions/modernPaymentActions'

const stripePromise = loadStripe(
    process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY
)

const PaymentForm = ({ paymentIntentId, product, items, amountTotal, onSuccess }) => {
    const stripe = useStripe()
    const elements = useElements()

    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [elementReady, setElementReady] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!stripe || !elements || !elementReady) {
            setError('Payment form is still loading. Please wait.')
            return
        }

        setLoading(true)
        setError('')

        try {
            const result = await stripe.confirmPayment({
                elements,
                redirect: 'if_required'
            })

            if (result.error) {
                setError(result.error.message || 'Payment failed')
                return
            }

            if (
                result.paymentIntent &&
                result.paymentIntent.status === 'succeeded'
            ) {
                const verified = await verifyPaymentAPI(
                    result.paymentIntent.id,
                    JSON.parse(localStorage.getItem('userInfo'))
                )

                onSuccess(verified)
            } else {
                setError(
                    `Payment status: ${result.paymentIntent?.status || 'Unknown'}`
                )
            }
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                err.message ||
                'Payment verification failed'
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit}>
            <PaymentElement
                onReady={() => {
                    setElementReady(true)
                    setError('')
                }}
                onLoadError={(event) => {
                    setElementReady(false)
                    setError(
                        event.error?.message ||
                        'Stripe Payment Element failed to load.'
                    )
                }}
            />

            {error && (
                <div className="alert alert-danger mt-3">
                    {error}
                </div>
            )}

            <button
                type="submit"
                className="btn btn-primary btn-block mt-3"
                disabled={!stripe || !elements || !elementReady || loading}
            >
                {loading
                    ? 'Processing payment...'
                    : `Pay ₹${amountTotal ?? product?.price}`}
            </button>
        </form>
    )
}

const StripePaymentComponent = ({
    product,
    items,
    selectedAddressId,
    quantity = 1,
    onSuccess
}) => {
    const { userInfo } = useSelector(
        state => state.userLoginReducer
    )

    const [clientSecret, setClientSecret] = useState('')
    const [paymentIntentId, setPaymentIntentId] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const amountTotal = Array.isArray(items) ? items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || item.quantity || 1), 0) : Number(product?.price || 0) * Number(quantity || 1)
    const paymentItems = Array.isArray(items) ? items : [{ product: product?.id, qty: quantity }]

    const startPayment = async () => {
        if (!userInfo?.token) {
            setError('Please login to continue')
            return
        }

        if (!selectedAddressId) {
            setError('Please select a delivery address')
            return
        }

        setLoading(true)
        setError('')

        try {
            const data = await createPaymentIntentAPI(
                items ? paymentItems : product.id,
                selectedAddressId,
                quantity,
                userInfo
            )

            if (!data.client_secret) {
                throw new Error('Payment initialization failed')
            }

            setClientSecret(data.client_secret)
            setPaymentIntentId(data.payment_intent_id || '')
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                err.response?.data?.error ||
                err.message ||
                'Unable to start payment'
            )
        } finally {
            setLoading(false)
        }
    }

    if (clientSecret) {
        return (
            <div className="mt-3">
                <h4>Secure Payment</h4>

                <Elements
                    stripe={stripePromise}
                    options={{ clientSecret }}
                >
                    <PaymentForm
                        paymentIntentId={paymentIntentId}
                        product={product}
                        items={items}
                        amountTotal={amountTotal}
                        onSuccess={onSuccess}
                    />
                </Elements>
            </div>
        )
    }

    return (
        <div className="mt-3">
            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            <button
                className="btn btn-success btn-block"
                onClick={startPayment}
                disabled={loading || !selectedAddressId}
            >
                {loading ? 'Preparing payment...' : 'Continue to Secure Payment'}
            </button>
        </div>
    )
}

export default StripePaymentComponent
