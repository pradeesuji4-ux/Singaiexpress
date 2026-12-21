
from django.contrib.auth.models import User, Group
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from .models import (
    StripeModel,
    BillingAddress,
    OrderModel,
)


# =========================================================
# USER SERIALIZER
# =========================================================

class UserSerializer(serializers.ModelSerializer):

    admin = serializers.BooleanField(
        source="is_staff",
        read_only=True
    )

    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "admin", "is_superuser", "is_staff",
            "role",
        ]
        read_only_fields = ["id", "admin", "is_superuser", "is_staff", "role"]

    def get_role(self, obj):
        if obj.is_superuser:
            return "SuperAdmin"

        groups = list(obj.groups.values_list("name", flat=True))

        if "StoreAdmin" in groups:
            return "StoreAdmin"

        if "Manager" in groups:
            return "Manager"

        if "Staff" in groups:
            return "Staff"

        if "Customer" in groups:
            return "Customer"

        return "Unknown"

    def validate_email(self, value):
        value = value.strip().lower()

        if not value:
            raise serializers.ValidationError(
                "Email address is required."
            )

        return value


# =========================================================
# USER REGISTRATION SERIALIZER
# =========================================================

class UserRegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        required=True,
        min_length=8,
        style={"input_type": "password"}
    )

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "password",
        ]
        read_only_fields = ["id"]

    def validate_username(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Username cannot be empty."
            )

        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError(
                "Username already exists."
            )

        return value

    def validate_email(self, value):
        value = value.strip().lower()

        if not value:
            raise serializers.ValidationError(
                "Email is required."
            )

        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "Email already registered."
            )

        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
        )

        customer_group, _ = Group.objects.get_or_create(name="Customer")
        user.groups.add(customer_group)

        return user


# =========================================================
# USER REGISTER RESPONSE + JWT TOKEN
# =========================================================

class UserRegisterTokenSerializer(UserSerializer):

    token = serializers.SerializerMethodField()
    refresh = serializers.SerializerMethodField()

    class Meta(UserSerializer.Meta):
        fields = UserSerializer.Meta.fields + ["token", "refresh"]

    def _get_refresh(self, obj):
        if not hasattr(self, "_auth_refresh"):
            from .token_security import get_current_auth_version
            refresh = RefreshToken.for_user(obj)
            refresh["auth_version"] = get_current_auth_version(obj)
            self._auth_refresh = refresh
        return self._auth_refresh

    def get_token(self, obj):
        return str(self._get_refresh(obj).access_token)

    def get_refresh(self, obj):
        return str(self._get_refresh(obj))


# =========================================================
# STRIPE CARD SERIALIZER
# =========================================================

class CardsListSerializer(serializers.ModelSerializer):

    class Meta:
        model = StripeModel
        fields = [
            "id",
            "email",
            "name_on_card",
            "stripe_customer_id",
            "payment_method_id",
            "card_brand",
            "last4",
            "exp_month",
            "exp_year",
            "address_city",
            "address_country",
            "address_state",
            "address_zip",
            "created_at",
        ]

        read_only_fields = fields


# =========================================================
# BILLING ADDRESS SERIALIZER
# =========================================================

class BillingAddressSerializer(serializers.ModelSerializer):

    class Meta:
        model = BillingAddress
        fields = [
            "id",
            "user",
            "name",
            "phone_number",
            "pin_code",
            "house_no",
            "landmark",
            "city",
            "state",
            "is_default",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "user",
            "created_at",
            "updated_at",
        ]

    def validate_phone_number(self, value):
        value = value.strip()

        if not value.isdigit() or len(value) != 10:
            raise serializers.ValidationError(
                "Enter a valid 10-digit mobile number."
            )

        if value[0] not in "6789":
            raise serializers.ValidationError(
                "Enter a valid Indian mobile number."
            )

        return value

    def validate_pin_code(self, value):
        value = value.strip()

        if not value.isdigit() or len(value) != 6:
            raise serializers.ValidationError(
                "PIN code must contain exactly 6 digits."
            )

        return value

    def validate_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Name is required."
            )

        return value

    def validate_city(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "City is required."
            )

        return value

    def validate_state(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "State is required."
            )

        return value


# =========================================================
# ORDER SERIALIZER
# =========================================================

class AllOrdersListSerializer(serializers.ModelSerializer):

    class Meta:
        model = OrderModel
        fields = [
            "id",
            "user",
            "business_type",
            "name",
            "ordered_item",
            "payment_reference",
            "address",
            "paid_status",
            "paid_at",
            "total_price",
            "status",
            "is_delivered",
            "delivered_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields

