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
