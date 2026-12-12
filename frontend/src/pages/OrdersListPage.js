import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { checkTokenValidation, getAllOrders, getMyOrders, logout } from '../actions/userActions'
import { useHistory } from 'react-router-dom'
import { Table, Spinner } from 'react-bootstrap'
import { dateCheck } from '../components/GetDate'
import { changeDeliveryStatus } from '../actions/productActions'
import { CHANGE_DELIVERY_STATUS_RESET } from '../constants'
import SearchBarForOrdersPage from '../components/SearchBarForOrdersPage'
import Message from '../components/Message'


function OrdersListPage() {

    let history = useHistory()
    const dispatch = useDispatch()
    const placeholderValue = "Search orders by Order Name, Address or by Ordered Item"

    const todays_date = dateCheck(new Date().toISOString().slice(0, 10))

    const [currentDateInfo] = useState(todays_date)
    const [idOfchangeDeliveryStatus, setIdOfchangeDeliveryStatus] = useState(0)
    const [cloneSearchTerm, setCloneSearchTerm] = useState("")

    // login reducer
    const userLoginReducer = useSelector(state => state.userLoginReducer)
    const { userInfo } = userLoginReducer

    // get all orders reducer
    const getAllOrdersReducer = useSelector(state => state.getAllOrdersReducer)
    const { orders, loading: loadingOrders } = getAllOrdersReducer

    // change delivery status reducer
    const changeDeliveryStatusReducer = useSelector(state => state.changeDeliveryStatusReducer)
    const { success: deliveryStatusChangeSuccess, loading: deliveryStatusChangeSpinner } = changeDeliveryStatusReducer

    // check token validation reducer
    const checkTokenValidationReducer = useSelector(state => state.checkTokenValidationReducer)
    const { error: tokenError } = checkTokenValidationReducer

    useEffect(() => {
        if (!userInfo) {
            history.push("/login")
        } else {
            dispatch(checkTokenValidation())

            const privilegedRoles = [
                "SuperAdmin",
                "StoreAdmin",
                "Manager",
                "Staff"
            ]

            if (privilegedRoles.includes(userInfo.role)) {
                dispatch(getAllOrders())
            } else {
                dispatch(getMyOrders())
            }
        }
    }, [userInfo, dispatch, history])

    if (userInfo && tokenError === "Request failed with status code 401") {
        alert("Session expired, please login again.")
        dispatch(logout())
        history.push("/login")
        window.location.reload()
    }

    const changeDeliveryStatusHandler = (id, status) => {
        setIdOfchangeDeliveryStatus(id)
        const productData = {
            "is_delivered": status,
            "delivered_at": status ? currentDateInfo : "Not Delivered"
        }
        dispatch(changeDeliveryStatus(id, productData))
    }

    if (deliveryStatusChangeSuccess) {
        alert("Delivery status changed successfully")
        dispatch({
            type: CHANGE_DELIVERY_STATUS_RESET
        })
        dispatch(getAllOrders())
    }

    const handleSearchTerm = (term) => {
        setCloneSearchTerm(term)
    };


    const privilegedRoles = [
        "SuperAdmin",
        "StoreAdmin",
        "Manager",
        "Staff"
    ]

    const canManageOrders = Boolean(
        userInfo && (
            userInfo.admin ||
            privilegedRoles.includes(userInfo.role)
        )
    )

    const safeOrders = Array.isArray(orders) ? orders : []

    const filteredOrders = safeOrders.filter((item) => {
        const orderItems = Array.isArray(item.items)
            ? item.items.map((entry) =>
                `${entry.product_name || ""} x ${entry.quantity || 0}`
              ).join(", ")
            : (item.ordered_item || "")

        const searchableText = [
            item.name || "",
            item.address || "",
            orderItems
        ].join(" ").toLowerCase()

        return searchableText.includes(cloneSearchTerm.toLowerCase())
    })

    return (
        <div className="container-fluid mt-3 pt-3 orders-page">
            <h3 className="font-weight-bold mb-4">My Orders</h3>

            {loadingOrders && (
                <div className="d-flex align-items-center">
                    <h5>Getting Orders</h5>
                    <Spinner animation="border" className="ml-2" />
                </div>
            )}

            {canManageOrders && (
                <SearchBarForOrdersPage
                    handleSearchTerm={handleSearchTerm}
                    placeholderValue={placeholderValue}
                />
            )}

            {!loadingOrders && filteredOrders.length > 0 ? (
                <>
                    {/* MOBILE ORDER CARDS */}
                    <div className="d-md-none mt-3">
                        {filteredOrders.map((order) => {
                            const orderItems = Array.isArray(order.items)
                                ? order.items
                                : []

                            const itemText = orderItems.length
                                ? orderItems.map((item) =>
                                    `${item.product_name || "Product"} x ${item.quantity || 0}`
                                  ).join(", ")
                                : (order.ordered_item || "Order details unavailable")

                            return (
                                <div
                                    key={`mobile-${order.id}`}
                                    className="card shadow-sm mb-4 rounded"
                                >
                                    <div className="card-header bg-light py-3 d-flex justify-content-between align-items-center">
                                        <strong className="h5 mb-0">Order #{order.id}</strong>
                                        <span className={`badge badge-pill px-3 py-2 ${order.paid_status ? "badge-success" : "badge-warning"}`}>
                                            {order.paid_status ? "Paid" : "Pending"}
                                        </span>
                                    </div>

                                    <div className="card-body">
                                        <div className="mb-3">
                                            <small className="text-muted">Order Name</small>
                                            <div className="font-weight-bold">
                                                {order.name || "Customer"}
                                            </div>
                                        </div>

                                        <div className="mb-3">
                                            <small className="text-muted">Ordered Items</small>
                                            <div className="font-weight-bold text-break">
                                                {itemText}
                                            </div>
                                        </div>

                                        <div className="mb-3">
                                            <small className="text-muted">Delivery Address</small>
                                            <div className="text-break">
                                                {order.address || "Address unavailable"}
                                            </div>
                                        </div>

                                        <div className="row">
                                            <div className="col-6 mb-3">
                                                <small className="text-muted">Total Amount</small>
                                                <div className="font-weight-bold text-success h5 mb-0">
                                                    ₹{order.total_price || "0.00"}
                                                </div>
                                            </div>

                                            <div className="col-6 mb-3">
                                                <small className="text-muted">Payment</small>
                                                <div>{order.paid_status ? "Paid" : "Pending"}</div>
                                            </div>

                                            <div className="col-6 mb-3">
                                                <small className="text-muted">Paid On</small>
                                                <div>{dateCheck(order.paid_at)}</div>
                                            </div>

                                            <div className="col-6 mb-3">
                                                <small className="text-muted">Order Status</small>
                                                <div>{order.status || "Not available"}</div>
                                            </div>
                                        </div>

                                        <div className="border-top pt-3">
                                            <small className="text-muted">Delivery Status</small>
                                            <div className="font-weight-bold">
                                                {order.is_delivered ? "Delivered" : "Not Delivered"}
                                            </div>
                                        </div>

                                        {canManageOrders && (
                                            <div className="mt-3">
                                                {order.is_delivered ? (
                                                    <button
                                                        className="btn btn-outline-danger btn-block"
                                                        onClick={() => changeDeliveryStatusHandler(order.id, false)}
                                                    >
                                                        {deliveryStatusChangeSpinner &&
                                                        idOfchangeDeliveryStatus === order.id
                                                            ? <Spinner animation="border" size="sm" />
                                                            : "Mark Undelivered"}
                                                    </button>
                                                ) : (
                                                    <button
                                                        className="btn btn-outline-primary btn-block"
                                                        onClick={() => changeDeliveryStatusHandler(order.id, true)}
                                                    >
                                                        {deliveryStatusChangeSpinner &&
                                                        idOfchangeDeliveryStatus === order.id
                                                            ? <Spinner animation="border" size="sm" />
                                                            : "Mark Delivered"}
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {/* DESKTOP TABLE */}
                    <div className="table-responsive d-none d-md-block">
                        <Table className="mt-2" striped bordered hover>
                            <thead>
                                <tr className="bg-info text-white text-center">
                                    <th>Order ID</th>
                                    <th>Customer</th>
                                    <th>Delivery Address</th>
                                    <th>Ordered Items</th>
                                    <th>Payment</th>
                                    <th>Paid On</th>
                                    <th>Total</th>
                                    <th>Order Status</th>
                                    <th>Delivery Status</th>
                                    {canManageOrders && <th>Action</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {filteredOrders.map((order) => {
                                    const orderItems = Array.isArray(order.items)
                                        ? order.items
                                        : []

                                    const itemText = orderItems.length
                                        ? orderItems.map((item) =>
                                            `${item.product_name || "Product"} x ${item.quantity || 0}`
                                          ).join(", ")
                                        : (order.ordered_item || "Order details unavailable")

                                    return (
                                        <tr key={`desktop-${order.id}`} className="text-center">
                                            <td>#{order.id}</td>
                                            <td>{order.name || "Customer"}</td>
                                            <td>{order.address || "Address unavailable"}</td>
                                            <td>{itemText}</td>
                                            <td>{order.paid_status ? "Paid" : "Pending"}</td>
                                            <td>{dateCheck(order.paid_at)}</td>
                                            <td>₹{order.total_price || "0.00"}</td>
                                            <td>{order.status || "Not available"}</td>
                                            <td>
                                                {order.is_delivered ? "Delivered" : "Not Delivered"}
                                            </td>

                                            {canManageOrders && (
                                                <td>
                                                    {order.is_delivered ? (
                                                        <button
                                                            className="btn btn-outline-danger btn-sm"
                                                            onClick={() => changeDeliveryStatusHandler(order.id, false)}
                                                        >
                                                            {deliveryStatusChangeSpinner &&
                                                            idOfchangeDeliveryStatus === order.id
                                                                ? <Spinner animation="border" size="sm" />
                                                                : "Mark Undelivered"}
                                                        </button>
                                                    ) : (
                                                        <button
                                                            className="btn btn-outline-primary btn-sm"
                                                            onClick={() => changeDeliveryStatusHandler(order.id, true)}
                                                        >
                                                            {deliveryStatusChangeSpinner &&
                                                            idOfchangeDeliveryStatus === order.id
                                                                ? <Spinner animation="border" size="sm" />
                                                                : "Mark Delivered"}
                                                        </button>
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </Table>
                    </div>
                </>
            ) : (
                !loadingOrders && (
                    <Message variant="info">
                        {safeOrders.length > 0
                            ? "No matching orders found."
                            : "No orders yet."}
                    </Message>
                )
            )}
        </div>
    )
}

export default OrdersListPage