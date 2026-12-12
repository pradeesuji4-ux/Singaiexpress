import React, { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { getWishlist, removeFromWishlist } from '../actions/wishlistActions'
import { addToCart } from '../actions/cartActions'
import { Spinner } from 'react-bootstrap'
import './WishlistPage.css'

const formatPrice = (price) =>
    Number(price || 0).toLocaleString('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2,
    })

function WishlistPage() {
    const dispatch = useDispatch()

    const { userInfo } = useSelector(state => state.userLoginReducer)
    const { products, loading, error } = useSelector(
        state => state.wishlistReducer
    )
    const cartItems = useSelector(state => state.cartReducer.cartItems || [])

    useEffect(() => {
        if (userInfo?.token) {
            dispatch(getWishlist())
        }
    }, [dispatch, userInfo?.token])

    const handleRemove = async (id) => {
        const result = await dispatch(removeFromWishlist(id))
        if (!result.success) alert(result.message)
    }

    const handleAddToCart = (product) => {
        const existing = cartItems.find(
            item =>
                String(item.product) === String(product.id) &&
                (item.business_type || 'standard') ===
                (product.business_type || 'standard')
        )
        const currentQty = existing ? Number(existing.qty) : 0
        const stock = Number(product.stock || 0)

        if (stock <= 0) {
            alert('This product is currently out of stock.')
            return
        }

        if (currentQty >= stock) {
            alert('Maximum available stock is already in your cart.')
            return
        }

        dispatch(addToCart(product, currentQty + 1))
        alert('Product added to cart successfully.')
    }

    if (!userInfo?.token) {
        return (
            <div className="wishlist-page">
                <div className="wishlist-empty">
                    <div className="wishlist-empty-icon">🔒</div>
                    <h1>Please login</h1>
                    <p>Login to view your saved Wishlist products.</p>
                    <Link to="/login" className="wishlist-shop-btn">
                        Login
                    </Link>
                </div>
            </div>
        )
    }

    if (loading) {
        return (
            <div className="wishlist-loading">
                <Spinner animation="border" />
                <p>Loading your Wishlist...</p>
            </div>
        )
    }

    if (error) {
        return (
            <div className="wishlist-page">
                <p className="wishlist-error">{error}</p>
                <button onClick={() => dispatch(getWishlist())}>
                    Try Again
                </button>
            </div>
        )
    }

    return (
        <div className="wishlist-page">
            <div className="wishlist-heading">
                <div>
                    <h1>My Wishlist ❤️</h1>
                    <p>{products.length} saved product(s)</p>
                </div>
                <Link to="/home" className="wishlist-continue">
                    ← Continue Shopping
                </Link>
            </div>

            {!products.length ? (
                <div className="wishlist-empty">
                    <div className="wishlist-empty-icon">♡</div>
                    <h2>Your Wishlist is empty</h2>
                    <p>Save products you love and find them here later.</p>
                    <Link to="/home" className="wishlist-shop-btn">
                        Explore Products
                    </Link>
                </div>
            ) : (
                <div className="wishlist-grid">
                    {products.map(product => {
                        const stock = Number(product.stock || 0)

                        return (
                            <article className="wishlist-card" key={product.id}>
                                <Link
                                    to={`/product/${product.id}/`}
                                    className="wishlist-image"
                                >
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                    />
                                </Link>

                                <div className="wishlist-info">
                                    <Link
                                        to={`/product/${product.id}/`}
                                        className="wishlist-name"
                                    >
                                        {product.name}
                                    </Link>

                                    <p className="wishlist-price">
                                        {formatPrice(product.price)}
                                    </p>

                                    <p className={stock > 0 ? 'wishlist-stock' : 'wishlist-out'}>
                                        {stock > 0 ? `${stock} available` : 'Out of stock'}
                                    </p>

                                    <div className="wishlist-actions">
                                        <button
                                            type="button"
                                            className="wishlist-cart-btn"
                                            disabled={stock <= 0}
                                            onClick={() => handleAddToCart(product)}
                                        >
                                            🛒 Add to Cart
                                        </button>

                                        <button
                                            type="button"
                                            className="wishlist-remove-btn"
                                            onClick={() => handleRemove(product.id)}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            </article>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

export default WishlistPage
