const PRODUCT_MANAGEMENT_ROLES = [
    'SuperAdmin',
    'StoreAdmin',
    'Manager'
]

export const canManageProducts = (userInfo) =>
    PRODUCT_MANAGEMENT_ROLES.includes(userInfo?.role)

export const canDeleteProducts = (userInfo) =>
    userInfo?.role === 'SuperAdmin'

export const canManageCosts = (userInfo) =>
    PRODUCT_MANAGEMENT_ROLES.includes(userInfo?.role)
