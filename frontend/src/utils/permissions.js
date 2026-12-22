export const isSuperAdmin = (user) =>
  Boolean(user && (user.is_superuser || user.admin))

export const isStaffOrAdmin = (user) =>
  Boolean(user && (user.is_superuser || user.admin || user.is_staff))

export const canManageProducts = (user) =>
  Boolean(
    user &&
      (user.is_superuser ||
        user.admin ||
        user.is_staff ||
        (Array.isArray(user.store_roles) && user.store_roles.length > 0))
  )

export const canDeleteProducts = (user) =>
  Boolean(user && (user.is_superuser || user.admin))

export const canManageCosts = (user) =>
  Boolean(user && (user.is_superuser || user.admin || user.is_staff))
