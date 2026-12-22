import axios from 'axios'
import { STORE_CONFIGS } from '../utils/storeTiming'
import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { deleteProduct, getProductDetails } from '../actions/productActions'
import { addToCart } from '../actions/cartActions'
import { getWishlist, addToWishlist, removeFromWishlist } from '../actions/wishlistActions'
import Message from '../components/Message'
import { Spinner, Modal, Button } from 'react-bootstrap'
import {
    CREATE_PRODUCT_RESET,
    DELETE_PRODUCT_RESET,
    UPDATE_PRODUCT_RESET,
    CARD_CREATE_RESET
} from '../constants'
import { AuthAlertPopup } from '../utils/authAlert'
import './ProductDetailsPage.css'
import { canManageProducts, canDeleteProducts } from '../utils/permissions'

function ProductDetailsPage({ history, match }) {
    const dispatch = useDispatch()
    const productId = window.location.pathname.split('/').filter(Boolean).pop();

    const [showDelete, setShowDelete] = useState(false)
    const [qty, setQty] = useState(1)
    
    const [addedToCart, setAddedToCart] = useState(false)
    const [shopAlert, setShopAlert] = useState(null)

    const { loading, error, product } = useSelector(
        state => state.productDetailsReducer
    )

    const { userInfo } = useSelector(state => state.userLoginReducer)
    const { success: productDeletionSuccess } = useSelector(
        state => state.deleteProductReducer
    )

    const cartItems = useSelector(
        state => state.cartReducer.cartItems || []
    ).filter(
        item => (item.business_type || 'standard') ===
            (product?.business_type || 'standard')
    )
    useEffect(() => {
        if (userInfo?.token) {
            dispatch(getWishlist())
        }
    }, [dispatch, userInfo?.token])

    const wishlistProducts = useSelector(
        state => state.wishlistReducer.products || []
    )
    const isWishlisted = wishlistProducts.some(
        item => Number(item.id) === Number(productId)
    )


    useEffect(() => {
        (async () => {
            try {
                const tok = userInfo?.token || JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '';
                const apiBase = process.env.REACT_APP_API_URL || ['https', ['singaiexpress', 'onrender', 'com'].join('.')].join('://'); const { data } = await axios.get(`${apiBase}/api/product/${productId}/`, tok ? { headers: { Authorization: `Bearer ${tok}` } } : {});
                dispatch({ type: 'PRODUCT_DETAILS_SUCCESS', payload: data });
            } catch (err) {
                dispatch({ type: 'PRODUCT_DETAILS_FAIL', payload: err.response?.data?.detail || err.message });
            }
        })()
        dispatch({ type: UPDATE_PRODUCT_RESET })
        dispatch({ type: CREATE_PRODUCT_RESET })
        dispatch({ type: CARD_CREATE_RESET })
        setQty(1)
        setAddedToCart(false)
    }, [dispatch, productId])

    useEffect(() => {
        if (productDeletionSuccess) {
            alert('Product successfully deleted.')
            history.push('/')
            dispatch({ type: DELETE_PRODUCT_RESET })
        }
    }, [productDeletionSuccess, dispatch, history])

    const stock = Number(product?.stock || 0)
    const price = Number(product?.price || 0)
    const inStock = stock > 0
    const pStoreCfg = STORE_CONFIGS[product?.business_type || 'standard'] || STORE_CONFIGS.standard

    
    const handleWishlistToggle = async () => {
        if (!userInfo?.token) {
            setShopAlert({ type: "error", title: "Sign In Required", message: "Please sign in to save items to your Wishlist.", id: Date.now() })
            return
        }

        if (!product) return

        if (isWishlisted) {
            const result = await dispatch(removeFromWishlist(product.id))
            if (!result.success) alert(result.message)
        } else {
            const result = await dispatch(addToWishlist(product))
            if (!result.success) alert(result.message)
        }
    }

const handleAddToCart = () => {
        if (!product || !inStock) return

        const existingItem = cartItems.find(
            item => String(item.product) === String(product.id)
        )
        const currentQty = existingItem ? Number(existingItem.qty) : 0

        if (currentQty + qty > stock) {
            setShopAlert({ type: "error", title: "Stock Limit Reached", message: `Only ${stock} unit(s) available in stock.`, id: Date.now() })
            return
        }

        dispatch(addToCart(product, currentQty + qty))
        setAddedToCart(true); setShopAlert({ type: "success", title: "Added to Cart", message: `${product.name} has been added to your shopping cart.`, id: Date.now() })
    }

    const confirmDelete = () => {
        dispatch(deleteProduct(productId))
        setShowDelete(false)
    }

    if (loading) {
        return (
            <div className="pd-loading">
                <Spinner animation="border" />
                <p>Loading product details...</p>
            </div>
        )
    }

    if (error) {
        return (
            <div className="pd-page">
                <Message variant="danger">{error}</Message>
            </div>
        )
    }

    if (!product || !product.id) {
        return (
            <div className="pd-page">
                <Message variant="info">Product not found.</Message>
            </div>
        )
    }

    return (
        <div className="pd-page">
            <AuthAlertPopup alert={shopAlert} onClose={() => setShopAlert(null)} />
            <div className="pd-breadcrumb">
                <Link to="/home">Home</Link>
                <span>/</span>
                <Link to="/home">Products</Link>
                <span>/</span>
                <span className="pd-current">{product.name}</span>
            </div>

            <div className="pd-main">
                {/* Product image */}
                <div className="pd-gallery">
                    <div className="pd-image-box">
                        {product.image ? (
                            <img
                                src={product.image}
                                alt={product.name}
                                className="pd-main-image"
                            />
                        ) : (
                            <div className="pd-no-image">
                                Product image unavailable
                            </div>
                        )}

                        {inStock && (
                            <span className="pd-image-badge">Available</span>
                        )}
                    </div>
                </div>

                {/* Product information */}
                <div className="pd-info">
                    <div className="pd-brand-label">PRADEEPSTORE</div>

                    <span className="badge bg-success-subtle text-success fw-bold mb-2">{pStoreCfg.name} · {pStoreCfg.deliveryEta}</span>
                    <h1 className="pd-title">{product.name}</h1>



                    <div className="pd-price-section">
                        <span className="pd-price-label">Price</span>
                        <div className="pd-price">
                            ₹{price.toLocaleString('en-IN')}
                        </div>
                    </div>

                    <div className={`pd-stock ${inStock ? 'in-stock' : 'out-stock'}`}>
                        <span className="pd-stock-dot"></span>
                        {inStock ? `In stock — ${stock} available` : 'Out of stock'}
                    </div>

                    <div className="pd-description">
                        <h3>About this product</h3>
                        <p>
                            {product.description || 'Explore this product and enjoy shopping at PradeepStore.'}
                        </p>
                    </div>

                    {/* Quantity */}
                    {inStock && (
                        <div className="pd-quantity-section">
                            <span className="pd-quantity-label">Quantity</span>
                            <div className="pd-quantity-control">
                                <button
                                    type="button"
                                    onClick={() => setQty(q => Math.max(1, q - 1))}
                                    disabled={qty <= 1}
                                    aria-label="Decrease quantity"
                                >−</button>

                                <span>{qty}</span>

                                <button
                                    type="button"
                                    onClick={() => setQty(q => Math.min(stock, q + 1))}
                                    disabled={qty >= stock}
                                    aria-label="Increase quantity"
                                >+</button>
                            </div>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="pd-actions">
                        <button
                            type="button"
                            className="pd-add-cart"
                            disabled={!inStock}
                            onClick={handleAddToCart}
                        >
                            <span>🛒</span>
                            Add to Cart
                        </button>

                        <Link
                            to={`/product/${product.id}/checkout/?quantity=${qty}`}
                            className={`pd-buy-now ${!inStock ? 'disabled' : ''}`}
                            onClick={e => !inStock && e.preventDefault()}
                        >
                            Buy Now
                        </Link>
                    </div>

                    {addedToCart && (
                        <div className="pd-cart-success">
                            ✓ {qty} item(s) added to your cart successfully.
                            <Link to="/cart/"> View Cart</Link>
                        </div>
                    )}

                    <button
                        type="button"
                        className={`pd-wishlist ${isWishlisted ? 'active' : ''}`}
                        onClick={handleWishlistToggle}
                    >
                        {isWishlisted ? '♥ Added to Wishlist' : '♡ Add to Wishlist'}
                    </button>

                    {/* Trust information */}
                    <div className="pd-trust">
                        <div className="pd-trust-item">
                            <span>🛡️</span>
                            <div>
                                <strong>Secure Payment</strong>
                                <small>Safe checkout</small>
                            </div>
                        </div>

                        <div className="pd-trust-item">
                            <span>📦</span>
                            <div>
                                <strong>Reliable Delivery</strong>
                                <small>Delivery service</small>
                            </div>
                        </div>

                        <div className="pd-trust-item">
                            <span>↩️</span>
                            <div>
                                <strong>Customer Support</strong>
                                <small>We're here to help</small>
                            </div>
                        </div>
                    </div>

                    {/* Admin buttons */}
                    {(canManageProducts(userInfo) || canDeleteProducts(userInfo)) && (
                        <div className="pd-admin-actions">
                            {canManageProducts(userInfo) && (
                                <button
                                    type="button"
                                    className="pd-admin-edit"
                                    onClick={() => history.push(`/product-update/${product.id}/`)}
                                >
                                    Edit Product
                                </button>
                            )}

                            {canDeleteProducts(userInfo) && (
                                <button
                                    type="button"
                                    className="pd-admin-delete"
                                    onClick={() => setShowDelete(true)}
                                >
                                    Delete Product
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Product information section */}
            <section className="pd-details-bottom">
                <div className="pd-details-heading">
                    <h2>Product Information</h2>
                    <p>Everything you need to know about this product.</p>
                </div>

                <div className="pd-detail-card">
                    <h3>Description</h3>
                    <p>{product.description || 'No additional description available.'}</p>

                    <div className="pd-spec-row">
                        <span>Product Name</span>
                        <strong>{product.name}</strong>
                    </div>

                    <div className="pd-spec-row">
                        <span>Price</span>
                        <strong>₹{price.toLocaleString('en-IN')}</strong>
                    </div>

                    <div className="pd-spec-row">
                        <span>Availability</span>
                        <strong>{inStock ? 'In Stock' : 'Out of Stock'}</strong>
                    </div>
                </div>
    </section>

    {/* Delete confirmation modal */}
    <Modal show={showDelete} onHide={() => setShowDelete(false)} centered>
        <Modal.Header closeButton>
            <Modal.Title>Delete Product</Modal.Title>
        </Modal.Header>

        <Modal.Body>
            Are you sure you want to delete <strong>{product.name}</strong>?
        </Modal.Body>

        <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowDelete(false)}>
                Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
                Confirm Delete
            </Button>
        </Modal.Footer>
    </Modal>
</div>
    )
}

export default ProductDetailsPage
