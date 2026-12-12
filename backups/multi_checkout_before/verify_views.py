import stripe

from decimal import Decimal, ROUND_HALF_UP

from django.conf import settings
from django.db import transaction, IntegrityError
from django.utils import timezone

from rest_framework import permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response

from account.models import BillingAddress, OrderModel
from product.models import Product


class VerifyPaymentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        stripe.api_key = settings.STRIPE_TEST_SECRET_KEY

        if not settings.STRIPE_TEST_SECRET_KEY:
            return Response(
                {"detail": "Stripe is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        intent_id = request.data.get("payment_intent_id")

        if not intent_id or not isinstance(intent_id, str):
            return Response(
                {"detail": "PaymentIntent ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            intent = stripe.PaymentIntent.retrieve(intent_id)
        except stripe.StripeError:
            return Response(
                {"detail": "Unable to verify payment with Stripe."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        if intent.status != "succeeded":
            return Response(
                {"detail": "Payment has not succeeded."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        metadata = intent.metadata

        if metadata.get("user_id") != str(request.user.id):
            return Response(
                {"detail": "Payment does not belong to this user."},
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            product_id = int(metadata.get("product_id"))
            address_id = int(metadata.get("address_id"))
            quantity = int(metadata.get("quantity", 1))
        except (TypeError, ValueError):
            return Response(
                {"detail": "Invalid payment metadata."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not 1 <= quantity <= 20:
            return Response(
                {"detail": "Invalid quantity."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if intent.currency.lower() != "inr":
            return Response(
                {"detail": "Invalid payment currency."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if intent.amount_received <= 0:
            return Response(
                {"detail": "Invalid received payment amount."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        existing = OrderModel.objects.filter(
            payment_reference=intent.id
        ).first()

        if existing:
            if existing.user_id != request.user.id:
                return Response(
                    {"detail": "Payment reference conflict."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            return Response(
                {
                    "success": True,
                    "message": "Order already created.",
                    "order_id": existing.id,
                    "amount": str(existing.total_price),
                },
                status=status.HTTP_200_OK,
            )

        try:
            with transaction.atomic():
                product = Product.objects.select_for_update().get(
                    pk=product_id,
                    is_active=True,
                )

                address = BillingAddress.objects.get(
                    pk=address_id,
                    user=request.user,
                )

                amount = (
                    Decimal(str(product.price)) * quantity
                ).quantize(
                    Decimal("0.01"),
                    rounding=ROUND_HALF_UP,
                )

                expected_paise = int(amount * 100)

                if intent.amount_received != expected_paise:
                    return Response(
                        {"detail": "Payment amount mismatch."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                if product.stock < quantity:
                    return Response(
                        {"detail": "Insufficient stock."},
                        status=status.HTTP_409_CONFLICT,
                    )

                address_text = (
                    f"{address.name}, {address.house_no}, "
                    f"{address.landmark}, {address.city}, "
                    f"{address.state} - {address.pin_code}, "
                    f"Phone: {address.phone_number}"
                )

                order = OrderModel.objects.create(
                    user=request.user,
                    name=product.name,
                    ordered_item=f"{product.name} x {quantity}",
                    payment_reference=intent.id,
                    address=address_text,
                    paid_status=True,
                    paid_at=timezone.now(),
                    total_price=amount,
                )

                product.stock -= quantity
                product.save(update_fields=["stock"])

        except IntegrityError:
            existing = OrderModel.objects.filter(
                payment_reference=intent.id
            ).first()

            if existing and existing.user_id == request.user.id:
                return Response(
                    {
                        "success": True,
                        "message": "Order already created.",
                        "order_id": existing.id,
                        "amount": str(existing.total_price),
                    },
                    status=status.HTTP_200_OK,
                )

            return Response(
                {"detail": "Payment verification conflict. Please contact support."},
                status=status.HTTP_409_CONFLICT,
            )

        except Product.DoesNotExist:
            return Response(
                {"detail": "Product not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        except BillingAddress.DoesNotExist:
            return Response(
                {"detail": "Delivery address not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            {
                "success": True,
                "message": "Payment verified and order created.",
                "order_id": order.id,
                "amount": str(order.total_price),
            },
            status=status.HTTP_201_CREATED,
        )
