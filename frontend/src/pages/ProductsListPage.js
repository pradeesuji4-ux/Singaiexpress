import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { getProductsList, getStandardProductsList } from '../actions/productActions'
import { getWishlist } from '../actions/wishlistActions'
import Product from '../components/Product'
import Message from '../components/Message'
import { Spinner } from 'react-bootstrap'
import { useHistory } from 'react-router-dom'
import { CREATE_PRODUCT_RESET } from '../constants'
import { getStoreStatus } from '../utils/storeTiming'
import './ProductsListPage.css'

function ProductsListPage() {
    const history = useHistory()
    const dispatch = useDispatch()
    const userInfo = useSelector(state => state.userLoginReducer?.userInfo)

    const queryParams = new URLSearchParams(history.location.search)
    const searchTerm = queryParams.get('keyword') || ''
    const [standardSearch, setStandardSearch] = useState(searchTerm)
    const [debouncedSearch, setDebouncedSearch] = useState(searchTerm)
    const [standardSort, setStandardSort] = useState('recommended')
    const [minPrice, setMinPrice] = useState('')
    const [maxPrice, setMaxPrice] = useState('')
    const [inStockOnly, setInStockOnly] = useState(false)
    const [currentPage, setCurrentPage] = useState(1)
    const productsPerPage = 8
    const businessType = queryParams.get('business') || 'standard'
    const activeSearchTerm = businessType === 'standard' ? standardSearch : searchTerm

    const storeConfig = {
        standard: {
            name: 'ShopVerse Marketplace',
            heading: 'Discover something special',
            description: 'Explore electronics, fashion, home appliances and rentals 24/7.',
            icon: '🛍️',
            bannerBg: 'linear-gradient(135deg, #312e81 0%, #4f46e5 60%, #0284c7 100%)'
        },
        daily_needs: {
            name: 'SingaiExpress Daily Needs',
            heading: 'Your daily essentials',
            description: 'Fresh milk, eggs, bread and groceries delivered fast (8:00 AM – 8:00 PM).',
            icon: '🛒',
            bannerBg: 'linear-gradient(135deg, #064e3b 0%, #059669 60%, #10b981 100%)'
        },
        nightbite: {
            name: 'NightBite Cravings',
            heading: 'Your cravings, our bites',
            description: 'Hot burgers, sandwiches, snacks, shakes and desserts (4:00 PM – 10:00 PM).',
            icon: '🍔',
            bannerBg: 'linear-gradient(135deg, #881337 0%, #e11d48 60%, #f97316 100%)'
        }
    }

    const currentStore = storeConfig[businessType] || storeConfig.standard
    const liveStoreStatus = getStoreStatus(businessType, userInfo)

    const [activeCategory, setActiveCategory] = useState('all')
    const [storeCategories, setStoreCategories] = useState([])

    // Load categories belonging to the selected store
    useEffect(() => {
        let isMounted = true

        setActiveCategory('all')
        setStoreCategories([])

        axios.get(`/api/categories/?business_type=${encodeURIComponent(businessType)}`)
            .then(({ data }) => {
                if (isMounted && Array.isArray(data)) {
                    setStoreCategories(data)
                }
            })
            .catch(error => {
                console.error('Failed to load store categories:', error)
                if (isMounted) {
                    setStoreCategories([])
                }
            })

        return () => {
            isMounted = false
        }
    }, [businessType])

    const productsListReducer = useSelector(state => state.productsListReducer)
    const {
        loading,
        error,
        products = [],
        standardLoading = false,
        standardError = "",
        standardProducts = [],
        standardCount = 0,
        standardNext = null,
        standardPrevious = null
    } = productsListReducer || {}

    const isStandardStore = businessType === 'standard'
    const pageLoading = isStandardStore ? standardLoading : loading
    const pageError = isStandardStore ? standardError : error

    // Wait 400ms after typing before requesting ShopVerse Marketplace search.
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(standardSearch)
        }, 400)

        return () => clearTimeout(timer)
    }, [standardSearch])

    useEffect(() => {
        dispatch({ type: 'CART_SET_STORE', payload: businessType })
        dispatch({ type: CREATE_PRODUCT_RESET })
    }, [dispatch, businessType])

    // ShopVerse Marketplace uses backend-driven filtering and pagination.
    useEffect(() => {
        if (businessType !== 'standard') {
            dispatch(getProductsList(businessType))
        }
    }, [dispatch, businessType])

    useEffect(() => {
        if (businessType !== 'standard') return
        if (standardSearch !== debouncedSearch) return

        const sortMap = {
            recommended: '-created_at',
            'price-low': 'price',
            'price-high': '-price',
            name: 'name',
            stock: '-stock'
        }

        dispatch(getStandardProductsList({
            page: currentPage,
            search: debouncedSearch.trim(),
            category: activeCategory,
            min_price: minPrice,
            max_price: maxPrice,
            in_stock: inStockOnly,
            sort: sortMap[standardSort] || '-created_at'
        }))
    }, [
        dispatch,
        businessType,
        currentPage,
        debouncedSearch,
        activeCategory,
        minPrice,
        maxPrice,
        inStockOnly,
        standardSort,
        standardSearch
    ])

    useEffect(() => {
        if (userInfo?.token) {
            dispatch(getWishlist())
        }
    }, [dispatch, userInfo?.token])

    // Dynamic categories from database
    const categoryIcons = {
        men: '👔',
        women: '👗',
        'home-appliances': '🏠',
        electronics: '📱',
        'daily-products': '🛒',
        'rental-items': '🔄',
        groceries: '🥬',
        fruits: '🍎',
        vegetables: '🥦',
        snacks: '🍿',
        beverages: '🥤',
        bakery: '🍞',
        milk: '🥛',
        meat: '🍗',
        seafood: '🐟',
        burgers: '🍔',
        sandwiches: '🥪',
        pizza: '🍕',
        fries: '🍟',
        drinks: '🥤',
        desserts: '🍰',
        shakes: '🥛',
    }

    const categories = [
        { name: 'All', slug: 'all', icon: '🛍️' },
        ...storeCategories.map(category => ({
            ...category,
            icon: categoryIcons[category.slug] || '📦',
        })),
    ]

    const filteredProducts = isStandardStore
        ? (Array.isArray(standardProducts) ? standardProducts : [])
        : (Array.isArray(products) ? products : []).filter(product => {
            const searchableText = [
                product.name,
                product.description,
                product.category_name,
                product.sku
            ].filter(Boolean).join(' ').toLowerCase()

            const price = Number(product.price || 0)
            const stock = Number(product.stock || 0)

            return (
                searchableText.includes(activeSearchTerm.toLowerCase()) &&
                (activeCategory === 'all' || product.category_slug === activeCategory) &&
                (minPrice === '' || price >= Number(minPrice)) &&
                (maxPrice === '' || price <= Number(maxPrice)) &&
                (!inStockOnly || stock > 0)
            )
        })

    const visibleProducts = isStandardStore
        ? filteredProducts
        : [...filteredProducts].sort((a, b) => {
            if (standardSort === 'recommended') return 0
            if (standardSort === 'price-low') return Number(a.price) - Number(b.price)
            if (standardSort === 'price-high') return Number(b.price) - Number(a.price)
            if (standardSort === 'name') return (a.name || '').localeCompare(b.name || '')
            if (standardSort === 'stock') return Number(b.stock || 0) - Number(a.stock || 0)
            return 0
        })

    const totalProductCount = isStandardStore ? standardCount : visibleProducts.length
    const totalPages = Math.max(1, Math.ceil(totalProductCount / productsPerPage))
    const paginatedProducts = isStandardStore
        ? visibleProducts
        : visibleProducts.slice(
            (currentPage - 1) * productsPerPage,
            currentPage * productsPerPage
        )

    useEffect(() => {
        if (currentPage > totalPages) setCurrentPage(totalPages)
    }, [currentPage, totalPages])

    return (
        <div className="shop-home">

            {/* OFFERS BAR */}
            <section className="shop-offers-bar">
                <div className="shop-offers-content">
                    <span className="shop-offers-kicker">{currentStore.name.toUpperCase()}</span>
                    <h2>{currentStore.heading} ✨</h2>
                    <p>{currentStore.description}</p>
                    <button
                        className="shop-offers-button"
                        onClick={() => {
                            setActiveCategory('all')
                            setCurrentPage(1)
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

            {businessType === 'standard' && (
                <section className="standard-discovery-bar">
                    <div className="standard-search-box">
                        <span aria-hidden="true">⌕</span>
                        <input
                            type="search"
                            value={standardSearch}
                            onChange={(e) => { setStandardSearch(e.target.value); setCurrentPage(1) }}
                            placeholder="Search products, brands and more..."
                            aria-label="Search ShopVerse Marketplace products"
                        />
                        {standardSearch && (
                            <button type="button" onClick={() => { setStandardSearch(''); setCurrentPage(1) }}>
                                Clear
                            </button>
                        )}
                    </div>

                    <label className="standard-sort-control">
                        <span>Sort by</span>
                        <select
                            value={standardSort}
                            onChange={(e) => { setStandardSort(e.target.value); setCurrentPage(1) }}
                        >
                            <option value="recommended">Recommended</option>
                            <option value="price-low">Price: Low to High</option>
                            <option value="price-high">Price: High to Low</option>
                            <option value="name">Name: A to Z</option>
                            <option value="stock">Availability</option>
                        </select>
                    </label>
                </section>
            )}

            {/* CATEGORY SECTION */}
            <section className="shop-category-section">
                <div className="shop-section-heading">
                    <div>
                        <span className="shop-section-label">{currentStore.name.toUpperCase()}</span>
                        <h2>Shop by category</h2>
                        <p>Find what you're looking for</p>
                    </div>
                </div>

                <div className="shop-category-list">
                    {categories.map(category => (
                        <button
                            key={category.name}
                            className={`shop-category-item ${activeCategory === category.slug ? 'active' : ''}`}
                            onClick={() => { setActiveCategory(category.slug); setCurrentPage(1) }}
                        >
                            <span className="shop-category-icon">{category.icon}</span>
                            <span>{category.name}</span>
                        </button>
                    ))}
                </div>
            </section>

            {businessType === 'standard' && (
                <section className="standard-filter-panel">
                    <div className="standard-filter-title">
                        <strong>Filter Products</strong>
                        <button type="button" onClick={() => {
                            setMinPrice('')
                            setMaxPrice('')
                            setInStockOnly(false)
                            setActiveCategory('all')
                            setCurrentPage(1)
                        }}>
                            Clear filters
                        </button>
                    </div>

                    <div className="standard-filter-controls">
                        <label>
                            <span>Minimum price (₹)</span>
                            <input type="number" min="0" value={minPrice}
                                placeholder="Min" onChange={e => { setMinPrice(e.target.value); setCurrentPage(1) }} />
                        </label>

                        <label>
                            <span>Maximum price (₹)</span>
                            <input type="number" min="0" value={maxPrice}
                                placeholder="Max" onChange={e => { setMaxPrice(e.target.value); setCurrentPage(1) }} />
                        </label>

                        <label className="standard-stock-filter">
                            <input type="checkbox" checked={inStockOnly}
                                onChange={e => { setInStockOnly(e.target.checked); setCurrentPage(1) }} />
                            <span>In stock only</span>
                        </label>
                    </div>
                </section>
            )}

            {/* PRODUCTS */}
            <section className="shop-products-section" id="shop-products">
                <div className="shop-section-heading shop-products-heading">
                    <div>
                        <span className="shop-section-label">{currentStore.name.toUpperCase()}</span>
                        <h2>{activeSearchTerm ? 'Search Results' : activeCategory === 'all' ? `Explore ${currentStore.name}` : (categories.find(c => c.slug === activeCategory)?.name || activeCategory)}</h2>
                        <p>{currentStore.description}</p>
                    </div>

                    <div className="shop-store-actions">
                        <span className="shop-product-count">
                            {totalProductCount} products
                        </span>

                        <button
                            type="button"
                            className="shop-change-store-button"
                            onClick={() => history.push('/stores/')}
                        >
                            Change Store
                        </button>
                    </div>
                </div>

                {pageError && <Message variant="danger">{pageError}</Message>}

                {pageLoading && (
                    <div className="shop-loading">
                        <Spinner animation="border" />
                        <p>Finding products for you...</p>
                    </div>
                )}

                {!pageLoading && totalProductCount === 0 && (
                    <div className="shop-empty">
                        <span>🛍️</span>
                        <h3>No products found</h3>
                        <p>Try another category or search for something else.</p>
                        <button onClick={() => {
                            setActiveCategory('all')
                            history.push(`/home?business=${businessType}`)
                        }}>
                            View store products
                        </button>
                    </div>
                )}

                <div className="shop-product-grid">
                    {!pageLoading && paginatedProducts.map(product => (
                        <Product key={product.id} product={product} />
                    ))}
                </div>
                {businessType === 'standard' && !pageLoading && totalProductCount > 0 && (
                    <div className="standard-pagination">
                        <button type="button" disabled={!standardPrevious}
                            onClick={() => setCurrentPage(page => Math.max(1, page - 1))}>
                            ← Previous
                        </button>

                        <span>Page {currentPage} of {totalPages}</span>

                        <button type="button" disabled={!standardNext}
                            onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}>
                            Next →
                        </button>
                    </div>
                )}

            </section>

            

        </div>
    )
}

export default ProductsListPage
