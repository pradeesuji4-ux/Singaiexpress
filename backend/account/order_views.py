from rest_framework import permissions
import stripe
from django.conf import settings
from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from product.models import Product
from .models import OrderModel, OrderItem
from .permissions import CanViewOrders, CanUpdateOrderStatus, allowed_store_types


class OrderError(Exception):
    pass


NEXT_STATUS = {
    # Payment verification, not staff, must move pending -> paid.
    "pending": ["cancelled"],
    "paid": ["shipped", "cancelled"],
    "shipped": ["delivered"],
    "delivered": [],
    "cancelled": [],
}


class OrderItemOutSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ["id", "product", "product_name", "quantity", "unit_price", "line_total"]


class MyOrderSerializer(serializers.ModelSerializer):
    items = OrderItemOutSerializer(many=True, read_only=True)

    class Meta:
        model = OrderModel
        fields = [
            "id", "business_type", "status", "name", "address",
            "paid_status", "paid_at", "total_price",
            "is_delivered", "delivered_at", "created_at", "items",
        ]
        read_only_fields = fields


def cancel_order(order_id):
    """Restore stock + refund via Stripe. All-or-nothing."""
    with transaction.atomic():
        order = OrderModel.objects.select_for_update().get(pk=order_id)
        if order.status not in ("pending", "paid"):
            raise OrderError("This order can no longer be cancelled.")

        if order.paid_status and order.payment_reference:
            stripe.api_key = settings.STRIPE_TEST_SECRET_KEY
            try:
                refund = stripe.Refund.create(
                    payment_intent=order.payment_reference,
                    idempotency_key=f"cancel-refund-{order.id}",
                )
                order.refund_reference = refund.id
            except stripe.StripeError:
                raise OrderError("Refund failed. Please try again or contact support.")

        for item in order.items.all():
            if item.product_id:
                Product.objects.filter(pk=item.product_id).update(
                    stock=F("stock") + item.quantity
                )

        order.status = "cancelled"
        order.save()
        return order


class MyOrdersView(APIView):
    permission_classes = [CanViewOrders]

    def get(self, request):
        qs = OrderModel.objects.filter(user=request.user).prefetch_related("items")
        bt = request.query_params.get("business_type")
        if bt:
            qs = qs.filter(business_type=bt)
        return Response(MyOrderSerializer(qs, many=True).data)


class MyOrderDetailView(APIView):
    permission_classes = [CanViewOrders]

    def get(self, request, pk):
        order = get_object_or_404(OrderModel, pk=pk, user=request.user)
        return Response(MyOrderSerializer(order).data)


class MyOrderCancelView(APIView):
    permission_classes = [CanViewOrders]

    def post(self, request, pk):
        order = get_object_or_404(OrderModel, pk=pk, user=request.user)
        try:
            order = cancel_order(order.pk)
        except OrderError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(MyOrderSerializer(order).data)


class UpdateOrderStatusView(APIView):
    """Staff/Manager/StoreAdmin: move orders through allowed status transitions."""
    permission_classes = [CanUpdateOrderStatus]

    def put(self, request, pk):
        new_status = request.data.get("status")

        if not isinstance(new_status, str) or new_status not in NEXT_STATUS:
            return Response(
                {"detail": "Invalid status.", "allowed": list(NEXT_STATUS)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        stores = allowed_store_types(request.user)
        order_queryset = OrderModel.objects.all()
        if stores is not None:
            order_queryset = order_queryset.filter(business_type__in=stores)

        with transaction.atomic():
            order = get_object_or_404(
                order_queryset.select_for_update(),
                pk=pk,
            )

            if new_status not in NEXT_STATUS[order.status]:
                return Response(
                    {
                        "detail": f"Cannot move from '{order.status}' to '{new_status}'.",
                        "allowed_next": NEXT_STATUS[order.status],
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if new_status == "cancelled":
                try:
                    order = cancel_order(order.pk)
                except OrderError as exc:
                    return Response(
                        {"detail": str(exc)},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            else:
                order.status = new_status
                if new_status == "delivered":
                    order.is_delivered = True
                    order.delivered_at = timezone.now()
                order.save(
                    update_fields=[
                        "status",
                        "is_delivered",
                        "delivered_at",
                    ]
                )

        return Response(MyOrderSerializer(order).data)


class DirectOrderCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        import uuid
        from decimal import Decimal
        from django.db import transaction
        from account.models import OrderModel, OrderItem, BillingAddress
        from product.models import Product

        user = request.user
        data = request.data or {}
        raw_items = data.get("items") or []
        address_id = data.get("address_id")
        payment_method = str(data.get("payment_method") or "COD").strip().upper()
        utr_number = str(data.get("utr_number") or "").strip()
        delivery_area = str(data.get("delivery_area") or "").strip()

        if not raw_items:
            return Response({"detail": "No items selected for order."}, status=status.HTTP_400_BAD_REQUEST)
        if not address_id:
            return Response({"detail": "Please select a delivery address."}, status=status.HTTP_400_BAD_REQUEST)
        if payment_method == "UPI" and len(utr_number) < 6:
            return Response({"detail": "Please enter a valid UPI Reference / UTR number."}, status=status.HTTP_400_BAD_REQUEST)

        addr_obj = BillingAddress.objects.filter(id=address_id, user=user).first()
        if not addr_obj:
            return Response({"detail": "Selected delivery address not found."}, status=status.HTTP_404_NOT_FOUND)

        full_addr = ", ".join(filter(None, [
            getattr(addr_obj, "name", ""),
            getattr(addr_obj, "house_no", ""),
            getattr(addr_obj, "landmark", ""),
            delivery_area,
            getattr(addr_obj, "city", ""),
            getattr(addr_obj, "state", ""),
            str(getattr(addr_obj, "pin_code", "") or ""),
            f"Phone: {getattr(addr_obj, 'phone_number', '')}" if getattr(addr_obj, "phone_number", "") else "",
        ]))

        with transaction.atomic():
            total_amount = Decimal("0.00")
            item_lines = []
            detected_btype = str(data.get("business_type") or "standard")

            for entry in raw_items:
                pid = entry.get("product") or entry.get("id")
                qty = int(entry.get("qty") or entry.get("quantity") or 1)
                if qty < 1:
                    continue
                prod = Product.objects.select_for_update().filter(id=pid).first()
                if not prod:
                    return Response({"detail": f"Product #{pid} not found."}, status=status.HTTP_404_NOT_FOUND)
                if prod.stock < qty:
                    return Response({"detail": f"Only {prod.stock} left for {prod.name}."}, status=status.HTTP_400_BAD_REQUEST)

                detected_btype = prod.business_type or detected_btype
                line_sum = prod.price * qty
                total_amount += line_sum
                item_lines.append(f"{prod.name} x {qty} (₹{line_sum:.0f})")

                prod.stock -= qty
                prod.save(update_fields=["stock"])

            if not item_lines:
                return Response({"detail": "Invalid order items."}, status=status.HTTP_400_BAD_REQUEST)

            shop_labels = {
                "standard": "ShopVerse Marketplace",
                "daily_needs": "SingaiExpress Daily Needs",
                "nightbite": "NightBite Cravings",
            }
            shop_title = shop_labels.get(detected_btype, "SingaiExpress")
            method_tag = f"UPI QR (UTR: {utr_number})" if payment_method == "UPI" else "Cash on Delivery (COD)"
            summary_text = f"[{shop_title}] " + ", ".join(item_lines) + f" | Payment: {method_tag}"
            ref_code = f"{payment_method}-{utr_number or uuid.uuid4().hex[:10].upper()}-{uuid.uuid4().hex[:4].upper()}"

            order = OrderModel.objects.create(
                user=user,
                business_type=detected_btype,
                name=getattr(addr_obj, "name", "") or user.username,
                ordered_item=summary_text,
                payment_reference=ref_code,
                address=full_addr,
                paid_status=(payment_method == "UPI"),
                total_price=total_amount,
                status="paid" if payment_method == "UPI" else "pending",
            )
            for entry in raw_items:
                pid = entry.get("product") or entry.get("id")
                qty = int(entry.get("qty") or entry.get("quantity") or 1)
                prod = Product.objects.filter(id=pid).first()
                if prod and qty >= 1:
                    OrderItem.objects.create(
                        order=order,
                        product=prod,
                        product_name=prod.name,
                        quantity=qty,
                        unit_price=prod.price,
                        line_total=prod.price * qty,
                    )

        return Response({
            "success": True,
            "order_id": order.id,
            "shop_name": shop_title,
            "items_summary": ", ".join(item_lines),
            "amount": float(total_amount),
            "payment_method": method_tag,
            "status": order.status,
        }, status=status.HTTP_201_CREATED)
