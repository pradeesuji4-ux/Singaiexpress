import json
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
            return Response({"detail": "Stripe is not configured."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)


        try:
            address_id = int(request.data.get("address_id"))
        except (TypeError, ValueError):
            return Response({"detail": "A valid delivery address is required."}, status=status.HTTP_400_BAD_REQUEST)
        address = get_object_or_404(BillingAddress, pk=address_id, user=request.user)


        raw_items = request.data.get("items")

        # No items sent: use the server-side cart
        if raw_items is None and request.data.get("product_id") is None:
            from cart.models import CartItem
            raw_items = [
                {"product_id": ci.product_id, "quantity": ci.quantity}
                for ci in CartItem.objects.filter(cart__user=request.user)
            ]
            if not raw_items:
                return Response({"detail": "Cart is empty."}, status=status.HTTP_400_BAD_REQUEST)

        if raw_items is None:
            # Backward compatibility for the existing single-product checkout.
            try:
                product_id = int(request.data.get("product_id"))
                quantity = int(request.data.get("quantity", 1))
            except (TypeError, ValueError):
                return Response({"detail": "Invalid product or quantity."}, status=status.HTTP_400_BAD_REQUEST)
            raw_items = [{"product_id": product_id, "quantity": quantity}]

        if not isinstance(raw_items, list) or not raw_items or len(raw_items) > 20:
            return Response({"detail": "Cart must contain between 1 and 20 products."}, status=status.HTTP_400_BAD_REQUEST)

        normalized = {}
        for item in raw_items:
            if not isinstance(item, dict):
                return Response({"detail": "Invalid cart item."}, status=status.HTTP_400_BAD_REQUEST)
            try:
                pid = int(item.get("product_id", item.get("product")))
                qty = int(item.get("quantity", item.get("qty", 1)))
            except (TypeError, ValueError):
                return Response({"detail": "Invalid product ID or quantity."}, status=status.HTTP_400_BAD_REQUEST)
            if qty < 1 or qty > 20:
                return Response({"detail": "Each quantity must be between 1 and 20."}, status=status.HTTP_400_BAD_REQUEST)
            normalized[pid] = normalized.get(pid, 0) + qty

        if len(normalized) > 20 or any(q > 20 for q in normalized.values()):
            return Response({"detail": "Cart limits exceeded."}, status=status.HTTP_400_BAD_REQUEST)

        products = Product.objects.filter(id__in=normalized, is_active=True)
        product_map = {p.id: p for p in products}
        if len(product_map) != len(normalized):
            return Response({"detail": "One or more products are unavailable."}, status=status.HTTP_400_BAD_REQUEST)

        items_payload = []
        total = Decimal("0.00")
        for pid, qty in normalized.items():
            product = product_map[pid]
            if product.stock < qty:
                return Response({"detail": f"Insufficient stock for {product.name}."}, status=status.HTTP_409_CONFLICT)
            price = Decimal(str(product.price)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            line_total = (price * qty).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            total += line_total
            items_payload.append([pid, qty, str(price)])

        amount_paise = int(total * 100)
        if amount_paise <= 0:
            return Response({"detail": "Invalid payment amount."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            intent = stripe.PaymentIntent.create(
                amount=amount_paise,
                currency="inr",
                automatic_payment_methods={"enabled": True},
                description=f"ShopVerse order ({len(items_payload)} items)",
                metadata={
                    "user_id": str(request.user.id),
                    "address_id": str(address.id),
                    "items_json": json.dumps(items_payload, separators=(",", ":")),
                },
            )
        except stripe.StripeError as exc:
            import logging
            logging.getLogger(__name__).error(
                "Stripe PaymentIntent creation failed (%s)",
                type(exc).__name__,
            )
            return Response(
                {"detail": "Unable to initialize payment."},
                status=status.HTTP_502_BAD_GATEWAY
            )


        return Response({
            "payment_intent_id": intent.id,
            "client_secret": intent.client_secret,
            "amount": str(total),
            "currency": "inr",
            "items": items_payload,
            "address_id": address.id,
        }, status=status.HTTP_201_CREATED)
