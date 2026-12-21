import React, { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Form, Button } from 'react-bootstrap'
import { createProduct } from '../actions/productActions'
import { useHistory } from 'react-router'
import { checkTokenValidation, logout } from '../actions/userActions'
import { CREATE_PRODUCT_RESET } from '../constants'
import Message from '../components/Message';
import { canManageProducts } from '../utils/permissions'


const ProductCreatePage = () => {

    let history = useHistory()
    const dispatch = useDispatch()

    const [name, setName] = useState("")
    const [description, setDescription] = useState("")
    const [price, setPrice] = useState("")
    const [stock, setStock] = useState("0")
    const [image, setImage] = useState(null)
    const [imageUrl, setImageUrl] = useState('')
    const [businessType, setBusinessType] = useState("standard")

    // login reducer
    const userLoginReducer = useSelector(state => state.userLoginReducer)
    const { userInfo } = userLoginReducer

    // create product reducer
    const createProductReducer = useSelector(state => state.createProductReducer)
    const { product, success: productCreationSuccess, error: productCreationError } = createProductReducer

    // check token validation reducer
    const checkTokenValidationReducer = useSelector(state => state.checkTokenValidationReducer)
    const { error: tokenError } = checkTokenValidationReducer

    useEffect(() => {
        if (!userInfo) {
            history.replace("/login")
            return
        }

        if (!canManageProducts(userInfo)) {
            history.replace("/home")
            return
        }

        dispatch(checkTokenValidation())
    }, [dispatch, userInfo, history])

    const onSubmit = (e) => {
        e.preventDefault()

        let form_data = new FormData()
        form_data.append('name', name)
        form_data.append('description', description)
        form_data.append('price', price)
        form_data.append('business_type', businessType)
        form_data.append('stock', Number(stock))
        form_data.append('image', image)

        dispatch(createProduct(form_data))
    }

    if (productCreationSuccess) {
        alert("Product successfully created.")
        history.push(`/product/${product.product.id}/`)
        dispatch({
            type: CREATE_PRODUCT_RESET
        })
    }

    if (userInfo && tokenError === "Request failed with status code 401") {
        alert("Session expired, please login again.")
        dispatch(logout())
        history.push("/login")
        window.location.reload()
    }

    return (
        <div>
            {productCreationError && <Message variant='danger'>{typeof productCreationError === 'string'
                    ? productCreationError
                    : (productCreationError.image?.[0] ||
                       productCreationError.detail ||
                       productCreationError.name?.[0] ||
                       productCreationError.price?.[0] ||
                       'Product creation failed.')}</Message>}
            <span
                className="d-flex justify-content-center text-info"
                >
                <em>New Product</em>
            </span>
            <Form onSubmit={onSubmit}>

                <Form.Group controlId='name'>
                    <Form.Label>
                        <b>
                            Product Name
                        </b>
                    </Form.Label>
                    <Form.Control
                        required
                        autoFocus={true}
                        type="text"
                        value={name}
                        placeholder="product name"
                        onChange={(e) => setName(e.target.value)}
                    >
                    </Form.Control>
                </Form.Group>

                <Form.Group controlId='description'>
                    <Form.Label>
                        <b>
                            Product Description
                        </b>
                    </Form.Label>
                    <Form.Control
                        required
                        type="text"
                        value={description}
                        placeholder="product description"
                        onChange={(e) => setDescription(e.target.value)}
                    >
                    </Form.Control>
                </Form.Group>

                <Form.Group controlId='price'>
                    <Form.Label>
                        <b>
                            Price
                        </b>
                    </Form.Label>
                    <Form.Control
                        required
                        type="text"
                        pattern="[0-9]+(\.[0-9]{1,2})?%?"
                        value={price}
                        placeholder="199.99"
                        step="0.01"
                        maxLength="8"
                        onChange={(e) => setPrice(e.target.value)}
                    >
                    </Form.Control>
                </Form.Group>

                {/* Business Type */}
                <Form.Group controlId='businessTypeDropdown'>
                    <Form.Label>
                        <b>Business</b>
                    </Form.Label>
                    <Form.Control
                        as="select"
                        required
                        value={businessType}
                        onChange={(e) => setBusinessType(e.target.value)}
                    >
                        <option value="standard">Standard Store (24 Hours)</option>
                        <option value="daily_needs">Daily Needs Express (10 AM - 8 PM)</option>
                        <option value="nightbite">NightBite (5 PM - 10 PM)</option>
                    </Form.Control>
                </Form.Group>

                <Form.Group controlId='stock'>
                    <Form.Label>
                        <b>Stock Quantity</b>
                    </Form.Label>
                    <Form.Control
                        required
                        type="number"
                        min="0"
                        step="1"
                        value={stock}
                        placeholder="Enter stock quantity"
                        onChange={(e) => setStock(e.target.value)}
                    />
                </Form.Group>

                <Form.Group controlId='image'>
                    <Form.Label>
                        <b>
                            Product Image
                        </b>
                    </Form.Label>
                    <Form.Control
                        required
                        type="file"
                        onChange={(e) => setImage(e.target.files[0])} />
                    <input type="url" className="form-control mt-2" placeholder="Or paste permanent Image URL (https://...)" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)}
                    >
                    </Form.Control>
                </Form.Group>

                <Button
                    type="submit"
                    variant='success'
                    className="btn-sm button-focus-css"
                >
                    Save Product
                </Button>
                <Button
                    type="button"
                    variant='primary'
                    className="btn-sm ml-2 button-focus-css"
                    onClick={() => history.push("/")}
                >
                    Cancel
                </Button>
            </Form>
        </div>
    )
}

export default ProductCreatePage
