import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'
import { useHistory } from 'react-router-dom'
import Message from '../components/Message'
import { canManageProducts } from '../utils/permissions'
import { compressImageFile } from '../utils/imageCompress'

const ProductCreatePage = () => {
    const history = useHistory()
    const { userInfo } = useSelector(state => state.userLoginReducer || {})

    const [name, setName] = useState("")
    const [description, setDescription] = useState("")
    const [price, setPrice] = useState("")
    const [stock, setStock] = useState("10")
    const [imageFile, setImageFile] = useState(null)
    const [preview, setPreview] = useState("")
    const [businessType, setBusinessType] = useState("standard")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    const apiBase = process.env.REACT_APP_API_URL || `https://${['singaiexpress', 'onrender', 'com'].join('.')}`
    const getTok = () => userInfo?.token || (() => { try { return JSON.parse(localStorage.getItem('userInfo') || '{}')?.token || '' } catch { return '' } })()

    useEffect(() => {
        if (!userInfo) { history.replace("/login"); return }
        if (!canManageProducts(userInfo)) { history.replace("/home"); return }
    }, [userInfo, history])

    const handleImageChange = async (e) => {
        const rawFile = e.target.files[0]
        if (rawFile) {
            const { file, dataUrl } = await compressImageFile(rawFile, 800, 0.82)
            setImageFile(file)
            setPreview(dataUrl || URL.createObjectURL(rawFile))
        }
    }

    const onSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError("")
        try {
            const form_data = new FormData()
            form_data.append('name', name)
            form_data.append('description', description)
            form_data.append('price', price)
            form_data.append('business_type', businessType)
            form_data.append('stock', Number(stock))
            if (imageFile) form_data.append('image', imageFile)
            if (preview && preview.startsWith('data:image')) {
                form_data.append('image_data', preview)
            }

            const res = await axios.post(`${apiBase}/api/product-create/`, form_data, {
                headers: {
                    Authorization: `Bearer ${getTok()}`,
                    'Content-Type': 'multipart/form-data',
                },
            })
            const newId = res.data?.product?.id || res.data?.id
            alert("Product & Photo uploaded successfully!")
            history.push(newId ? `/product/${newId}/` : `/home?business=${businessType}`)
        } catch (err) {
            const d = err.response?.data
            setError(d?.detail || d?.errors?.image?.[0] || d?.errors?.name?.[0] || "Failed to upload product.")
        } finally {
            setLoading(false)
        }
    }

    const inputStyle = {
        width: '100%', padding: '12px 14px', borderRadius: 12,
        background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(148, 163, 184, 0.25)',
        color: '#f8fafc', fontSize: 15, outline: 'none', marginTop: 6
    }

    return (
        <div style={{ minHeight: '100vh', background: '#0b0f19', color: '#f8fafc', padding: '20px 16px 90px' }}>
            <div style={{ maxWidth: 520, margin: '0 auto', background: 'rgba(30, 41, 59, 0.65)', backdropFilter: 'blur(12px)', borderRadius: 20, padding: 24, border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>
                <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 4, background: 'linear-gradient(90deg, #818cf8, #c084fc)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                    + Add New Product
                </h2>
                <p style={{ fontSize: 13, color: '#94a3b8', marginBottom: 20 }}>Auto-compressed photo upload for fast live display</p>

                {error && <Message variant='danger'>{error}</Message>}

                <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div>
                        <label style={{ fontSize: 13, fontWeight: 600, color: '#cbd5e1' }}>Product Photo *</label>
                        <div style={{ marginTop: 8, border: '2px dashed rgba(99, 102, 241, 0.5)', borderRadius: 14, padding: 16, textAlign: 'center', background: 'rgba(15, 23, 42, 0.5)' }}>
                            {preview ? (
                                <img src={preview} alt="Preview" style={{ width: '100%', maxHeight: 200, objectFit: 'contain', borderRadius: 10, marginBottom: 10 }} />
                            ) : (
                                <div style={{ color: '#94a3b8', fontSize: 13, padding: '16px 0' }}>Tap below to choose product image</div>
                            )}
                            <input required type="file" accept="image/*" onChange={handleImageChange} style={{ color: '#cbd5e1', fontSize: 13, width: '100%' }} />
                        </div>
                    </div>

                    <div>
                        <label style={{ fontSize: 13, fontWeight: 600, color: '#cbd5e1' }}>Product Name *</label>
                        <input required type="text" value={name} placeholder="e.g. Wireless Headphones" onChange={(e) => setName(e.target.value)} style={inputStyle} />
                    </div>

                    <div>
                        <label style={{ fontSize: 13, fontWeight: 600, color: '#cbd5e1' }}>Description *</label>
                        <textarea required rows={3} value={description} placeholder="Enter product details..." onChange={(e) => setDescription(e.target.value)} style={inputStyle} />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div>
                            <label style={{ fontSize: 13, fontWeight: 600, color: '#cbd5e1' }}>Price (₹) *</label>
                            <input required type="number" step="0.01" min="1" value={price} placeholder="1999" onChange={(e) => setPrice(e.target.value)} style={inputStyle} />
                        </div>
                        <div>
                            <label style={{ fontSize: 13, fontWeight: 600, color: '#cbd5e1' }}>Stock Qty *</label>
                            <input required type="number" min="0" value={stock} placeholder="10" onChange={(e) => setStock(e.target.value)} style={inputStyle} />
                        </div>
                    </div>

                    <div>
                        <label style={{ fontSize: 13, fontWeight: 600, color: '#cbd5e1' }}>Select Store *</label>
                        <select value={businessType} onChange={(e) => setBusinessType(e.target.value)} style={inputStyle}>
                            <option value="standard">ShopVerse Marketplace (2 Days Delivery)</option>
                            <option value="daily_needs">SingaiExpress Daily Needs (1 Hr Delivery)</option>
                            <option value="nightbite">NightBite Cravings (1 Hr Delivery)</option>
                        </select>
                    </div>

                    <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                        <button type="submit" disabled={loading} style={{ flex: 1, padding: '13px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', color: '#fff', fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>
                            {loading ? 'Uploading Photo...' : 'Save & Publish Product'}
                        </button>
                        <button type="button" onClick={() => history.push("/home")} style={{ padding: '13px 18px', borderRadius: 12, border: '1px solid rgba(148,163,184,0.3)', background: 'transparent', color: '#cbd5e1', fontWeight: 600, cursor: 'pointer' }}>
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default ProductCreatePage
