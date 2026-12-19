from rest_framework.permissions import BasePermission


class IsCustomer(BasePermission):
    message = "Customer access required."

    def has_permission(self, request, view):
        user = request.user

        if not user.is_authenticated or user.is_superuser:
            return False

        privileged_groups = ["Staff", "Manager", "StoreAdmin"]

        if user.groups.filter(name__in=privileged_groups).exists():
            return False

        return user.groups.filter(name="Customer").exists()


class IsStaffRole(BasePermission):
    message = "Staff access required."

    def has_permission(self, request, view):
        user = request.user
        return (
            user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(name__in=["Staff", "StoreAdmin"]).exists()
            )
        )


class IsStoreAdminRole(BasePermission):
    message = "StoreAdmin access required."

    def has_permission(self, request, view):
        user = request.user
        return (
            user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(name="StoreAdmin").exists()
            )
        )


class IsCustomerOrStaff(BasePermission):
    message = "Customer or Staff access required."

    def has_permission(self, request, view):
        user = request.user
        return (
            user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(
                    name__in=["Customer", "Staff", "StoreAdmin"]
                ).exists()
            )
        )


# =========================================================
# NEW RBAC PERMISSION CLASSES
# =========================================================

class IsManagerRole(BasePermission):
    message = "Manager access required."

    def has_permission(self, request, view):
        user = request.user
        return (
            user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(
                    name__in=["Manager", "StoreAdmin"]
                ).exists()
            )
        )


class IsOwnerRole(BasePermission):
    message = "Owner access required."

    def has_permission(self, request, view):
        user = request.user
        return (
            user.is_authenticated
            and user.is_superuser
        )


class CanManageProducts(BasePermission):
    message = "Product management permission required."

    def has_permission(self, request, view):
        user = request.user
        return (
            user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(
                    name__in=["Manager", "StoreAdmin"]
                ).exists()
            )
        )


class CanManageCosts(BasePermission):
    message = "Cost management permission required."

    def has_permission(self, request, view):
        user = request.user
        return (
            user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(
                    name__in=["Manager", "StoreAdmin"]
                ).exists()
            )
        )


class CanManageOrders(BasePermission):
    message = "Order management permission required."

    def has_permission(self, request, view):
        user = request.user
        return (
            user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(
                    name__in=["Staff", "Manager", "StoreAdmin"]
                ).exists()
            )
        )


class CanUpdateOrderStatus(BasePermission):
    message = "Order status update permission required."

    def has_permission(self, request, view):
        user = request.user
        return (
            user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(
                    name__in=["Staff", "Manager", "StoreAdmin"]
                ).exists()
            )
        )


class CanViewOrders(BasePermission):
    message = "Order access required."

    def has_permission(self, request, view):
        user = request.user

        return (
            user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(
                    name__in=["Customer", "Staff", "Manager", "StoreAdmin"]
                ).exists()
            )
        )


# =========================================================
# STORE SCOPING
# Superusers and StoreAdmins see every store. Staff/Manager users who
# have active StoreMembership rows are limited to those stores. Users
# with no membership rows keep the old behaviour (all stores).
# =========================================================

def allowed_store_types(user):
    """Return None (= all stores) or a list of business_type values."""
    if not user.is_authenticated:
        return []
    if user.is_superuser or user.groups.filter(name="StoreAdmin").exists():
        return None
    types = list(
        user.store_memberships.filter(is_active=True)
        .values_list("business_type", flat=True)
    )
    return types or None
