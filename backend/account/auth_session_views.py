from django.contrib.auth import get_user_model

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenRefreshView

from .token_security import (VersionedTokenRefreshSerializer, bump_auth_version, get_current_auth_version)


class SessionTokenRefreshView(TokenRefreshView):
    permission_classes = [AllowAny]
    serializer_class = VersionedTokenRefreshSerializer


class SessionLogoutView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        raw = request.data.get("refresh")
        if not isinstance(raw, str) or not raw.strip():
            return Response(
                {"detail": "Refresh token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            token = RefreshToken(raw.strip())
            user_id = token.get("user_id")
            user = get_user_model().objects.filter(
                pk=user_id, is_active=True
            ).first()
            if user is None:
                raise TokenError("Unknown user.")

            try:
                token_version = int(token.get("auth_version", -1))
            except (TypeError, ValueError):
                raise TokenError("Invalid token version.")

            if token_version != get_current_auth_version(user):
                raise TokenError("Stale refresh token.")

            bump_auth_version(user)
        except (TokenError, TypeError, ValueError):
            return Response(
                {"detail": "Invalid or expired refresh token."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {"detail": "Logged out successfully."},
            status=status.HTTP_205_RESET_CONTENT,
        )
