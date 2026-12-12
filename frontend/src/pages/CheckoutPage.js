import React, { useEffect, useState } from 'react'
import { Link, useHistory, useLocation } from 'react-router-dom'
import { Row, Col, Container, Image, Card, Spinner } from 'react-bootstrap'
import { useDispatch, useSelector } from 'react-redux'

import { getProductDetails } from '../actions/productActions'
import { checkTokenValidation, logout } from '../actions/userActions'
import UserAddressComponent from '../components/UserAddressComponent'
import StripePaymentComponent from '../components/StripePaymentComponent'
import Message from '../components/Message'

const CheckoutPage = ({ match }) => {
    const history = useHistory()
    const location = useLocation()
    const dispatch = useDispatch()

    const quantityParam = new URLSearchParams(location.search).get('quantity')
    const checkoutQuantity = quantityParam === null ? 1 : Number(quantityParam)
    const validCheckoutQuantity =
        Number.isInteger(checkoutQuantity) &&
        checkoutQuantity >= 1 &&
        checkoutQuantity <= 20

    const [selectedAddressId, setSelectedAddressId] = useState(null)

    const { userInfo } = useSelector(
        state => state.userLoginReducer
    )

    const productDetailsReducer = useSelector(
        state => state.productDetailsReducer
    )

    const { loading, error, product } = productDetailsReducer

    const tokenValidationReducer = useSelector(
        state => state.checkTokenValidationReducer
    )

    const { error: tokenError } = tokenValidationReducer

    useEffect(() => {
        if (!userInfo) {
            history.push('/login')
            return
        }

        dispatch(checkTokenValidation())
        dispatch(getProductDetails(match.params.id))
    }, [dispatch, match.params.id, history, userInfo])

    useEffect(() => {
        if (userInfo && tokenError === 'Request failed with status code 401') {
            alert('Session expired. Please login again.')
            dispatch(logout())
            history.push('/login')
        }
    }, [tokenError, dispatch, history, userInfo])

    const handleAddressId = (id) => {
        setSelectedAddressId(id || null)
    }

    const handlePaymentSuccess = (verified) => {
        history.push('/payment-status/', {
            detail: {
                name: product.name,
                price: product.price
            },
            order_id: verified.order_id,
            amount: verified.amount || lineTotal
        })
    }

    if (loading) {
        return (
            <Container className="mt-4">
                <h5>Loading checkout...</h5>
                <Spinner animation="border" />
            </Container>
        )
    }

    if (error) {
        return (
            <Container className="mt-4">
                <Message variant="danger">{error}</Message>
                <Link to="/">Back to Home</Link>
            </Container>
        )
    }

    if (!product || !userInfo) {
        return null
    }

    if (!validCheckoutQuantity) {
        return (
            <Container className="mt-4">
                <Message variant="danger">
                    Invalid quantity. Please select a valid quantity.
                </Message>
                <Link to={`/product/${product.id}/`}>Back to Product</Link>
            </Container>
        )
    }

    if (Number(product.stock || 0) < checkoutQuantity) {
        return (
            <Container className="mt-4">
                <Message variant="danger">
                    Only {product.stock} item(s) are available.
                </Message>
                <Link to={`/product/${product.id}/`}>Back to Product</Link>
            </Container>
        )
    }

    const lineTotal = Number(product.price || 0) * checkoutQuantity

    return (
        <Container className="mt-4 mb-5">
            <Row>
                <Col md={6}>
                    <h3>Checkout Summary</h3>

                    <Card className="mb-4">
                        <Card.Body>
                            <Row>
                                <Col xs={5}>
                                    <Image
                                        src={product.image}
                                        alt={product.name}
                                        fluid
                                    />
                                </Col>

                                <Col xs={7}>
                                    <h5 className="text-capitalize">
                                        {product.name}
                                    </h5>

                                    <h5 className="text-success">
                                        ₹{Number(product.price).toFixed(2)}
                                    </h5>
                                    <p>Quantity: {checkoutQuantity}</p>
                                    <h5>Total: ₹{lineTotal.toFixed(2)}</h5>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    <div className="d-flex align-items-center mb-2">
                        <h3>Delivery Address</h3>

                        <Link
                            className="ml-2"
                            to="/all-addresses/"
                        >
                            Edit / Add Address
                        </Link>
                    </div>

                    <UserAddressComponent
                        handleAddressId={handleAddressId}
                    />
                </Col>

                <Col md={6}>
                    <h3>Secure Payment</h3>

                    <Card className="p-3">
                        <StripePaymentComponent
                            product={product}
                            selectedAddressId={selectedAddressId}
                            quantity={checkoutQuantity}
                            onSuccess={handlePaymentSuccess}
                        />
                    </Card>
                </Col>
            </Row>
        </Container>
    )
}

export default CheckoutPage
