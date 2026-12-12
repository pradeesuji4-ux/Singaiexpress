import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Card, Container } from 'react-bootstrap'
import Message from './Message'

const PaymentStatus = () => {
    const location = useLocation()
    const detail = location.state?.detail
    const orderId = location.state?.order_id
    const amount = location.state?.amount

    if (!detail) {
        return (
            <Container className="mt-4">
                <Message variant="info">
                    Payment status is unavailable. Please check your orders.
                </Message>
                <Link to="/all-orders/">View Orders</Link>
            </Container>
        )
    }

    return (
        <Container className="mt-4">
            <h3 className="text-success">
                Payment Successful!
            </h3>

            <Card className="p-3 mt-3">
                <h5>Order placed successfully</h5>

                <p>
                    {detail.name}
                </p>

                <p className="text-success">
                    Amount Paid: ₹{amount || detail.price}
                </p>

                {orderId && (
                    <p>
                        Order ID: #{orderId}
                    </p>
                )}

                <div className="mt-2">
                    <Link to="/all-orders/" className="btn btn-primary">
                        Go to My Orders
                    </Link>
                </div>
            </Card>
        </Container>
    )
}

export default PaymentStatus
