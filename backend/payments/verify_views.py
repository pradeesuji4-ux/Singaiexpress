import json
import stripe
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

from django.conf import settings
from django.db import transaction, IntegrityError
from django.utils import timezone

from rest_framework import permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response

from account.models import BillingAddress, OrderModel, OrderItem
from product.models import Product


def _auto_refund(intent):
    """Money was taken but order cannot be fulfilled: refund immediately."""
    try:
        stripe.Refund.create(
            payment_intent=intent.id,
            idempotency_key=f"autorefund-{intent.id}",
        )
    except stripe.StripeError:
        pass


class VerifyPaymentView(APIView):
    permission_classes = [permissions.IsAuthenticated]



    def post(self, request):
        stripe.api_key = settings.STRIPE_TEST_SECRET_KEY
        if not settings.STRIPE_TEST_SECRET_KEY:
            return Response({"detail": "Stripe is not configured."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        intent_id = request.data.get("payment_intent_id")
        if not intent_id or not isinstance(intent_id, str):
            return Response({"detail": "PaymentIntent ID is required."}, status=status.HTTP_400_BAD_REQUEST)


        try:
            intent = stripe.PaymentIntent.retrieve(intent_id)
        except stripe.StripeError:
            return Response({"detail": "Unable to verify payment with Stripe."}, status=status.HTTP_502_BAD_GATEWAY)

        if intent.status != "succeeded":
            return Response({"detail": "Payment has not succeeded."}, status=status.HTTP_400_BAD_REQUEST)
        metadata = intent.metadata.to_dict()
        if metadata.get("user_id") != str(request.user.id):
            return Response({"detail": "Payment does not belong to this user."}, status=status.HTTP_403_FORBIDDEN)
        if intent.currency.lower() != "inr" or intent.amount_received <= 0:
            return Response({"detail": "Invalid payment amount or currency."}, status=status.HTTP_400_BAD_REQUEST)

        existing = OrderModel.objects.filter(payment_reference=intent.id).first()
        if existing:
            if existing.user_id != request.user.id:
                return Response({"detail": "Payment reference conflict."}, status=status.HTTP_403_FORBIDDEN)
            return Response({"success": True, "message": "Order already created.", "order_id": existing.id, "amount": str(existing.total_price)}, status=status.HTTP_200_OK)

        try:
            address_id = int(metadata.get("address_id"))
            address = BillingAddress.objects.get(pk=address_id, user=request.user)
        except (TypeError, ValueError, BillingAddress.DoesNotExist):
            _auto_refund(intent)
            return Response({"detail": "Delivery address not found. Your payment has been refunded."}, status=status.HTTP_404_NOT_FOUND)


        # Accept new cart metadata and old single-product PaymentIntents.
        try:
            if metadata.get("items_json"):
                metadata_items = json.loads(metadata.get("items_json"))
            else:
                metadata_items = [{
                    "product_id": metadata.get("product_id"),
                    "quantity": metadata.get("quantity", 1),
                }]
            if not isinstance(metadata_items, list) or not metadata_items or len(metadata_items) > 20:
                raise ValueError("invalid items")
            normalized = []
            for item in metadata_items:
                if isinstance(item, (list, tuple)):
                    pid = int(item[0])
                    qty = int(item[1])
                    metadata_price = item[2] if len(item) > 2 else None
                    metadata_name = None
                else:  # legacy metadata format
                    pid = int(item.get("product_id"))
                    qty = int(item.get("quantity", 1))
                    metadata_price = item.get("unit_price")
                    metadata_name = item.get("product_name")
                if qty < 1 or qty > 20:
                    raise ValueError("invalid quantity")
                normalized.append((pid, qty, metadata_price, metadata_name))
        except (TypeError, ValueError, json.JSONDecodeError):
            _auto_refund(intent)
            return Response({"detail": "Invalid payment metadata. Your payment has been refunded."}, status=status.HTTP_400_BAD_REQUEST)


        # Merge duplicate product IDs before checking stock.
        merged = {}
        for pid, qty, metadata_price, metadata_name in normalized:
            if pid in merged:
                old_qty, old_price, old_name = merged[pid]
                if old_price != metadata_price or old_name != metadata_name:
                    _auto_refund(intent)
                    return Response(
                        {"detail": "Inconsistent payment metadata. Refund initiated."},
                        status=status.HTTP_400_BAD_REQUEST
                    )
                merged[pid] = (old_qty + qty, old_price, old_name)
            else:
                merged[pid] = (qty, metadata_price, metadata_name)

        if any(qty > 20 for qty, _, _ in merged.values()):
            _auto_refund(intent)
            return Response(
                {"detail": "Payment quantity limit exceeded. Refund initiated."},
                status=status.HTTP_400_BAD_REQUEST
            )

        normalized = [
            (pid, qty, price, name)
            for pid, (qty, price, name) in merged.items()
        ]

        try:
            with transaction.atomic():
                product_ids = [row[0] for row in normalized]
                locked_products = list(Product.objects.select_for_update().filter(id__in=product_ids))
                products = {p.id: p for p in locked_products}
                if len(products) != len(set(product_ids)):
                    transaction.on_commit(lambda: _auto_refund(intent))
                    return Response({"detail": "One or more products no longer exist. Your payment has been refunded."}, status=status.HTTP_404_NOT_FOUND)

                total = Decimal("0.00")
                order_item_data = []
                for pid, qty, metadata_price, metadata_name in normalized:
                    product = products[pid]
                    if not product.is_active:
                        transaction.on_commit(lambda: _auto_refund(intent))
                        return Response({"detail": f"{product.name} is no longer available. Your payment has been refunded."}, status=status.HTTP_409_CONFLICT)
                    if product.stock < qty:
                        transaction.on_commit(lambda: _auto_refund(intent))
                        return Response({"detail": f"Insufficient stock for {product.name}. Your payment has been refunded."}, status=status.HTTP_409_CONFLICT)
                    try:
                        price = Decimal(
                            str(metadata_price if metadata_price is not None else product.price)
                        ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
                    except (InvalidOperation, TypeError, ValueError):
                        transaction.on_commit(lambda: _auto_refund(intent))
                        return Response(
                            {"detail": "Invalid item price. Refund initiated."},
                            status=status.HTTP_400_BAD_REQUEST
                        )

                    if not price.is_finite() or price <= 0:
                        transaction.on_commit(lambda: _auto_refund(intent))
                        return Response(
                            {"detail": "Invalid item price. Refund initiated."},
                            status=status.HTTP_400_BAD_REQUEST
                        )
                    line_total = (price * qty).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
                    total += line_total
                    order_item_data.append({"product": product, "name": metadata_name or product.name, "qty": qty, "price": price, "line_total": line_total})

                expected_paise = int((total * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))
                if intent.amount_received != expected_paise:
                    transaction.on_commit(lambda: _auto_refund(intent))
                    return Response({"detail": "Payment amount mismatch. Your payment has been refunded."}, status=status.HTTP_400_BAD_REQUEST)

                address_text = (f"{address.name}, {address.house_no}, {address.landmark}, "
                    f"{address.city}, {address.state} - {address.pin_code}, Phone: {address.phone_number}")
                summary = "; ".join(f"{item['name']} x {item['qty']}" for item in order_item_data)
                order = OrderModel.objects.create(
                    user=request.user,
                    name=order_item_data[0]["name"] if len(order_item_data) == 1 else "Multi-item order",
                    ordered_item=summary,
                    payment_reference=intent.id,
                    address=address_text,
                    paid_status=True,
                    status="paid",
                    paid_at=timezone.now(),
                    total_price=total,
                )
                for item in order_item_data:
                    OrderItem.objects.create(
                        order=order,
                        product=item["product"],
                        product_name=item["name"],
                        quantity=item["qty"],
                        unit_price=item["price"],
                        line_total=item["line_total"],
                    )
                    item["product"].stock -= item["qty"]
                    item["product"].save(update_fields=["stock"])

        except IntegrityError:
            existing = OrderModel.objects.filter(payment_reference=intent.id).first()
            if existing and existing.user_id == request.user.id:
                return Response({"success": True, "message": "Order already created.", "order_id": existing.id, "amount": str(existing.total_price)}, status=status.HTTP_200_OK)
            return Response({"detail": "Payment verification conflict. Please contact support."}, status=status.HTTP_409_CONFLICT)


        # Clear purchased items from server-side cart (never break order flow)
        try:
            from cart.models import CartItem
            CartItem.objects.filter(
                cart__user=request.user, product_id__in=product_ids
            ).delete()
        except Exception:
            pass

        return Response({"success": True, "message": "Payment verified and order created.", "order_id": order.id, "amount": str(order.total_price)}, status=status.HTTP_201_CREATED)
