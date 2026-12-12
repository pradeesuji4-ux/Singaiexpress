import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { getProductsList } from '../actions/productActions'
import { getWishlist } from '../actions/wishlistActions'
import Product from '../components/Product'
import FloatingMenu from '../components/FloatingMenu'
import Message from '../components/Message'
import { Spinner } from 'react-bootstrap'
import { useHistory } from 'react-router-dom'
import { CREATE_PRODUCT_RESET } from '../constants'
import './ProductsListPage.css'

function ProductsListPage() {
    const history = useHistory()
    const dispatch = useDispatch()
    const userInfo = useSelector(state => state.userLoginReducer?.userInfo)

    const searchTerm = new URLSearchParams(history.location.search).get('keyword') || ''
    const [activeCategory, setActiveCategory] = useState('all')

    const productsListReducer = useSelector(state => state.productsListReducer)
    const { loading, error, products = [] } = productsListReducer || {}

    useEffect(() => {
        dispatch(getProductsList())
        dispatch({ type: CREATE_PRODUCT_RESET })
    }, [dispatch])

    useEffect(() => {
        if (userInfo?.token) {
            dispatch(getWishlist())
        }
    }, [dispatch, userInfo?.token])

    const categories = [
        { name: 'All', slug: 'all', icon: '🛍️' },
        { name: 'Men', slug: 'men', icon: '👔' },
        { name: 'Women', slug: 'women', icon: '👗' },
        { name: 'Home Appliances', slug: 'home-appliances', icon: '🏠' },
        { name: 'Electronics', slug: 'electronics', icon: '📱' },
        { name: 'Daily Products', slug: 'daily-products', icon: '🛒' },
        { name: 'Rental Items', slug: 'rental-items', icon: '🔄' },
    ]

    const filteredProducts = (Array.isArray(products) ? products : []).filter(product => {
        const matchesSearch = (product.name || '')
            .toLowerCase()
            .includes(searchTerm.toLowerCase())

        const matchesCategory =
            activeCategory === 'all' ||
            product.category_slug === activeCategory

        return matchesSearch && matchesCategory
    })

    return (
        <div className="shop-home">

            {/* OFFERS BAR */}
            <section className="shop-offers-bar">
                <div className="shop-offers-content">
                    <span className="shop-offers-kicker">SPECIAL COLLECTION</span>
                    <h2>Discover something special ✨</h2>
                    <p>Explore exciting products and find your next favourite.</p>
                    <button
                        className="shop-offers-button"
                        onClick={() => {
                            setActiveCategory('all')
                            document.getElementById('shop-products')?.scrollIntoView({ behavior: 'smooth' })
                        }}
                    >
                        Explore Products <span>→</span>
                    </button>
                </div>
                <div className="shop-offers-art" aria-hidden="true">
                    <span className="shop-offers-circle"></span>
                    <span className="shop-offers-emoji">🛍️</span>
                    <span className="shop-offers-spark">✦</span>
                </div>
            </section>

            {/* CATEGORY SECTION */}
            <section className="shop-category-section">
                <div className="shop-section-heading">
                    <div>
                        <span className="shop-section-label">EXPLORE OUR STORE</span>
                        <h2>Shop by category</h2>
                        <p>Find what you're looking for</p>
                    </div>
                </div>

                <div className="shop-category-list">
                    {categories.map(category => (
                        <button
                            key={category.name}
                            className={`shop-category-item ${activeCategory === category.name ? 'active' : ''}`}
                            onClick={() => setActiveCategory(category.slug)}
                        >
                            <span className="shop-category-icon">{category.icon}</span>
                            <span>{category.name}</span>
                        </button>
                    ))}
                </div>
            </section>

            {/* PRODUCTS */}
            <section className="shop-products-section" id="shop-products">
                <div className="shop-section-heading shop-products-heading">
                    <div>
                        <span className="shop-section-label">HANDPICKED FOR YOU</span>
                        <h2>{searchTerm ? 'Search Results' : activeCategory === 'all' ? 'Explore Products' : (categories.find(c => c.slug === activeCategory)?.name || activeCategory)}</h2>
                        <p>Discover products you'll love</p>
                    </div>

                    <span className="shop-product-count">
                        {filteredProducts.length} products
                    </span>
                </div>

                {error && <Message variant="danger">{error}</Message>}

                {loading && (
                    <div className="shop-loading">
                        <Spinner animation="border" />
                        <p>Finding products for you...</p>
                    </div>
                )}

                {!loading && filteredProducts.length === 0 && (
                    <div className="shop-empty">
                        <span>🛍️</span>
                        <h3>No products found</h3>
                        <p>Try another category or search for something else.</p>
                        <button onClick={() => {
                            setActiveCategory('all')
                            history.push('/home')
                        }}>
                            View all products
                        </button>
                    </div>
                )}

                <div className="shop-product-grid">
                    {!loading && filteredProducts.map(product => (
                        <Product key={product.id} product={product} />
                    ))}
                </div>
            </section>

            

        <FloatingMenu />
        </div>
    )
}

export default ProductsListPage
