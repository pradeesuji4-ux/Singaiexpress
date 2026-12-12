from pathlib import Path
from datetime import datetime
import shutil
import sys

file = Path("product/admin.py")
source = file.read_text()

backup = file.with_name(
    f"admin.py.before_cost_update_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
)
shutil.copy2(file, backup)

new_source = '''from django.contrib import admin
from .models import Product, Category


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "business_type",
        "slug",
        "is_active",
        "sort_order",
    )
    list_editable = (
        "is_active",
        "sort_order",
    )
    list_filter = (
        "business_type",
        "is_active",
    )
    search_fields = ("name", "slug")
    ordering = ("business_type", "sort_order", "name")


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "business_type",
        "category",
        "price",
        "total_cost",
        "profit",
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
    readonly_fields = (
        "total_cost",
        "profit",
        "profit_margin",
        "created_at",
        "updated_at",
    )

    fieldsets = (
        ("Product Information", {
            "fields": (
                "business_type",
                "category",
                "name",
                "slug",
                "sku",
                "description",
                "image",
                "is_active",
            )
        }),
        ("Selling & Inventory", {
            "fields": (
                "price",
                "stock",
            )
        }),
        ("Business Cost Management", {
            "fields": (
                "cost_price",
                "packaging_cost",
                "other_cost",
                "total_cost",
                "profit",
                "profit_margin",
            )
        }),
        ("Timestamps", {
            "fields": (
                "created_at",
                "updated_at",
            )
        }),
    )
'''

file.write_text(new_source)

print("SUCCESS: Product Admin cost management configured.")
print("Backup:", backup)
