import React, { useState } from 'react'
import { Link, useHistory } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { addToCart } from '../actions/cartActions'
import {
    addToWishlist,
    removeFromWishlist
} from '../actions/wishlistActions'
import './Product.css'

function Product({ product }) {
    const dispatch = useDispatch()
    const history = useHistory()

    const [imageError, setImageError] = useState(false)
    const [wishlistBusy, setWishlistBusy] = useState(false)

    const cartItems = useSelector(
        state => state.cartReducer?.cartItems || []
    ).filter(
        item => (item.business_type || 'standard') ===
            (product.business_type || 'standard')
    )

    const userInfo = useSelector(
        state => state.userLoginReducer?.userInfo
    )

    const wishlistProducts = useSelector(
        state => state.wishlistReducer?.products || []
    )

    const isWishlisted = wishlistProducts.some(
        item => String(item.id) === String(product.id)
    )

    const stock = Math.max(
        0,
        Number(product.stock ?? product.countInStock ?? 0)
    )

    const existingItem = cartItems.find(
        item => String(item.product) === String(product.id)
    )

    const cartQty = Number(existingItem?.qty || 0)
    const availableToAdd = stock - cartQty
    const isOutOfStock = stock <= 0
    const isCartLimitReached = availableToAdd <= 0

    const formattedPrice = Number(product.price || 0).toLocaleString('en-IN', {
        maximumFractionDigits: 2
    })

    const handleAddToCart = (e) => {
        e.preventDefault()
        e.stopPropagation()

        if (isOutOfStock || isCartLimitReached) return

        dispatch(addToCart(product, cartQty + 1))
    }

    const handleWishlistToggle = async (e) => {
        e.preventDefault()
        e.stopPropagation()

        if (!userInfo?.token) {
            history.push('/login')
            return
        }

        if (wishlistBusy) return

        setWishlistBusy(true)

        try {
            const result = isWishlisted
                ? await dispatch(removeFromWishlist(product.id))
                : await dispatch(addToWishlist(product))

            if (!result?.success) {
                alert(result?.message || 'Wishlist update failed.')
            }
        } catch (error) {
            alert('Something went wrong. Please try again.')
        } finally {
            setWishlistBusy(false)
        }
    }

    return (
        <article className="premium-product-card">
            {/* PRODUCT IMAGE */}
            <div className="premium-product-image-wrapper">
                <Link
                    to={`/product/${product.id}`}
                    className="premium-product-image-link"
                    aria-label={`View ${product.name}`}
                >
                    <div className="premium-product-image-container">
                        {!imageError && (product.image_data || product.image) ? (
                            <img
                                src={(product.image_data || product.image)}
                                alt={product.name || 'Product'}
                                className="premium-product-image"
                                loading="lazy"
                                onError={() => setImageError(true)}
                            />
                        ) : (
                            <div className="premium-product-placeholder">
                                <span>🛍️</span>
                                <small>Image unavailable</small>
                            </div>
                        )}

                        <span className={`premium-stock-badge ${
                            isOutOfStock ? 'premium-stock-out' : 'premium-stock-in'
                        }`}>
                            {isOutOfStock ? 'OUT OF STOCK' : 'IN STOCK'}
                        </span>

                        <span className="premium-product-arrow">↗</span>
                    </div>
                </Link>

                {/* WISHLIST HEART */}
                <button
                    type="button"
                    className={`premium-wishlist-heart ${isWishlisted ? 'active' : ''}`}
                    onClick={handleWishlistToggle}
                    disabled={wishlistBusy}
                    aria-label={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                    title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                >
                    {isWishlisted ? '♥' : '♡'}
                </button>
            </div>

            {/* PRODUCT INFORMATION */}
            <div className="premium-product-info">
                <Link
                    to={`/product/${product.id}`}
                    className="premium-product-name"
                    title={product.name}
                >
                    {product.name}
                </Link>

                <div className="premium-product-stock-text">
                    {isOutOfStock
                        ? 'Currently unavailable'
                        : stock <= 5
                            ? `Only ${stock} left`
                            : 'Available for purchase'
                    }
                </div>

                {/* PRICE */}
                <div className="premium-product-price-row">
                    <div className="premium-product-price">
                        <span className="premium-price-symbol">₹</span>
                        {formattedPrice}
                    </div>
                </div>

                {/* CART STATUS */}
                {cartQty > 0 && (
                    <div className="premium-cart-status">
                        <span>✓</span>
                        {cartQty} {cartQty === 1 ? 'item' : 'items'} in cart
                    </div>
                )}

                {/* ACTIONS */}
                <div className="premium-product-actions">
                    <button
                        type="button"
                        className="premium-add-cart-btn"
                        disabled={isOutOfStock || isCartLimitReached}
                        onClick={handleAddToCart}
                    >
                        {isOutOfStock
                            ? 'Out of Stock'
                            : isCartLimitReached
                                ? 'Stock Limit Reached'
                                : existingItem
                                    ? '+ Add Another'
                                    : '+ Add to Cart'
                        }
                    </button>

                    <Link
                        to={`/product/${product.id}`}
                        className="premium-view-product-btn"
                    >
                        View
                    </Link>
                </div>
            </div>
        </article>
    )
}

export default Product
