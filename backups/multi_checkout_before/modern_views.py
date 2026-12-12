import stripe
from decimal import Decimal, ROUND_HALF_UP

from django.conf import settings
from django.shortcuts import get_object_or_404

from rest_framework import permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response

from account.models import BillingAddress
from product.models import Product


class CreatePaymentIntentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        stripe.api_key = settings.STRIPE_TEST_SECRET_KEY

        if not settings.STRIPE_TEST_SECRET_KEY:
            return Response(
                {"detail": "Stripe is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        try:
            product_id = int(request.data.get("product_id"))
            address_id = int(request.data.get("address_id"))
            quantity = int(request.data.get("quantity", 1))
        except (TypeError, ValueError):
            return Response(
                {"detail": "Invalid product, address or quantity."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if quantity < 1 or quantity > 20:
            return Response(
                {"detail": "Quantity must be between 1 and 20."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        product = get_object_or_404(
            Product,
            pk=product_id,
            is_active=True,
        )

        address = get_object_or_404(
            BillingAddress,
            pk=address_id,
            user=request.user,
        )

        if product.stock < quantity:
            return Response(
                {"detail": "Insufficient stock."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        amount = (
            Decimal(str(product.price)) * quantity
        ).quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP,
        )

        amount_paise = int(amount * 100)

        if amount_paise <= 0:
            return Response(
                {"detail": "Invalid payment amount."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            intent = stripe.PaymentIntent.create(
                amount=amount_paise,
                currency="inr",
                payment_method_types=["card"],
                description=f"Purchase: {product.name}",
                metadata={
                    "user_id": str(request.user.id),
                    "product_id": str(product.id),
                    "address_id": str(address.id),
                    "quantity": str(quantity),
                },
            )

        except stripe.StripeError:
            return Response(
                {"detail": "Unable to initialize payment."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        return Response(
            {
                "payment_intent_id": intent.id,
                "client_secret": intent.client_secret,
                "amount": str(amount),
                "currency": "inr",
                "product_id": product.id,
                "quantity": quantity,
                "address_id": address.id,
            },
            status=status.HTTP_201_CREATED,
        )
