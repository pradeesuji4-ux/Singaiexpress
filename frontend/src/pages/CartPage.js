import React from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useHistory } from 'react-router-dom'
import {
    updateCartQuantity,
    removeFromCart
} from '../actions/cartActions'
import './CartPage.css'

const formatPrice = (price) =>
    Number(price || 0).toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2
    })

function CartPage() {
    const dispatch = useDispatch()
    const history = useHistory()

    const cartItems = useSelector(
        state => state.cartReducer.cartItems || []
    )

    const totalItems = cartItems.reduce(
        (total, item) => total + Number(item.qty || 0), 0
    )

    const subtotal = cartItems.reduce(
        (total, item) => total + Number(item.price || 0) * Number(item.qty || 0),
        0
    )

    const handleQuantity = (item, qty) => {
        const stock = Number(item.countInStock || 0)

        if (qty < 1 || qty > stock) return

        dispatch(updateCartQuantity(item.product, qty, item.business_type))
    }

    const handleRemove = (item) => {
        dispatch(removeFromCart({ product: item.product, business_type: item.business_type }))
    }

    if (!cartItems.length) {
        return (
            <div className="cart-page">
                <div className="cart-empty">
                    <div className="cart-empty-icon">🛒</div>
                    <h1>Your cart is empty</h1>
                    <p>You haven't added anything to your cart yet.</p>

                    <Link to="/" className="cart-shop-btn">
                        Continue Shopping
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="cart-page">
            <div className="cart-breadcrumb">
                <Link to="/">Home</Link>
                <span>/</span>
                <span>Shopping Cart</span>
            </div>

            <div className="cart-heading">
                <div>
                    <h1>Shopping Cart</h1>
                    <p>{totalItems} item(s) in your cart</p>
                </div>

                <Link to="/" className="cart-continue">
                    ← Continue Shopping
                </Link>
            </div>

            <div className="cart-layout">
                {/* Cart items */}
                <div className="cart-items">
                    {cartItems.map(item => (
                        <div className="cart-item" key={item.product}>
                            <Link
                                to={`/product/${item.product}/`}
                                className="cart-item-image"
                            >
                                <img src={item.image} alt={item.name} />
                            </Link>

                            <div className="cart-item-info">
                                <Link
                                    to={`/product/${item.product}/`}
                                    className="cart-item-name"
                                >
                                    {item.name}
                                </Link>

                                <div className="cart-item-stock">
                                    {Number(item.countInStock) > 0
                                        ? `${item.countInStock} available`
                                        : 'Out of stock'}
                                </div>

                                <div className="cart-item-price">
                                    {formatPrice(item.price)}
                                </div>

                                <div className="cart-item-bottom">
                                    <div className="cart-qty">
                                        <button
                                            type="button"
                                            onClick={() => handleQuantity(item, Number(item.qty) - 1)}
                                            disabled={Number(item.qty) <= 1}
                                        >
                                            −
                                        </button>

                                        <span>{item.qty}</span>

                                        <button
                                            type="button"
                                            onClick={() => handleQuantity(item, Number(item.qty) + 1)}
                                            disabled={Number(item.qty) >= Number(item.countInStock)}
                                        >
                                            +
                                        </button>
                                    </div>

                                    <button
                                        type="button"
                                        className="cart-remove"
                                        onClick={() => handleRemove(item)}
                                    >
                                        Remove
                                    </button>
                                </div>
                            </div>

                            <div className="cart-item-total">
                                {formatPrice(Number(item.price) * Number(item.qty))}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Order summary */}
                <aside className="cart-summary">
                    <h2>Order Summary</h2>

                    <div className="cart-summary-row">
                        <span>Items ({totalItems})</span>
                        <strong>{formatPrice(subtotal)}</strong>
                    </div>

                    <div className="cart-summary-row">
                        <span>Shipping</span>
                        <strong>Calculated at checkout</strong>
                    </div>

                    <div className="cart-summary-divider"></div>

                    <div className="cart-total-row">
                        <span>Subtotal</span>
                        <strong>{formatPrice(subtotal)}</strong>
                    </div>

                    <p className="cart-summary-note">
                Final shipping charges and order total will be confirmed during checkout.
                    </p>

                    <button
                        type="button"
                        className="cart-checkout-btn"
                        onClick={() => history.push('/checkout/cart/')}
                    >
                        Proceed to Checkout →
                    </button>

                    <Link to="/" className="cart-back-shopping">
                        Continue Shopping
                    </Link>

                    <div className="cart-secure-note">
                        🔒 Secure checkout
                    </div>
                </aside>
            </div>
        </div>
    )
}

export default CartPage
