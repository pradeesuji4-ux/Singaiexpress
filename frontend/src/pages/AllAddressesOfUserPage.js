import React, { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useHistory } from 'react-router-dom'
import { MapPin, Plus, Pencil, Trash2, Home, Phone, ArrowLeft } from 'lucide-react'
import {
  deleteUserAddress,
  getAllAddress,
  checkTokenValidation,
  logout
} from '../actions/userActions'
import {
  DELETE_USER_ADDRESS_RESET,
  GET_SINGLE_ADDRESS_RESET
} from '../constants/index'
import CreateAddressComponent from '../components/CreateAddressComponent'

function AllAddressesOfUserPage() {
  const history = useHistory()
  const dispatch = useDispatch()

  const [createAddress, setCreateAddress] = useState(() => window.location.search.includes('autoGps=1'))
  const { userInfo } = useSelector(state => state.userLoginReducer || {})
  const { addresses, loading } = useSelector(state => state.getAllAddressesOfUserReducer || {})
  const { success: addressDeletionSuccess } = useSelector(state => state.deleteUserAddressReducer || {})
  const { error: tokenError } = useSelector(state => state.checkTokenValidationReducer || {})

  useEffect(() => {
    if (!userInfo) {
      history.push('/login')
    } else {
      dispatch(checkTokenValidation())
      dispatch(getAllAddress())
      dispatch({ type: GET_SINGLE_ADDRESS_RESET })
    }
  }, [dispatch, history, userInfo])

  useEffect(() => {
    if (tokenError === 'Request failed with status code 401') {
      dispatch(logout())
      history.push('/login')
    }
  }, [tokenError, dispatch, history])

  useEffect(() => {
    if (addressDeletionSuccess) {
      dispatch({ type: DELETE_USER_ADDRESS_RESET })
      dispatch(getAllAddress())
    }
  }, [addressDeletionSuccess, dispatch])

  const handleDeleteAddress = (addr) => {
    if (!window.confirm(`Delete address for ${addr.name}?`)) return
    dispatch(deleteUserAddress(addr.id))
  }

  const handleSelectAsCurrent = (addr) => {
    const fullSub = [addr.house_no, addr.landmark, addr.city, addr.state, addr.pin_code].filter(Boolean).join(', ')
    localStorage.setItem('sv_delivery_area', fullSub)
    localStorage.setItem('sv_selected_loc_v1', JSON.stringify({
      id: addr.id,
      tag: 'HOME',
      title: `${addr.house_no}, ${addr.city}`,
      subtitle: fullSub,
      deliverable: true,
    }))
    history.goBack()
  }

  const addrList = Array.isArray(addresses) ? addresses : []

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', padding: '14px 74px 80px 14px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div style={{ maxWidth: 620, margin: '0 auto' }}>
        <div className="d-flex align-items-center justify-content-between mb-3">
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              onClick={() => history.goBack()}
              style={{
                width: 36, height: 36, borderRadius: 10, border: '1px solid #cbd5e1',
                background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
              }}
            >
              <ArrowLeft size={17} />
            </button>
            <div>
              <h5 className="fw-bold mb-0 text-dark">My Addresses</h5>
              <small className="text-muted">Manage delivery locations</small>
            </div>
          </div>

          {!createAddress && (
            <button
              type="button"
              onClick={() => setCreateAddress(true)}
              className="btn btn-sm btn-primary fw-bold d-inline-flex align-items-center gap-1"
              style={{ borderRadius: 10, padding: '7px 13px' }}
            >
              <Plus size={15} /> Add Address
            </button>
          )}
        </div>

        {createAddress ? (
          <CreateAddressComponent toggleCreateAddress={() => setCreateAddress(false)} />
        ) : loading ? (
          <div className="bg-white rounded-4 border p-4 text-center small text-muted">Loading addresses...</div>
        ) : addrList.length === 0 ? (
          <div className="bg-white rounded-4 border p-5 text-center">
            <MapPin size={32} className="text-primary mb-2" />
            <h6 className="fw-bold mb-1">No saved addresses yet</h6>
            <p className="small text-muted mb-3">Add your delivery address for fast doorstep service.</p>
            <button type="button" onClick={() => setCreateAddress(true)} className="btn btn-primary btn-sm fw-bold px-3">
              + Add New Address
            </button>
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {addrList.map(addr => (
              <div key={addr.id} className="bg-white rounded-4 border p-3 shadow-sm">
                <div className="d-flex align-items-start justify-content-between gap-2 mb-1">
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <Home size={15} className="text-primary" />
                    <strong className="text-dark" style={{ fontSize: 14.5 }}>{addr.name}</strong>
                    {addr.is_default && (
                      <span className="badge bg-success-subtle text-success border" style={{ fontSize: 10 }}>
                        DEFAULT
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectAsCurrent(addr)}
                    className="btn btn-sm btn-outline-primary fw-bold py-0 px-2"
                    style={{ fontSize: 11.5 }}
                  >
                    Deliver Here
                  </button>
                </div>

                <div className="small text-secondary mb-1">
                  {addr.house_no}, {addr.landmark ? `${addr.landmark}, ` : ''}{addr.city}, {addr.state} - <strong>{addr.pin_code}</strong>
                </div>

                <div className="small text-muted mb-2">
                  <Phone size={12} className="me-1" />+91 {addr.phone_number}
                </div>

                <div className="d-flex gap-2 pt-2 border-top">
                  <button
                    type="button"
                    onClick={() => history.push(`/address-update/${addr.id}/`)}
                    className="btn btn-sm btn-light border fw-bold py-1 px-3 d-inline-flex align-items-center gap-1"
                    style={{ fontSize: 12 }}
                  >
                    <Pencil size={12} /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr)}
                    className="btn btn-sm btn-light border text-danger fw-bold py-1 px-3 d-inline-flex align-items-center gap-1"
                    style={{ fontSize: 12 }}
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default AllAddressesOfUserPage
