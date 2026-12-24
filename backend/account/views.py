from django.contrib.auth.hashers import make_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.contrib.auth.password_validation import validate_password
from django.utils import timezone
from django.core.validators import validate_email
import secrets
from datetime import timedelta
import os
import requests
_BREVO_SESSION = requests.Session()

from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str

from django.contrib.auth.models import User, Group
from django.contrib.auth.hashers import check_password
from django.conf import settings
from django.db import transaction, IntegrityError
from rest_framework.throttling import ScopedRateThrottle
from django.shortcuts import get_object_or_404

from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import StripeModel, BillingAddress, OrderModel, UserProfile, PendingRegistrationOTP, PasswordResetOTP
from .permissions import (
    allowed_store_types,
    IsStaffRole,
    IsCustomerOrStaff,
    IsManagerRole,
    CanManageOrders,
    CanUpdateOrderStatus,
    CanViewOrders,
)
from .token_security import bump_auth_version
from .serializers import (
    UserSerializer,
    UserRegisterSerializer,
    UserRegisterTokenSerializer,
    CardsListSerializer,
    BillingAddressSerializer,
    AllOrdersListSerializer,
)


# =========================================================
# USER REGISTRATION
# =========================================================


import urllib.request as _urllib_req
import json as _json

def send_otp_email(to_email, subject, body_text):
    brevo_key = getattr(settings, "BREVO_API_KEY", "").strip()
    sender_email = (
        getattr(settings, "DEFAULT_FROM_EMAIL", "").strip()
        or getattr(settings, "EMAIL_HOST_USER", "").strip()
        or "pradeesuji4@gmail.com"
    )

    if brevo_key:
        resp = _BREVO_SESSION.post(
            "https://api.brevo.com/v3/smtp/email",
            json={
                "sender": {"name": "ShopVerse", "email": sender_email},
                "to": [{"email": to_email}],
                "subject": subject,
                "textContent": body_text,
            },
            headers={
                "accept": "application/json",
                "api-key": brevo_key,
                "content-type": "application/json",
                "User-Agent": "ShopVerse-Backend/1.0",
            },
            timeout=10,
        )
        if resp.status_code not in (200, 201, 202):
            raise RuntimeError(f"Brevo {resp.status_code}: {resp.text}")
        return

    if not getattr(settings, "DEBUG", False):
        raise RuntimeError("BREVO_API_KEY is missing or empty in Render Environment!")
    send_mail(
        subject=subject,
        message=body_text,
        from_email=sender_email,
        recipient_list=[to_email],
        fail_silently=False,
    )


class UserRegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()

        if not email:
            return Response(
                {"message": "Please enter your email address."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            validate_email(email)
        except DjangoValidationError:
            return Response(
                {"message": "Please enter a valid email address."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if User.objects.filter(email__iexact=email).exists():
            return Response(
                {"field": "email", "code": "EMAIL_EXISTS", "message": "This email is already registered with ShopVerse. Please Sign In instead."},
                status=status.HTTP_409_CONFLICT
            )

        now = timezone.now()
        latest = PendingRegistrationOTP.objects.filter(
            email__iexact=email
        ).order_by("-created_at").first()

        if latest and (now - latest.created_at).total_seconds() < 30:
            return Response(
                {"message": "Please wait 30 seconds before requesting another OTP."},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )

        PendingRegistrationOTP.objects.filter(
            email__iexact=email,
            is_used=False
        ).update(is_used=True)

        otp = f"{secrets.randbelow(1000000):06d}"

        record = PendingRegistrationOTP.objects.create(
            email=email,
            otp_hash=make_password(otp),
            expires_at=now + timedelta(seconds=30)
        )

        try:
            send_otp_email(
                subject="ShopVerse Registration OTP",
                body_text=(
                    "Hello,\n\n"
                    f"Your ShopVerse registration OTP is: {otp}\n\n"
                    "This OTP is valid for 30 seconds.\n"
                    "You have a maximum of 3 attempts.\n"
                    "If you did not request this, please ignore this email."
                ),
                                to_email=email,
                            )
        except Exception:
            import logging
            logging.getLogger(__name__).exception(
                "Registration OTP email delivery failed"
            )
            record.delete()
            return Response(
                {"message": "Unable to send the verification code right now. Please try again later."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        return Response(
            {"message": "OTP sent successfully. Please check your email."},
            status=status.HTTP_200_OK
        )


class RegisterVerifyOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        otp = str(request.data.get("otp", "")).strip()

        if not email or len(otp) != 6 or not otp.isdigit():
            return Response(
                {"message": "Enter your email and valid 6-digit OTP."},
                status=status.HTTP_400_BAD_REQUEST
            )

        now = timezone.now()

        with transaction.atomic():
            record = PendingRegistrationOTP.objects.select_for_update().filter(
                email__iexact=email,
                is_used=False,
                is_verified=False
            ).order_by("-created_at").first()

            if not record:
                return Response(
                    {"message": "OTP not found or already used. Please request a new OTP."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if now >= record.expires_at or record.attempts >= 3:
                record.is_used = True
                record.save(update_fields=["is_used"])
                return Response(
                    {"message": "OTP expired. Please request a new OTP."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if not check_password(otp, record.otp_hash):
                record.attempts += 1
                if record.attempts >= 3:
                    record.is_used = True

                record.save(update_fields=["attempts", "is_used"])
                remaining = max(0, 3 - record.attempts)

                return Response(
                    {
                        "message": (
                            "Incorrect OTP. No attempts remaining. Request a new OTP."
                            if remaining == 0
                            else f"Incorrect OTP. {remaining} attempts remaining."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            if User.objects.filter(email__iexact=email).exists():
                record.is_used = True
                record.save(update_fields=["is_used"])
                return Response(
                    {"field": "email", "code": "EMAIL_EXISTS", "message": "This email is already registered with ShopVerse. Please Sign In instead."},
                    status=status.HTTP_409_CONFLICT
                )

            completion_token = secrets.token_urlsafe(32)
            record.is_verified = True
            record.completion_token_hash = make_password(completion_token)
            record.completion_expires_at = now + timedelta(minutes=10)
            record.save(update_fields=[
                "is_verified",
                "completion_token_hash",
                "completion_expires_at"
            ])

        return Response(
            {
                "message": "Email verified successfully. Enter your account details.",
                "completion_token": completion_token
            },
            status=status.HTTP_200_OK
        )


class RegisterCompleteView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        username = str(request.data.get("username", "")).strip()
        password = str(request.data.get("password", ""))
        completion_token = str(request.data.get("completion_token", "")).strip()

        if not email or not username or not password or not completion_token:
            return Response(
                {"message": "Email, username, password and verification token are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            validate_email(email)
        except DjangoValidationError:
            return Response(
                {"message": "Please enter a valid email address."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if len(username) > 150:
            return Response(
                {"message": "Username cannot exceed 150 characters."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            validate_password(password)
        except DjangoValidationError as error:
            return Response(
                {"message": " ".join(error.messages)},
                status=status.HTTP_400_BAD_REQUEST
            )

        with transaction.atomic():
            record = PendingRegistrationOTP.objects.select_for_update().filter(
                email__iexact=email,
                is_verified=True,
                is_used=False
            ).order_by("-created_at").first()

            if not record:
                return Response(
                    {"message": "Please verify your email with OTP first."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if (
                not record.completion_expires_at
                or timezone.now() >= record.completion_expires_at
            ):
                record.is_used = True
                record.completion_token_hash = None
                record.save(update_fields=["is_used", "completion_token_hash"])
                return Response(
                    {"message": "Verification session expired. Please verify your email again."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if (
                not record.completion_token_hash
                or not check_password(completion_token, record.completion_token_hash)
            ):
                return Response(
                    {"message": "Invalid verification session. Please verify your email again."},
                    status=status.HTTP_403_FORBIDDEN
                )

            if User.objects.filter(email__iexact=email).exists():
                return Response(
                    {"field": "email", "code": "EMAIL_EXISTS", "message": "This email is already registered with ShopVerse. Please Sign In instead."},
                    status=status.HTTP_409_CONFLICT
                )

            if User.objects.filter(username__iexact=username).exists():
                return Response(
                    {"message": "Username already exists. Please choose another username."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            user = User.objects.create_user(
                username=username,
                email=email,
                password=password,
                is_active=True
            )

            customer_group, _ = Group.objects.get_or_create(name="Customer")
            user.groups.add(customer_group)

            record.is_used = True
            record.completion_token_hash = None
            record.save(update_fields=["is_used", "completion_token_hash"])

        return Response(
            {"message": "Registration successful! Please Sign In."},
            status=status.HTTP_201_CREATED
        )


class MyTokenObtainPairSerializer(TokenObtainPairSerializer):

    def validate(self, attrs):
        from rest_framework.exceptions import AuthenticationFailed
        raw_email = (attrs.get("username") or "").strip().lower()
        password = attrs.get("password") or ""

        if not raw_email:
            raise AuthenticationFailed({"field": "email", "code": "EMAIL_EMPTY", "detail": "Please enter your email address."})
        if "@" not in raw_email or "." not in raw_email.split("@")[-1]:
            raise AuthenticationFailed({"field": "email", "code": "EMAIL_INVALID", "detail": "Enter a valid email address (e.g., name@gmail.com)."})
        if not password:
            raise AuthenticationFailed({"field": "password", "code": "PASSWORD_EMPTY", "detail": "Please enter your password."})

        user = User.objects.filter(email__iexact=raw_email).first()

        if user is None:
            raise AuthenticationFailed({"field": "email", "code": "EMAIL_NOT_FOUND", "detail": "No ShopVerse account exists with this email. Please create an account first."})
        if not user.is_active:
            raise AuthenticationFailed({"field": "email", "code": "ACCOUNT_DISABLED", "detail": "This ShopVerse account is disabled. Contact support."})
        if not user.has_usable_password():
            raise AuthenticationFailed({"field": "email", "code": "GOOGLE_ONLY", "detail": "This email was registered using Google. Tap Sign in with Google below."})
        if not user.check_password(password):
            raise AuthenticationFailed({"field": "password", "code": "WRONG_PASSWORD", "detail": "Incorrect password. Check Caps Lock or tap Forgot password? to reset."})

        attrs["username"] = user.username
        super().validate(attrs)
        return UserRegisterTokenSerializer(self.user).data



class MyTokenObtainPairView(TokenObtainPairView):
    permission_classes = [permissions.AllowAny]

    serializer_class = MyTokenObtainPairSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


# =========================================================
# USER PROFILE
# =========================================================

class UserAccountDetailsView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):

        # Users can see their own profile.
        # Admin can see any profile.
        if request.user.id != pk and not request.user.is_staff:
            return Response(
                {"detail": "Permission denied."},
                status=status.HTTP_403_FORBIDDEN
            )

        user = get_object_or_404(User, id=pk)

        serializer = UserSerializer(user)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# =========================================================
# UPDATE USER PROFILE
# =========================================================

class UserAccountUpdateView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, pk):

        if request.user.id != pk:
            return Response(
                {"detail": "You cannot update another user's account."},
                status=status.HTTP_403_FORBIDDEN
            )

        user = get_object_or_404(User, id=pk)

        username = request.data.get(
            "username",
            user.username
        ).strip()

        email = request.data.get(
            "email",
            user.email
        ).strip().lower()

        password = request.data.get("password", "")
        current_password = request.data.get("current_password", "")

        if password and user.has_usable_password():
            if not current_password or not user.check_password(current_password):
                return Response(
                    {"current_password": "Current password is incorrect."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        if not username:
            return Response(
                {"username": "Username cannot be empty."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if User.objects.filter(
            username__iexact=username
        ).exclude(id=user.id).exists():

            return Response(
                {"username": "Username already exists."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if email and User.objects.filter(
            email__iexact=email
        ).exclude(id=user.id).exists():

            return Response(
                {"email": "Email already exists."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.username = username
        user.email = email

        if password:

            from django.contrib.auth.password_validation import validate_password
            from django.core.exceptions import ValidationError

            try:
                validate_password(password, user)
            except ValidationError as error:
                return Response(
                    {"password": error.messages},
                    status=status.HTTP_400_BAD_REQUEST
                )

            user.set_password(password)

        user.save()

        if password:
            bump_auth_version(user)

        serializer = UserSerializer(user)

        return Response(
            {
                "detail": "Account successfully updated.",
                "user": serializer.data
            },
            status=status.HTTP_200_OK
        )


# =========================================================
# DELETE USER ACCOUNT
# =========================================================

class UserAccountDeleteView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, pk):

        if request.user.id != pk:
            return Response(
                {"detail": "Permission denied."},
                status=status.HTTP_403_FORBIDDEN
            )

        password = request.data.get("password")
        user = get_object_or_404(User, id=pk)

        if not user.has_usable_password():
            # Google-only account: no password exists, so confirm explicitly.
            if request.data.get("confirm") is not True:
                return Response(
                    {"detail": "Confirmation required to delete this account."},
                    status=status.HTTP_400_BAD_REQUEST
                )
        elif not password:
            return Response(
                {"password": "Password is required."},
                status=status.HTTP_400_BAD_REQUEST
            )
        elif not check_password(password, user.password):
            return Response(
                {"detail": "Incorrect password."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.delete()

        return Response(
            {"detail": "Account successfully deleted."},
            status=status.HTTP_200_OK
        )


# =========================================================
# STRIPE PAYMENT METHODS
# =========================================================

class CardsListView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):

        cards = StripeModel.objects.filter(
            user=request.user
        )

        serializer = CardsListSerializer(
            cards,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# =========================================================
# LIST USER ADDRESSES
# =========================================================

class UserAddressesListView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):

        addresses = BillingAddress.objects.filter(
            user=request.user
        )

        serializer = BillingAddressSerializer(
            addresses,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# =========================================================
# ADDRESS DETAILS
# =========================================================

class UserAddressDetailsView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):

        address = get_object_or_404(
            BillingAddress,
            id=pk,
            user=request.user
        )

        serializer = BillingAddressSerializer(address)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# =========================================================
# CREATE ADDRESS
# =========================================================

class CreateUserAddressView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):

        serializer = BillingAddressSerializer(
            data=request.data
        )

        if serializer.is_valid():

            with transaction.atomic():

                address = serializer.save(
                    user=request.user
                )

                if address.is_default:

                    BillingAddress.objects.filter(
                        user=request.user
                    ).exclude(
                        id=address.id
                    ).update(
                        is_default=False
                    )

            return Response(
                BillingAddressSerializer(address).data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# =========================================================
# UPDATE ADDRESS
# =========================================================

class UpdateUserAddressView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def put(self, request, pk):

        address = get_object_or_404(
            BillingAddress,
            id=pk,
            user=request.user
        )

        serializer = BillingAddressSerializer(
            address,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():

            with transaction.atomic():

                updated_address = serializer.save()

                if updated_address.is_default:

                    BillingAddress.objects.filter(
                        user=request.user
                    ).exclude(
                        id=updated_address.id
                    ).update(
                        is_default=False
                    )

            return Response(
                serializer.data,
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# =========================================================
# DELETE ADDRESS
# =========================================================

class DeleteUserAddressView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def delete(self, request, pk):

        address = get_object_or_404(
            BillingAddress,
            id=pk,
            user=request.user
        )

        address.delete()

        return Response(
            {"detail": "Address successfully deleted."},
            status=status.HTTP_200_OK
        )


# =========================================================
# ORDERS LIST
# =========================================================

class OrdersListView(APIView):

    permission_classes = [CanViewOrders]

    def get(self, request):

        user = request.user
        stores = allowed_store_types(user)

        if user.is_superuser:
            orders = OrderModel.objects.all()

        elif stores:
            orders = OrderModel.objects.filter(
                business_type__in=stores
            )

        else:
            orders = OrderModel.objects.filter(user=user)

        orders = orders.select_related("user").order_by("-created_at")

        serializer = AllOrdersListSerializer(
            orders,
            many=True
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# =========================================================
# ADMIN UPDATE ORDER DELIVERY STATUS
# =========================================================

class ChangeOrderStatus(APIView):

    permission_classes = [CanUpdateOrderStatus]

    def put(self, request, pk):
        from django.db import transaction

        is_delivered = request.data.get("is_delivered")
        if not isinstance(is_delivered, bool):
            return Response(
                {"is_delivered": "Must be true or false."},
                status=status.HTTP_400_BAD_REQUEST
            )

        stores = allowed_store_types(request.user)
        order_queryset = OrderModel.objects.all()
        if stores is not None:
            order_queryset = order_queryset.filter(business_type__in=stores)

        with transaction.atomic():
            order = get_object_or_404(
                order_queryset.select_for_update(),
                id=pk
            )

            if is_delivered:
                if order.status != "shipped":
                    return Response(
                        {"detail": "Only shipped orders can be marked delivered."},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                order.status = "delivered"
                order.is_delivered = True
                order.delivered_at = timezone.now()
            else:
                if order.status == "delivered":
                    return Response(
                        {"detail": "Delivered orders cannot be reverted."},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                if order.status != "shipped":
                    return Response(
                        {"detail": "Only shipped orders can use this delivery action."},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                order.is_delivered = False
                order.delivered_at = None

            order.save(update_fields=["status", "is_delivered", "delivered_at"])

        serializer = AllOrdersListSerializer(order)
        return Response(serializer.data, status=status.HTTP_200_OK)


# GOOGLE LOGIN
# =========================================================


def _verify_google_credential(credential):
    expected_client_id = getattr(settings, "GOOGLE_CLIENT_ID", "")

    if not expected_client_id:
        return None, Response(
            {"detail": "Google authentication is not configured."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )

    try:
        result = requests.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"id_token": credential},
            timeout=10
        )
    except requests.RequestException:
        return None, Response(
            {"detail": "Google verification server unavailable."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )

    if result.status_code != 200:
        return None, Response(
            {"detail": "Invalid Google token."},
            status=status.HTTP_401_UNAUTHORIZED
        )

    data = result.json()

    if data.get("aud") != expected_client_id:
        return None, Response(
            {"detail": "Invalid Google audience."},
            status=status.HTTP_401_UNAUTHORIZED
        )

    if data.get("iss") not in (
        "accounts.google.com",
        "https://accounts.google.com"
    ):
        return None, Response(
            {"detail": "Invalid Google issuer."},
            status=status.HTTP_401_UNAUTHORIZED
        )

    email = str(data.get("email", "")).strip().lower()

    if not email or str(data.get("email_verified", "")).lower() != "true":
        return None, Response(
            {"detail": "Verified Google email required."},
            status=status.HTTP_401_UNAUTHORIZED
        )

    return email, None


# =========================================================
# GOOGLE LOGIN - EXISTING ACCOUNTS ONLY
# =========================================================
class GoogleLoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        credential = request.data.get("credential")

        if not credential:
            return Response(
                {"detail": "Google credential is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        email, error_response = _verify_google_credential(credential)
        if error_response:
            return error_response

        user = User.objects.filter(email__iexact=email).first()

        if not user:
            return Response(
                {"detail": "Account not found. Please register first."},
                status=status.HTTP_404_NOT_FOUND
            )

        if not user.is_active:
            return Response(
                {"detail": "This account is disabled."},
                status=status.HTTP_401_UNAUTHORIZED
            )

        return Response(
            UserRegisterTokenSerializer(user).data,
            status=status.HTTP_200_OK
        )


# =========================================================
# GOOGLE REGISTER - CREATE ACCOUNT, DO NOT LOGIN
# =========================================================
class GoogleRegisterView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        credential = request.data.get("credential")

        if not credential:
            return Response(
                {"detail": "Google credential is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        email, error_response = _verify_google_credential(credential)
        if error_response:
            return error_response

        if User.objects.filter(email__iexact=email).exists():
            return Response(
                {"field": "email", "code": "EMAIL_EXISTS", "message": "This email is already registered with ShopVerse. Please Sign In instead."},
                status=status.HTTP_409_CONFLICT
            )

        base = email.split("@", 1)[0][:140] or "customer"

        try:
            with transaction.atomic():
                username = base
                counter = 1

                while User.objects.filter(username__iexact=username).exists():
                    suffix = f"_{counter}"
                    username = f"{base[:150-len(suffix)]}{suffix}"
                    counter += 1

                user = User.objects.create_user(
                    username=username,
                    email=email,
                    password=None,
                    is_active=True
                )

                customer_group, _ = Group.objects.get_or_create(
                    name="Customer"
                )
                user.groups.add(customer_group)

        except IntegrityError:
            return Response(
                {"message": "Account could not be created. Please try signing in."},
                status=status.HTTP_409_CONFLICT
            )

        return Response(
            {"message": "Registration successful! Please Sign In."},
            status=status.HTTP_201_CREATED
        )


# =========================================================
# FORGOT PASSWORD - OTP REQUEST, VERIFY AND RESET
# =========================================================
class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()

        if not email:
            return Response(
                {"message": "Please enter your registered email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_email(email)
        except DjangoValidationError:
            return Response(
                {"message": "Please enter a valid email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        generic_message = (
            "If this email is registered, a password reset OTP has been sent."
        )

        otp = f"{secrets.randbelow(1000000):06d}"
        record = None

        with transaction.atomic():
            user = User.objects.select_for_update().filter(
                email__iexact=email,
                is_active=True,
            ).first()

            if user:
                latest = PasswordResetOTP.objects.filter(
                    user=user,
                ).order_by("-created_at").first()

                now = timezone.now()

                # Keep resend timing without revealing account existence.
                if latest and (now - latest.created_at).total_seconds() < 30:
                    return Response(
                        {"message": generic_message},
                        status=status.HTTP_200_OK,
                    )

                PasswordResetOTP.objects.filter(
                    user=user,
                    is_used=False,
                ).update(is_used=True)

                record = PasswordResetOTP.objects.create(
                    user=user,
                    otp_hash=make_password(otp),
                    expires_at=now + timedelta(seconds=30),
                )

        if record:
            try:
                send_otp_email(
                    to_email=user.email,
                    subject="ShopVerse Password Reset OTP",
                    body_text=(
                        f"Hello {user.username},\n\n"
                        f"Your ShopVerse password reset OTP is: {otp}\n\n"
                        "This OTP is valid for 30 seconds.\n"
                        "You have a maximum of 3 attempts.\n"
                        "If you did not request this, please ignore this email."
                    ),
                )
            except Exception:
                import logging
                logging.getLogger(__name__).exception(
                    "Password reset OTP email failed"
                )
                record.is_used = True
                record.save(update_fields=["is_used"])

        return Response(
            {"message": generic_message},
            status=status.HTTP_200_OK,
        )


class PasswordResetVerifyOTPView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        otp = str(request.data.get("otp", "")).strip()

        if not email or len(otp) != 6 or not otp.isdigit():
            return Response(
                {"message": "Enter your email and valid 6-digit OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            user = User.objects.select_for_update().filter(
                email__iexact=email,
                is_active=True,
            ).first()

            if not user:
                return Response(
                    {"message": "Invalid or expired OTP. Request a new OTP."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            record = PasswordResetOTP.objects.select_for_update().filter(
                user=user,
                is_used=False,
                is_verified=False,
            ).order_by("-created_at").first()

            now = timezone.now()

            if not record:
                return Response(
                    {"message": "Invalid or expired OTP. Request a new OTP."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if now >= record.expires_at or record.attempts >= 3:
                record.is_used = True
                record.save(update_fields=["is_used"])
                return Response(
                    {"message": "OTP expired. Request a new OTP."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if not check_password(otp, record.otp_hash):
                record.attempts += 1
                if record.attempts >= 3:
                    record.is_used = True
                record.save(update_fields=["attempts", "is_used"])
                remaining = max(0, 3 - record.attempts)

                return Response(
                    {
                        "message": (
                            "No attempts remaining. Request a new OTP."
                            if remaining == 0
                            else f"Incorrect OTP. {remaining} attempts remaining."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            reset_token = secrets.token_urlsafe(32)
            record.is_verified = True
            record.verified_at = now
            record.reset_token_hash = make_password(reset_token)
            record.reset_token_expires_at = now + timedelta(minutes=10)
            record.save(update_fields=[
                "is_verified",
                "verified_at",
                "reset_token_hash",
                "reset_token_expires_at",
            ])

        return Response(
            {
                "message": "OTP verified successfully. Set your new password.",
                "reset_token": reset_token,
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        reset_token = str(request.data.get("reset_token", "")).strip()
        password = str(request.data.get("password", ""))
        password_confirm = str(request.data.get("password_confirm", ""))

        if not email or not reset_token or not password or not password_confirm:
            return Response(
                {"message": "Email, reset token and both password fields are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if password != password_confirm:
            return Response(
                {"message": "Passwords do not match."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            user = User.objects.select_for_update().filter(
                email__iexact=email,
                is_active=True,
            ).first()

            if not user:
                return Response(
                    {"message": "Invalid or expired reset session."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            record = PasswordResetOTP.objects.select_for_update().filter(
                user=user,
                is_verified=True,
                is_used=False,
            ).order_by("-created_at").first()

            now = timezone.now()

            if (
                not record
                or not record.reset_token_hash
                or not record.reset_token_expires_at
                or now >= record.reset_token_expires_at
                or not check_password(reset_token, record.reset_token_hash)
            ):
                return Response(
                    {"message": "Invalid or expired reset session. Verify your OTP again."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                validate_password(password, user=user)
            except DjangoValidationError as error:
                return Response(
                    {"message": list(error.messages)},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            user.set_password(password)
            user.save(update_fields=["password"])

            # Revoke existing JWTs after successful password reset.
            bump_auth_version(user)

            record.is_used = True
            record.reset_token_hash = None
            record.reset_token_expires_at = None
            record.save(update_fields=[
                "is_used",
                "reset_token_hash",
                "reset_token_expires_at",
            ])

        return Response(
            {"message": "Password reset successfully. Please sign in again."},
            status=status.HTTP_200_OK,
        )


# USER PROFILE PHOTO API
# =========================================================
class UserProfilePhotoView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB
    ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"]

    def get_profile(self, user):
        profile, _ = UserProfile.objects.get_or_create(user=user)
        return profile

    def get_photo_data(self, request, profile):
        photo_url = None

        if profile.profile_photo:
            photo_url = request.build_absolute_uri(profile.profile_photo.url)

        return {
            "profile_photo": photo_url,
            "has_photo": bool(profile.profile_photo),
        }

    def get(self, request):
        profile = self.get_profile(request.user)
        return Response(
            self.get_photo_data(request, profile),
            status=status.HTTP_200_OK,
        )

    def post(self, request):
        photo = request.FILES.get("profile_photo")

        if not photo:
            return Response(
                {"detail": "Please select a photo."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if photo.size > self.MAX_FILE_SIZE:
            return Response(
                {"detail": "Photo size must not exceed 5 MB."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if photo.content_type not in self.ALLOWED_TYPES:
            return Response(
                {"detail": "Only JPG, PNG and WebP images are allowed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Verify the actual image content, not only its file extension.
        from PIL import Image, UnidentifiedImageError

        try:
            image = Image.open(photo)
            image.verify()

            if image.format not in ["JPEG", "PNG", "WEBP"]:
                return Response(
                    {"detail": "Unsupported image format."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        except (UnidentifiedImageError, OSError, ValueError):
            return Response(
                {"detail": "Invalid image file."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        profile = self.get_profile(request.user)

        # Remove the old image only after the new image has been validated.
        old_photo = profile.profile_photo

        profile.profile_photo = photo
        profile.save()

        if old_photo:
            old_photo.delete(save=False)

        return Response(
            {
                "detail": "Profile photo uploaded successfully.",
                **self.get_photo_data(request, profile),
            },
            status=status.HTTP_200_OK,
        )

    def delete(self, request):
        profile = self.get_profile(request.user)

        if profile.profile_photo:
            profile.profile_photo.delete(save=False)
            profile.profile_photo = None
            profile.save()

        return Response(
            {
                "detail": "Profile photo removed successfully.",
                **self.get_photo_data(request, profile),
            },
            status=status.HTTP_200_OK,
        )


class SuperAdminAICopilotView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        allowed_emails = {"pradeepsivakumar004@gmail.com", "pradeesuji4@gmail.com"}
        if not (user.is_superuser or user.is_staff or str(user.email).lower() in allowed_emails):
            return Response({"detail": "SuperAdmin access required."}, status=status.HTTP_403_FORBIDDEN)

        prompt = str(request.data.get("prompt", "")).strip()
        context_data = request.data.get("context", {})
        custom_key = str(request.data.get("api_key", "")).strip()
        api_key = custom_key or os.environ.get("OPENAI_API_KEY", "").strip()

        if not prompt:
            return Response({"detail": "Prompt is required."}, status=status.HTTP_400_BAD_REQUEST)

        if not api_key:
            return Response({"use_fallback": True, "reply": ""}, status=status.HTTP_200_OK)

        try:
            import urllib.request
            system_msg = (
                "You are the AI Business Analyst & Operations Copilot for SingaiExpress (an e-commerce app in Singampunari with 3 stores: standard/ShopVerse, daily_needs/SingaiExpress, and nightbite/NightBite). "
                "Analyze the live website JSON metrics provided and answer the owner's question clearly in friendly Tamil + English (Tanglish). "
                "Keep answers concise, insightful, and action-oriented. "
                "If the user explicitly asks to perform an action, include a JSON block at the very end wrapped in <ACTION>{...}</ACTION> with one of these formats: "
                '{"type":"add_product","name":"...","price":100,"store":"nightbite|daily_needs|standard"} or '
                '{"type":"update_product","name":"...","price":100,"stock":25,"new_name":"..."} or '
                '{"type":"delete_product","name":"..."} or '
                '{"type":"order_status","order_id":1,"status":"paid|shipped|delivered|rejected"} or '
                '{"type":"store_toggle","store":"nightbite|daily_needs|standard|all","mode":"always_open|force_closed"}'
            )
            payload = json.dumps({
                "model": "gpt-4o-mini",
                "messages": [
                    {"role": "system", "content": system_msg},
                    {"role": "user", "content": f"LIVE WEBSITE DATA: {json.dumps(context_data)[:9000]}\n\nOWNER QUESTION/COMMAND: {prompt}"}
                ],
                "temperature": 0.4,
                "max_tokens": 450
            }).encode("utf-8")

            is_groq = api_key.startswith("gsk_")
            api_url = "https://groq.com" if is_groq else "https://openai.com"
            model_name = "llama-3.3-70b-versatile" if is_groq else "gpt-4o-mini"
            payload = json.dumps({
                "model": model_name,
                "messages": [
                    {"role": "system", "content": system_msg},
                    {"role": "user", "content": f"LIVE WEBSITE DATA: {json.dumps(context_data)[:9000]}\n\nOWNER QUESTION/COMMAND: {prompt}"}
                ],
                "temperature": 0.4,
                "max_tokens": 450
            }).encode("utf-8")
            req = urllib.request.Request(
                api_url,
                data=payload,
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {api_key}"
                }
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                body = json.loads(resp.read().decode("utf-8"))
                reply_text = body["choices"][0]["message"]["content"].strip()
                return Response({"use_fallback": False, "reply": reply_text}, status=status.HTTP_200_OK)
        except Exception as exc:
            return Response({"use_fallback": True, "reply": "", "error": str(exc)}, status=status.HTTP_200_OK)
