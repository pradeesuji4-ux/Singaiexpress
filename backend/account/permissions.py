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


class IsManagerRole(BasePermission):
    """Require an active Store Admin or Manager membership."""
    message = "Active Store Admin or Manager membership required."

    def has_permission(self, request, view):
        user = request.user

        if not user or not user.is_authenticated:
            return False

        if user.is_superuser:
            return True

        business_type = (
            request.data.get("business_type")
            or request.query_params.get("business_type")
        )

        if business_type:
            return has_store_role(
                user, business_type, STORE_MANAGEMENT_ROLES
            )

        return user.store_memberships.filter(
            is_active=True,
            role__in=STORE_MANAGEMENT_ROLES,
        ).exists()


class IsOwnerRole(BasePermission):
    """Only Django Super Admin can use this permission."""
    message = "Super Admin access required."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_superuser
        )


# =========================================================
# STORE MEMBERSHIP - FAIL-CLOSED AUTHORIZATION
# =========================================================

STORE_MANAGEMENT_ROLES = ("store_admin", "manager")
STORE_ORDER_ROLES = ("store_admin", "manager", "staff")
VALID_STORE_TYPES = ("standard", "daily_needs", "nightbite")


def has_store_role(user, business_type, allowed_roles):
    """Check an active membership for one exact store."""
    if not user or not user.is_authenticated:
        return False

    if user.is_superuser:
        return True

    if business_type not in VALID_STORE_TYPES:
        return False

    return user.store_memberships.filter(
        business_type=business_type,
        role__in=allowed_roles,
        is_active=True,
    ).exists()


def allowed_store_types(user, allowed_roles=STORE_ORDER_ROLES):
    """Return assigned active stores; empty means no store access."""
    if not user or not user.is_authenticated:
        return []

    if user.is_superuser:
        return None

    return list(
        user.store_memberships.filter(
            is_active=True,
            role__in=allowed_roles,
        ).values_list("business_type", flat=True)
    )


class StoreMembershipPermission(BasePermission):
    allowed_roles = ()

    def has_permission(self, request, view):
        user = request.user

        if not user or not user.is_authenticated:
            return False

        if user.is_superuser:
            return True

        business_type = (
            request.data.get("business_type")
            or request.query_params.get("business_type")
        )

        if not business_type:
            return user.store_memberships.filter(
                is_active=True,
                role__in=self.allowed_roles,
            ).exists()

        return has_store_role(
            user, business_type, self.allowed_roles
        )

    def has_object_permission(self, request, view, obj):
        return has_store_role(
            request.user,
            getattr(obj, "business_type", None),
            self.allowed_roles,
        )


class CanManageProducts(StoreMembershipPermission):
    message = "Active Store Admin or Manager membership required."
    allowed_roles = STORE_MANAGEMENT_ROLES


class CanManageCosts(StoreMembershipPermission):
    message = "Active Store Admin or Manager membership required."
    allowed_roles = STORE_MANAGEMENT_ROLES


class CanManageOrders(StoreMembershipPermission):
    message = "Active store membership required."
    allowed_roles = STORE_ORDER_ROLES


class CanUpdateOrderStatus(StoreMembershipPermission):
    message = "Active store membership required."
    allowed_roles = STORE_ORDER_ROLES


class CanViewOrders(BasePermission):
    message = "Order access required."

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(name="Customer").exists()
                or user.store_memberships.filter(is_active=True).exists()
            )
        )


def can_manage_store(user, business_type):
    return has_store_role(
        user, business_type, STORE_MANAGEMENT_ROLES
    )
