from rest_framework import serializers
from django.utils.text import slugify
from .models import Product, Category


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "business_type", "name", "slug", "description", "is_active", "sort_order"]


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True, allow_null=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True, allow_null=True)
    image_data = serializers.CharField(required=False, allow_blank=True, default="")
    stock_status = serializers.ReadOnlyField()
    is_in_stock = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = [
            "id",
            "business_type",
            "category",
            "category_name",
            "category_slug",
            "name",
            "slug",
            "sku",
            "description",
            "price",
            "stock",
            "image",
            "image_data",
            "is_active",
            "stock_status",
            "is_in_stock",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "stock_status", "is_in_stock", "created_at", "updated_at"]

    def to_representation(self, instance):
        data = super().to_representation(instance)
        try:
            img_data = getattr(instance, "image_data", "") or ""
            if isinstance(img_data, str) and img_data.startswith("data:image"):
                data["image"] = img_data
                data["image_data"] = img_data
        except Exception:
            pass
        return data

    def validate_name(self, value):
        value = (value or "").strip()
        if len(value) < 2:
            raise serializers.ValidationError("Product name must contain at least 2 characters.")
        return value

    def validate_sku(self, value):
        if not value:
            return None
        return value.strip().upper() or None

    def validate_slug(self, value):
        if not value:
            return None
        return slugify(value.strip()) or None

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError("Price must be greater than zero.")
        return value

    def validate_stock(self, value):
        if value < 0:
            raise serializers.ValidationError("Stock cannot be negative.")
        return value


class ProductCostSerializer(serializers.ModelSerializer):
    total_cost = serializers.ReadOnlyField()
    profit = serializers.ReadOnlyField()
    profit_margin = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = [
            "id", "business_type", "name", "price",
            "cost_price", "packaging_cost", "other_cost",
            "total_cost", "profit", "profit_margin", "stock",
        ]
        read_only_fields = ["id", "business_type", "name", "price", "total_cost", "profit", "profit_margin", "stock"]
