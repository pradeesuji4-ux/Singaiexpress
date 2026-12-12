from django.contrib import admin
from .models import StripeModel, BillingAddress, OrderModel


@admin.register(StripeModel)
class StripeModelAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "email",
        "name_on_card",
        "user",
        "stripe_customer_id",
        "payment_method_id",
        "card_brand",
        "last4",
        "exp_month",
        "exp_year",
        "created_at",
    )

    readonly_fields = ("created_at", "updated_at")


@admin.register(BillingAddress)
class BillingAddressModelAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "user",
        "phone_number",
        "pin_code",
        "city",
        "state",
        "is_default",
    )

    list_filter = ("state", "city", "is_default")
    search_fields = ("name", "phone_number", "pin_code", "city", "user__username")


@admin.register(OrderModel)
class OrderModelAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "payment_reference",
        "address",
        "paid_status",
        "paid_at",
        "total_price",
        "is_delivered",
        "delivered_at",
        "user",
    )

    list_filter = ("paid_status", "is_delivered", "paid_at")
    search_fields = ("name", "payment_reference", "user__username")
