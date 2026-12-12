import React, { useState, useEffect } from 'react'
import { Row, Col, Button, Form, Spinner } from 'react-bootstrap'
import { useDispatch, useSelector } from 'react-redux'
import { logout, userAccountDelete } from '../actions/userActions'
import Message from '../components/Message'
import { useHistory } from 'react-router-dom'
import { DELETE_USER_ACCOUNT_RESET } from '../constants'

function DeleteUserAccount() {

    const history = useHistory()
    const dispatch = useDispatch()
    const [myPassword, setMyPassword] = useState("")

    const { userInfo } = useSelector(state => state.userLoginReducer)

    const { success, loading, error } = useSelector(
        state => state.deleteUserAccountReducer
    )

    useEffect(() => {
        if (success) {
            alert("Account successfully deleted.")
            dispatch({ type: DELETE_USER_ACCOUNT_RESET })
            dispatch(logout())
            history.replace("/login")
        }
    }, [success, dispatch, history])

    const onSubmit = (e) => {
        e.preventDefault()

        if (!userInfo) {
            history.replace("/login")
            return
        }

        dispatch(userAccountDelete({
            id: userInfo.id,
            password: myPassword
        }))
    }

    return (
        <div>
            <Row className="justify-content-md-center">
                <Col xs={12} md={6}>
                    <h3>Confirm your password to delete your account.</h3>

                    {loading && (
                        <span style={{ display: "flex" }}>
                            <h5>Please wait</h5>
                            <span className="ml-2">
                                <Spinner animation="border" />
                            </span>
                        </span>
                    )}

                    {error && (
                        <Message variant="danger">
                            {typeof error === "string"
                                ? error
                                : JSON.stringify(error)}
                        </Message>
                    )}

                    <div className="mt-4">
                        <Form onSubmit={onSubmit}>
                            <Form.Group controlId="password">
                                <Form.Label>Password</Form.Label>
                                <Form.Control
                                    required
                                    type="password"
                                    placeholder="Enter your password"
                                    value={myPassword}
                                    onChange={(e) => setMyPassword(e.target.value)}
                                />
                            </Form.Group>

                            <Button
                                type="submit"
                                variant="danger"
                                disabled={loading}
                            >
                                Confirm Delete
                            </Button>
                        </Form>
                    </div>
                </Col>
            </Row>
        </div>
    )
}

export default DeleteUserAccount
