from datetime import timedelta
import secrets
import requests
from django.conf import settings
from django.utils import timezone

from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.core.exceptions import ValidationError as DjangoValidationError
from django.contrib.auth.password_validation import validate_password
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str

from django.contrib.auth.models import User, Group
from django.contrib.auth.hashers import check_password, make_password
from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import StripeModel, BillingAddress, OrderModel, UserProfile, PasswordResetOTP, PendingRegistrationOTP
from .permissions import (
    IsStaffRole,
    IsCustomerOrStaff,
    IsManagerRole,
    CanManageOrders,
    CanUpdateOrderStatus,
    CanViewOrders,
)
from .serializers import (
    UserSerializer,
    UserRegisterSerializer,
    UserRegisterTokenSerializer,
    CardsListSerializer,
    BillingAddressSerializer,
    AllOrdersListSerializer,
)


# =========================================================

# =========================================================
# USER REGISTRATION
# =========================================================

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
                {"message": "Email already registered. Please Sign In."},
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
            send_mail(
                subject="ShopVerse Registration OTP",
                message=(
                    "Hello,\n\n"
                    f"Your ShopVerse registration OTP is: {otp}\n\n"
                    "This OTP is valid for 30 seconds only.\n"
                    "You have a maximum of 3 attempts.\n"
                    "If you did not request this, please ignore this email."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                fail_silently=False,
            )
        except Exception:
            record.is_used = True
            record.save(update_fields=["is_used"])
            return Response(
                {"message": "Unable to send OTP. Please try again later."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        return Response(
            {"message": "OTP sent successfully. Check your email. Valid for 30 seconds."},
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
                    {"message": "Email already registered. Please Sign In."},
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
                    {"message": "Email already registered. Please Sign In."},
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


# JWT LOGIN
# =========================================================

class MyTokenObtainPairSerializer(TokenObtainPairSerializer):

    def validate(self, attrs):
        email = attrs.get("username", "").strip().lower()

        user = User.objects.filter(email__iexact=email).first()

        if user is None:
            from rest_framework.exceptions import AuthenticationFailed
            raise AuthenticationFailed("Invalid email or password.")

        attrs["username"] = user.username

        data = super().validate(attrs)

        user_serializer = UserRegisterTokenSerializer(self.user).data
        data.update(user_serializer)

        return data


class MyTokenObtainPairView(TokenObtainPairView):

    serializer_class = MyTokenObtainPairSerializer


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

        if not password:
            return Response(
                {"password": "Password is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = get_object_or_404(User, id=pk)

        if not check_password(password, user.password):
            return Response(
                {"detail": "Incorrect password."},
                status=status.HTTP_401_UNAUTHORIZED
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

        privileged_groups = ["Staff", "Manager", "StoreAdmin"]

        if (
            user.is_superuser
            or user.groups.filter(name__in=privileged_groups).exists()
        ):

            orders = OrderModel.objects.all()

        else:

            orders = OrderModel.objects.filter(
                user=user
            )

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

        order = get_object_or_404(
            OrderModel,
            id=pk
        )

        is_delivered = request.data.get("is_delivered")

        if not isinstance(is_delivered, bool):

            return Response(
                {
                    "is_delivered":
                    "Must be true or false."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        order.is_delivered = is_delivered

        if is_delivered:

            from django.utils import timezone

            order.delivered_at = timezone.now()

        else:

            order.delivered_at = None

        order.save()

        serializer = AllOrdersListSerializer(order)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )



# =========================================================
# GOOGLE LOGIN
# =========================================================

class GoogleLoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        credential = request.data.get("credential")

        if not credential:
            return Response(
                {"detail": "Google credential is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            response = requests.get(
                "https://oauth2.googleapis.com/tokeninfo",
                params={"id_token": credential},
                timeout=10
            )

            if response.status_code != 200:
                return Response(
                    {"detail": "Invalid Google token"},
                    status=status.HTTP_401_UNAUTHORIZED
                )

            google_data = response.json()

            # Verify Google OAuth Client ID
            expected_client_id = settings.GOOGLE_CLIENT_ID

            if google_data.get("aud") != expected_client_id:
                return Response(
                    {"detail": "Invalid Google audience"},
                    status=status.HTTP_401_UNAUTHORIZED
                )

            # Verify issuer
            if google_data.get("iss") not in [
                "accounts.google.com",
                "https://accounts.google.com"
            ]:
                return Response(
                    {"detail": "Invalid Google issuer"},
                    status=status.HTTP_401_UNAUTHORIZED
                )

            # Verify email
            email = google_data.get("email", "").strip().lower()

            if not email or google_data.get("email_verified") != "true":
                return Response(
                    {"detail": "Verified Google email required"},
                    status=status.HTTP_401_UNAUTHORIZED
                )

            # Find or create Django user
            user = User.objects.filter(email__iexact=email).first()

            if not user:
                base_username = email.split("@")[0][:150]
                username = base_username
                counter = 1

                while User.objects.filter(username=username).exists():
                    username = f"{base_username[:140]}_{counter}"
                    counter += 1

                user = User.objects.create_user(
                    username=username,
                    email=email,
                    password=None
                )

            # Ensure Customer group exists in production database.
            customer_group, _ = Group.objects.get_or_create(
                name="Customer"
            )

            # Assign Customer only when user has no existing role.
            # Never overwrite staff, manager, or admin roles.
            if (
                not user.is_superuser
                and not user.is_staff
                and not user.groups.exists()
            ):
                user.groups.add(customer_group)

            # Return same user/token format used by existing app
            serializer = UserRegisterTokenSerializer(user)

            return Response(serializer.data, status=status.HTTP_200_OK)

        except requests.RequestException:
            return Response(
                {"detail": "Google verification server unavailable"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )


# =========================================================
# FORGOT PASSWORD - SEND 6 DIGIT OTP
# =========================================================
class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()

        if not email:
            return Response(
                {"message": "Email is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        message = "If this email is registered, an OTP has been sent."

        if not user:
            return Response({"message": message}, status=status.HTTP_200_OK)

        now = timezone.now()
        latest = PasswordResetOTP.objects.filter(
            user=user
        ).order_by("-created_at").first()

        if latest and (now - latest.created_at).total_seconds() < 30:
            return Response(
                {"message": "Please wait 30 seconds before requesting another OTP."},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )

        PasswordResetOTP.objects.filter(
            user=user, is_used=False
        ).update(is_used=True)

        otp = f"{secrets.randbelow(1000000):06d}"

        record = PasswordResetOTP.objects.create(
            user=user,
            otp_hash=make_password(otp),
            expires_at=now + timedelta(seconds=30)
        )

        try:
            send_mail(
                subject="ShopVerse Password Reset OTP",
                message=(
                    f"Hello {user.username},\n\n"
                    f"Your password reset OTP is: {otp}\n\n"
                    "This OTP is valid for 30 seconds only.\n"
                    "If you did not request this, please ignore this email."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=False,
            )
        except Exception:
            record.is_used = True
            record.save(update_fields=["is_used"])
            return Response(
                {"message": "Unable to send OTP. Please try again later."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        return Response({"message": message}, status=status.HTTP_200_OK)


# =========================================================
# VERIFY PASSWORD RESET OTP
# =========================================================
class PasswordResetVerifyOTPView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        otp = str(request.data.get("otp", "")).strip()

        if not email or len(otp) != 6 or not otp.isdigit():
            return Response(
                {"message": "Enter your email and valid 6-digit OTP."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if not user:
            return Response(
                {"message": "Invalid or expired OTP."},
                status=status.HTTP_400_BAD_REQUEST
            )

        record = PasswordResetOTP.objects.filter(
            user=user, is_used=False, is_verified=False
        ).order_by("-created_at").first()

        now = timezone.now()

        if not record or now >= record.expires_at or record.attempts >= 3:
            if record:
                record.is_used = True
                record.save(update_fields=["is_used"])
            return Response(
                {"message": "Invalid or expired OTP. Request a new OTP."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not check_password(otp, record.otp_hash):
            record.attempts += 1
            if record.attempts >= 3:
                record.is_used = True
            record.save(update_fields=["attempts", "is_used"])
            return Response(
                {"message": "Incorrect OTP. Please try again."},
                status=status.HTTP_400_BAD_REQUEST
            )

        record.is_verified = True
        record.verified_at = now
        record.save(update_fields=["is_verified", "verified_at"])

        return Response(
            {"message": "OTP verified successfully. You can now set a new password."},
            status=status.HTTP_200_OK
        )


# =========================================================
# SET NEW PASSWORD AFTER OTP VERIFICATION
# =========================================================
class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        password = request.data.get("password")

        if not email or not password:
            return Response(
                {"message": "Email and new password are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if not user:
            return Response(
                {"message": "OTP verification required or expired."},
                status=status.HTTP_400_BAD_REQUEST
            )

        now = timezone.now()
        record = PasswordResetOTP.objects.filter(
            user=user,
            is_verified=True,
            is_used=False,
            verified_at__gte=now - timedelta(minutes=5)
        ).order_by("-verified_at").first()

        if not record:
            return Response(
                {"message": "OTP verification required or expired. Please start again."},
                status=status.HTTP_400_BAD_REQUEST
            )

        from django.contrib.auth.password_validation import validate_password
        from django.core.exceptions import ValidationError

        try:
            validate_password(password, user=user)
        except ValidationError as e:
            return Response(
                {"message": list(e.messages)},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(password)
        user.save(update_fields=["password"])

        record.is_used = True
        record.save(update_fields=["is_used"])

        PasswordResetOTP.objects.filter(
            user=user, is_used=False
        ).update(is_used=True)

        return Response(
            {"message": "Password reset successfully. Please sign in."},
            status=status.HTTP_200_OK
        )


# =========================================================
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
