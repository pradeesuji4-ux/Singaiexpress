
from rest_framework import serializers
from django.utils.text import slugify

from .models import Product, Category


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source="category.name",
        read_only=True,
        allow_null=True,
    )
    category_slug = serializers.CharField(
        source="category.slug",
        read_only=True,
        allow_null=True,
    )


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
            "is_active",
            "stock_status",
            "is_in_stock",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "stock_status",
            "is_in_stock",
            "created_at",
            "updated_at",
        ]

    # Product name validation
    def validate_name(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Product name cannot be empty."
            )

        if len(value) < 2:
            raise serializers.ValidationError(
                "Product name must contain at least 2 characters."
            )

        if len(value) > 200:
            raise serializers.ValidationError(
                "Product name cannot exceed 200 characters."
            )

        return value

    # SKU validation
    def validate_sku(self, value):

        if value is None:
            return value

        value = value.strip().upper()

        if not value:
            return None

        return value

    # Slug validation
    def validate_slug(self, value):

        if value is None:
            return value

        value = slugify(value.strip())

        if not value:
            raise serializers.ValidationError(
                "Invalid product slug."
            )

        return value

    # Price validation
    def validate_price(self, value):

        if value <= 0:
            raise serializers.ValidationError(
                "Price must be greater than zero."
            )

        return value

    # Stock validation
    def validate_stock(self, value):

        if value < 0:
            raise serializers.ValidationError(
                "Stock cannot be negative."
            )

        return value

    # Image validation
    def validate_image(self, value):

        if not value:
            return value

        max_size = 5 * 1024 * 1024

        if value.size > max_size:
            raise serializers.ValidationError(
                "Image size cannot exceed 5 MB."
            )

        allowed_types = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ]

        content_type = getattr(value, "content_type", None)

        if content_type and content_type not in allowed_types:
            raise serializers.ValidationError(
                "Only JPG, PNG and WEBP images are allowed."
            )

        return value

    # Additional validation: keep product/category store types aligned
    def validate(self, attrs):

        name = attrs.get(
            "name",
            getattr(self.instance, "name", "")
        )

        slug = attrs.get(
            "slug",
            getattr(self.instance, "slug", "")
        )

        if name and not slug:
            attrs["slug"] = slugify(name)

        business_type = attrs.get(
            "business_type",
            getattr(self.instance, "business_type", "standard")
        )

        category = attrs.get(
            "category",
            getattr(self.instance, "category", None)
        )

        if category is not None:

            if category.business_type != business_type:
                raise serializers.ValidationError({
                    "category": (
                        f"Category belongs to '{category.business_type}', "
                        f"but this product belongs to '{business_type}'. "
                        "Select a category from the same store."
                    )
                })

            if "category" in attrs and not category.is_active:
                raise serializers.ValidationError({
                    "category": (
                        "Inactive categories cannot be assigned to products."
                    )
                })

        return attrs



class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "business_type", "name", "slug", "description", "sort_order"]


# ==================================================
# ADMIN-ONLY PRODUCT COST SERIALIZER
# ==================================================

class ProductCostSerializer(serializers.ModelSerializer):

    total_cost = serializers.ReadOnlyField()
    profit = serializers.ReadOnlyField()
    profit_margin = serializers.ReadOnlyField()

    class Meta:
        model = Product

        fields = [
            "id",
            "business_type",
            "name",
            "sku",
            "price",
            "cost_price",
            "packaging_cost",
            "other_cost",
            "total_cost",
            "profit",
            "profit_margin",
        ]

        read_only_fields = [
            "id",
            "business_type",
            "name",
            "sku",
            "price",
            "total_cost",
            "profit",
            "profit_margin",
        ]

    def validate_cost_price(self, value):
        if value < 0:
            raise serializers.ValidationError(
                "Cost price cannot be negative."
            )
        return value

    def validate_packaging_cost(self, value):
        if value < 0:
            raise serializers.ValidationError(
                "Packaging cost cannot be negative."
            )
        return value

    def validate_other_cost(self, value):
        if value < 0:
            raise serializers.ValidationError(
                "Other cost cannot be negative."
            )
        return value

    def _encode_image_file(self, img_file):
        if not img_file:
            return None
        try:
            import base64
            img_file.seek(0)
            raw = img_file.read()
            img_file.seek(0)
            ctype = getattr(img_file, "content_type", "image/jpeg") or "image/jpeg"
            return f"data:{ctype};base64,{base64.b64encode(raw).decode('ascii')}"
        except Exception:
            return None

    def create(self, validated_data):
        img_file = validated_data.get("image")
        encoded = self._encode_image_file(img_file)
        if encoded:
            validated_data["image_data"] = encoded
        return super().create(validated_data)

    def update(self, instance, validated_data):
        img_file = validated_data.get("image")
        encoded = self._encode_image_file(img_file)
        if encoded:
            validated_data["image_data"] = encoded
        return super().update(instance, validated_data)

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if getattr(instance, "image_data", ""):
            data["image"] = instance.image_data
        return data
