import React, { useEffect, useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import axios from 'axios'
import { useHistory } from 'react-router-dom'
import { canManageCosts } from '../utils/permissions'

const formatMoney = (value) =>
    `₹${Number(value || 0).toFixed(2)}`

const NightBiteCostManagementPage = () => {
    const history = useHistory()

    const userLoginReducer = useSelector(state => state.userLoginReducer)
    const userInfo = userLoginReducer?.userInfo

    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')
    const [category, setCategory] = useState('all')
    const [savingId, setSavingId] = useState(null)
    const [successMessage, setSuccessMessage] = useState('')

    useEffect(() => {
        if (!userInfo) {
            history.replace('/login')
            return
        }

        if (!canManageCosts(userInfo)) {
            history.replace('/home')
            return
        }

        const fetchCosts = async () => {
            try {
                setLoading(true)
                setError('')

                const response = await axios.get('/api/admin/product-costs/?business_type=nightbite', {
                    headers: {
                        Authorization: `Bearer ${userInfo.token}`
                    }
                })

                const data = response.data
                const productList = Array.isArray(data.products)
                    ? data.products
                    : Array.isArray(data.results)
                        ? data.results
                        : Array.isArray(data)
                            ? data
                            : []

                setProducts(productList)
            } catch (err) {
                setError(
                    err.response?.data?.detail ||
                    err.response?.data?.message ||
                    err.message ||
                    'Failed to load product costs'
                )
            } finally {
                setLoading(false)
            }
        }

        fetchCosts()
    }, [userInfo, history])

    const categories = useMemo(() => {
        return [...new Set(products.map(p => p.category_name || p.category).filter(Boolean))]
    }, [products])

    const filteredProducts = useMemo(() => {
        return products.filter(product => {
            const matchesSearch =
                (product.name || '').toLowerCase().includes(search.toLowerCase()) ||
                (product.sku || '').toLowerCase().includes(search.toLowerCase())

            const productCategory = product.category_name || product.category
            const matchesCategory = category === 'all' || String(productCategory) === category

            return matchesSearch && matchesCategory
        })
    }, [products, search, category])

    const updateField = (id, field, value) => {
        setSuccessMessage('')
        setProducts(current =>
            current.map(product =>
                product.id === id
                    ? { ...product, [field]: value }
                    : product
            )
        )
    }

    const saveProduct = async (product) => {
        try {
            setSavingId(product.id)
            setError('')
            setSuccessMessage('')

            await axios.patch(
                `/api/admin/product-costs/${product.id}/`,
                {
                    cost_price: product.cost_price || 0,
                    packaging_cost: product.packaging_cost || 0,
                    other_cost: product.other_cost || 0
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${userInfo.token}`
                    }
                }
            )

            setSuccessMessage(`${product.name} cost saved successfully.`)
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                JSON.stringify(err.response?.data || err.message)
            )
        } finally {
            setSavingId(null)
        }
    }

    const totalProducts = products.length
    const configuredProducts = products.filter(p =>
        Number(p.cost_price || 0) > 0
    ).length

    const totalSellingValue = products.reduce(
        (total, p) => total + Number(p.price || 0),
        0
    )

    return (
        <div style={{
            maxWidth: 1200,
            margin: '30px auto',
            padding: 16,
            fontFamily: 'Arial, sans-serif'
        }}>
            <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12
            }}>
                <div>
                    <h2 style={{ marginBottom: 5 }}>NightBite Cost Management</h2>
                    <p style={{ color: '#64748b' }}>
                        Manage ingredient costs, packaging, expenses and product profit.
                    </p>
                </div>

                <button
                    onClick={() => history.push('/home')}
                    style={{
                        padding: '10px 16px',
                        border: '1px solid #cbd5e1',
                        borderRadius: 8,
                        background: '#fff',
                        cursor: 'pointer'
                    }}
                >
                    Back to Products
                </button>
            </div>

            {error && (
                <div style={{
                    background: '#fee2e2',
                    color: '#991b1b',
                    padding: 12,
                    borderRadius: 8,
                    marginBottom: 15,
                    overflowWrap: 'anywhere'
                }}>
                    {error}
                </div>
            )}

            {successMessage && (
                <div style={{
                    background: '#dcfce7',
                    color: '#166534',
                    padding: 12,
                    borderRadius: 8,
                    marginBottom: 15
                }}>
                    {successMessage}
                </div>
            )}

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: 12,
                margin: '20px 0'
            }}>
                <div style={{
                    background: '#eff6ff',
                    padding: 16,
                    borderRadius: 12
                }}>
                    <small>Total Products</small>
                    <h2>{totalProducts}</h2>
                </div>

                <div style={{
                    background: '#f0fdf4',
                    padding: 16,
                    borderRadius: 12
                }}>
                    <small>Cost Entered</small>
                    <h2>{configuredProducts} / {totalProducts}</h2>
                </div>

                <div style={{
                    background: '#f8fafc',
                    padding: 16,
                    borderRadius: 12
                }}>
                    <small>Total Selling Price</small>
                    <h2>{formatMoney(totalSellingValue)}</h2>
                </div>
            </div>

            <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                marginBottom: 20
            }}>
                <input
                    type="search"
                    placeholder="Search product name or SKU..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    style={{
                        flex: '1 1 220px',
                        padding: 12,
                        border: '1px solid #cbd5e1',
                        borderRadius: 8
                    }}
                />

                <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    style={{
                        flex: '1 1 180px',
                        padding: 12,
                        border: '1px solid #cbd5e1',
                        borderRadius: 8
                    }}
                >
                    <option value="all">All Categories</option>
                    {categories.map(item => (
                        <option key={String(item)} value={String(item)}>
                            {item}
                        </option>
                    ))}
                </select>
            </div>

            {loading ? (
                <p>Loading NightBite products...</p>
            ) : filteredProducts.length === 0 ? (
                <p>No products found.</p>
            ) : (
                <div style={{ display: 'grid', gap: 16 }}>
                    {filteredProducts.map(product => {
                        const ingredientCost = Number(product.cost_price || 0)
                        const packagingCost = Number(product.packaging_cost || 0)
                        const otherCost = Number(product.other_cost || 0)

                        const totalCost = ingredientCost + packagingCost + otherCost
                        const profit = Number(product.price || 0) - totalCost
                        const margin = Number(product.price || 0) > 0
                            ? (profit / Number(product.price)) * 100
                            : 0

                        return (
                            <div
                                key={product.id}
                                style={{
                                    border: '1px solid #e2e8f0',
                                    borderRadius: 14,
                                    padding: 16,
                                    background: '#ffffff',
                                    boxShadow: '0 2px 8px rgba(15,23,42,0.04)'
                                }}
                            >
                                <div style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    justifyContent: 'space-between',
                                    gap: 10,
                                    marginBottom: 12
                                }}>
                                    <div>
                                        <h4 style={{ margin: 0 }}>{product.name}</h4>
                                        <small style={{ color: '#64748b' }}>
                                            {product.category_name || product.category || 'Uncategorized'}
                                            {product.sku ? ` · ${product.sku}` : ''}
                                        </small>
                                    </div>

                                    <div style={{ textAlign: 'right' }}>
                                        <strong>Selling Price: {formatMoney(product.price)}</strong>
                                    </div>
                                </div>

                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                                    gap: 10
                                }}>
                                    <label>
                                        <small>Ingredient Cost (₹)</small>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={product.cost_price ?? 0}
                                            onChange={e => updateField(
                                                product.id,
                                                'cost_price',
                                                e.target.value
                                            )}
                                            style={inputStyle}
                                        />
                                    </label>

                                    <label>
                                        <small>Packaging Cost (₹)</small>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={product.packaging_cost ?? 0}
                                            onChange={e => updateField(
                                                product.id,
                                                'packaging_cost',
                                                e.target.value
                                            )}
                                            style={inputStyle}
                                        />
                                    </label>

                                    <label>
                                        <small>Other Cost (₹)</small>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={product.other_cost ?? 0}
                                            onChange={e => updateField(
                                                product.id,
                                                'other_cost',
                                                e.target.value
                                            )}
                                            style={inputStyle}
                                        />
                                    </label>
                                </div>

                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
                                    gap: 10,
                                    marginTop: 14,
                                    padding: 12,
                                    background: '#f8fafc',
                                    borderRadius: 10
                                }}>
                                    <div>
                                        <small>Total Cost</small>
                                        <strong style={{ display: 'block' }}>
                                            {formatMoney(totalCost)}
                                        </strong>
                                    </div>

                                    <div>
                                        <small>Profit</small>
                                        <strong style={{
                                            display: 'block',
                                            color: profit >= 0 ? '#15803d' : '#dc2626'
                                        }}>
                                            {formatMoney(profit)}
                                        </strong>
                                    </div>

                                    <div>
                                        <small>Profit Margin</small>
                                        <strong style={{ display: 'block' }}>
                                            {margin.toFixed(2)}%
                                        </strong>
                                    </div>
                                </div>

                                <button
                                    onClick={() => saveProduct(product)}
                                    disabled={savingId === product.id}
                                    style={{
                                        width: '100%',
                                        marginTop: 12,
                                        padding: 12,
                                        border: 'none',
                                        borderRadius: 8,
                                        background: savingId === product.id ? '#94a3b8' : '#2563eb',
                                        color: '#ffffff',
                                        fontWeight: 700,
                                        cursor: savingId === product.id ? 'wait' : 'pointer'
                                    }}
                                >
                                    {savingId === product.id ? 'Saving...' : 'Save Cost'}
                                </button>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

const inputStyle = {
    display: 'block',
    width: '100%',
    boxSizing: 'border-box',
    padding: 10,
    marginTop: 5,
    border: '1px solid #cbd5e1',
    borderRadius: 8,
    fontSize: 16
}

export default NightBiteCostManagementPage
