from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import F

from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework_simplejwt.serializers import TokenRefreshSerializer
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import RefreshToken

from .models import AuthTokenVersion


def get_current_auth_version(user):
    record, _ = AuthTokenVersion.objects.get_or_create(
        user_id=user.pk,
        defaults={"version": 0},
    )
    return record.version


def bump_auth_version(user):
    with transaction.atomic():
        record, _ = AuthTokenVersion.objects.get_or_create(
            user_id=user.pk,
            defaults={"version": 0},
        )
        AuthTokenVersion.objects.filter(user_id=user.pk).update(
            version=F("version") + 1
        )
        record.refresh_from_db()
        return record.version


class VersionedJWTAuthentication(JWTAuthentication):
    def get_user(self, validated_token):
        user = super().get_user(validated_token)
        try:
            token_version = int(validated_token.get("auth_version", -1))
        except (TypeError, ValueError):
            raise InvalidToken("Invalid authentication token version.")

        if token_version != get_current_auth_version(user):
            raise InvalidToken("Session expired. Please sign in again.")
        return user


class VersionedTokenRefreshSerializer(TokenRefreshSerializer):
    def validate(self, attrs):
        try:
            refresh = RefreshToken(attrs["refresh"])
            user_id = refresh.get(api_settings.USER_ID_CLAIM)
            token_version = int(refresh.get("auth_version", -1))
        except Exception:
            raise InvalidToken("Invalid refresh token.")

        if not user_id:
            raise InvalidToken("Invalid refresh token.")

        if not User.objects.filter(pk=user_id, is_active=True).exists():
            raise InvalidToken("User account is inactive or unavailable.")

        current_version = (
            AuthTokenVersion.objects.filter(user_id=user_id)
            .values_list("version", flat=True)
            .first()
        )
        if current_version is None:
            current_version = 0

        if token_version != current_version:
            raise InvalidToken("Session expired. Please sign in again.")

        return super().validate(attrs)
