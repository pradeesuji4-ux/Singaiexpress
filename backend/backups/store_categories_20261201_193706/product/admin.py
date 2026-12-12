from django.contrib import admin
from .models import Product, Category


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "slug",
        "is_active",
        "sort_order",
    )
    list_editable = (
        "is_active",
        "sort_order",
    )
    list_filter = ("is_active",)
    search_fields = ("name", "slug")
    ordering = ("sort_order", "name")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "business_type",
        "category",
        "price",
        "stock",
        "is_active",
        "created_at",
    )
    list_editable = (
        "business_type",
        "price",
        "stock",
        "is_active",
    )
    list_filter = (
        "business_type",
        "category",
        "is_active",
    )
    search_fields = (
        "name",
        "sku",
        "description",
    )
    autocomplete_fields = ("category",)
    ordering = ("-created_at",)
    readonly_fields = ("created_at", "updated_at")
