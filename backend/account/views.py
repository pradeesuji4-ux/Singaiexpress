import requests

from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str

from django.contrib.auth.models import User, Group
from django.contrib.auth.hashers import check_password
from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import StripeModel, BillingAddress, OrderModel, UserProfile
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
# USER REGISTRATION
# =========================================================

class UserRegisterView(APIView):

    permission_classes = [permissions.AllowAny]

    def post(self, request):

        serializer = UserRegisterSerializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()

            response_serializer = UserRegisterTokenSerializer(user)

            return Response(
                response_serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# =========================================================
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
            expected_client_id = (
                "907769175204-om3c9dv6mvil9oa1n8o7uru98d0mpirv.apps.googleusercontent.com"
            )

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
# FORGOT PASSWORD - SEND RESET LINK
# =========================================================
class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get("email", "").strip().lower()

        if not email:
            return Response(
                {"message": "Email is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = User.objects.filter(email__iexact=email, is_active=True).first()

        # Same response whether the email exists or not
        message = "If this email is registered, a reset link has been sent."

        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)

            reset_link = (
                f"http://localhost:3000/password/reset/confirm/{uid}/{token}/"
            )

            send_mail(
                subject="ShopVerse Password Reset",
                message=(
                    f"Hello {user.username},\n\n"
                    "You requested a password reset for your ShopVerse account.\n"
                    "Open the link below to reset your password:\n\n"
                    f"{reset_link}\n\n"
                    "If you did not request this, ignore this email."
                ),
                from_email="pradeesuji4@gmail.com",
                recipient_list=[user.email],
                fail_silently=False,
            )

        return Response({"message": message}, status=status.HTTP_200_OK)


# =========================================================
# FORGOT PASSWORD - CONFIRM NEW PASSWORD
# =========================================================
class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        uid = request.data.get("uid")
        token = request.data.get("token")
        password = request.data.get("password")

        if not uid or not token or not password:
            return Response(
                {"message": "UID, token and password are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id, is_active=True)
        except (ValueError, TypeError, OverflowError, User.DoesNotExist):
            return Response(
                {"message": "Invalid or expired reset link."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not default_token_generator.check_token(user, token):
            return Response(
                {"message": "Invalid or expired reset link."},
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
        user.save()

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
