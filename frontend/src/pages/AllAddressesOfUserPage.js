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
    <div style={{ minHeight: '100vh', background: '#f1f5f9', padding: '14px 14px 90px 14px', fontFamily: 'system-ui, -apple-system, sans-serif', boxSizing: 'border-box' }}>
      <div style={{ maxWidth: 640, margin: '0 auto', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14, paddingRight: 52 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <button
              type="button"
              onClick={() => history.goBack()}
              style={{
                width: 36, height: 36, borderRadius: 10, border: '1px solid #cbd5e1',
                background: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0,
              }}
            >
              <ArrowLeft size={17} />
            </button>
            <div style={{ minWidth: 0 }}>
              <h5 className="fw-bold mb-0 text-dark" style={{ fontSize: 16.5, lineHeight: 1.2, whiteSpace: 'nowrap' }}>My Addresses</h5>
              <small className="text-muted d-block" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>Saved delivery locations</small>
            </div>
          </div>

          {!createAddress && (
            <button
              type="button"
              onClick={() => setCreateAddress(true)}
              className="btn btn-primary fw-bold d-inline-flex align-items-center gap-1 flex-shrink-0"
              style={{ height: 36, borderRadius: 10, padding: '0 12px', fontSize: 12.5, whiteSpace: 'nowrap' }}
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {addrList.map(addr => (
              <div key={addr.id} className="bg-white rounded-4 border p-3 shadow-sm">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flexWrap: 'wrap' }}>
                    <Home size={15} className="text-primary flex-shrink-0" />
                    <strong className="text-dark" style={{ fontSize: 15 }}>{addr.name}</strong>
                    {addr.is_default && (
                      <span className="badge bg-success-subtle text-success border" style={{ fontSize: 10 }}>
                        DEFAULT
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectAsCurrent(addr)}
                    className="btn btn-sm btn-outline-primary fw-bold flex-shrink-0"
                    style={{ height: 30, padding: '0 10px', fontSize: 11.5, borderRadius: 8, whiteSpace: 'nowrap' }}
                  >
                    Deliver Here
                  </button>
                </div>

                <div className="small text-secondary mb-1" style={{ lineHeight: 1.45 }}>
                  {addr.house_no}, {addr.landmark ? `${addr.landmark}, ` : ''}{addr.city}, {addr.state} - <strong>{addr.pin_code}</strong>
                </div>

                <div className="small text-muted mb-2">
                  <Phone size={12} className="me-1" />+91 {addr.phone_number}
                </div>

                <div style={{ display: 'flex', gap: 8, paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
                  <button
                    type="button"
                    onClick={() => history.push(`/address-update/${addr.id}/`)}
                    className="btn btn-sm btn-light border fw-bold d-inline-flex align-items-center gap-1"
                    style={{ height: 32, padding: '0 14px', fontSize: 12, borderRadius: 8 }}
                  >
                    <Pencil size={12} /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr)}
                    className="btn btn-sm btn-light border text-danger fw-bold d-inline-flex align-items-center gap-1"
                    style={{ height: 32, padding: '0 14px', fontSize: 12, borderRadius: 8 }}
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
