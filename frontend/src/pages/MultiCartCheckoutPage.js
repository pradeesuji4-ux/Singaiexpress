import React, { useEffect, useState } from 'react'
import { Link, useHistory } from 'react-router-dom'
import { Container, Row, Col, Card, Image } from 'react-bootstrap'
import { useDispatch, useSelector } from 'react-redux'
import { checkTokenValidation } from '../actions/userActions'
import { clearCart } from '../actions/cartActions'
import UserAddressComponent from '../components/UserAddressComponent'
import StripePaymentComponent from '../components/StripePaymentComponent'


const money = (value) => Number(value || 0).toLocaleString('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 2
})


const MultiCartCheckoutPage = () => {
    const history = useHistory()
    const dispatch = useDispatch()
    const [selectedAddressId, setSelectedAddressId] = useState(null)
    const { userInfo } = useSelector(state => state.userLoginReducer)
    const cartItems = useSelector(state => state.cartReducer.cartItems || [])
    const totalQty = cartItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)
    const subtotal = cartItems.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0)

    useEffect(() => {
        if (!userInfo) {
            history.push('/login')
            return
        }
        dispatch(checkTokenValidation())
    }, [dispatch, history, userInfo])


    useEffect(() => {
        if (!userInfo && cartItems.length === 0) history.push('/cart/')
    }, [userInfo, cartItems.length, history])


    const onPaymentSuccess = (verified) => {
        dispatch(clearCart())
        history.push('/payment-status/', {
            detail: { name: `${totalQty} item(s) in your order`, price: subtotal },
            order_id: verified.order_id,
            amount: verified.amount || subtotal
        })
    }


    if (!cartItems.length) {
        return <Container className="py-5"><h3>Your cart is empty</h3><Link to="/">Continue shopping</Link></Container>
    }


    return (
        <Container className="my-4 mb-5">
            <Link to="/cart/">← Back to cart</Link>
            <h2 className="mt-3 mb-4">Checkout all items</h2>
            <Row>
                <Col lg={7}>
                    <Card className="mb-4">
                        <Card.Body>
                            <h4>Order summary ({totalQty} item(s))</h4>
                            {cartItems.map(item => (
                                <Row className="align-items-center border-bottom py-3" key={item.product}>
                                    <Col xs={3}><Image src={item.image} alt={item.name} fluid rounded /></Col>
                                    <Col xs={6}>
                                        <strong>{item.name}</strong>
                                        <div className="text-muted">Qty: {item.qty}</div>
                                        <small>{money(item.price)} each</small>
                                    </Col>
                                    <Col xs={3} className="text-right font-weight-bold">{money(Number(item.price) * Number(item.qty))}</Col>
                                </Row>
                            ))}
                            <div className="d-flex justify-content-between mt-3"><strong>Subtotal</strong><strong>{money(subtotal)}</strong></div>
                            <small className="text-muted">Delivery charges, if any, will be confirmed before launch.</small>
                        </Card.Body>
                    </Card>
                    <Card className="mb-4"><Card.Body>
                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h4 className="mb-0">Delivery address</h4><Link to="/all-addresses/">Add / edit</Link>
                        </div>
                        <UserAddressComponent handleAddressId={(id) => setSelectedAddressId(id || null)} />
                    </Card.Body></Card>
                </Col>
                <Col lg={5}>
                    <Card className="p-3">
                        <h4>Payment</h4>
                        <div className="d-flex justify-content-between py-2"><span>Items ({totalQty})</span><strong>{money(subtotal)}</strong></div>
                        <div className="d-flex justify-content-between border-top pt-2 mb-3"><strong>Total</strong><strong>{money(subtotal)}</strong></div>
                        <StripePaymentComponent
                            items={cartItems}
                            selectedAddressId={selectedAddressId}
                            onSuccess={onPaymentSuccess}
                        />
                    </Card>
                </Col>
            </Row>
        </Container>
    )
}


export default MultiCartCheckoutPage
