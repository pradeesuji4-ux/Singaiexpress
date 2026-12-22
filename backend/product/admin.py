import base64
from django.contrib import admin
from .models import Product, Category

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "business_type", "slug", "is_active", "sort_order")
    list_filter = ("business_type", "is_active")
    search_fields = ("name", "slug")

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "business_type", "category", "price", "stock", "is_active", "created_at")
    list_filter = ("business_type", "is_active", "category")
    search_fields = ("name", "sku")
    list_editable = ("business_type", "price", "stock", "is_active")

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        img_file = request.FILES.get("image")
        if img_file:
            try:
                img_file.seek(0)
                raw = img_file.read()
                ctype = getattr(img_file, "content_type", "image/jpeg") or "image/jpeg"
                b64_str = f"data:{ctype};base64,{base64.b64encode(raw).decode('ascii')}"
                obj.image_data = b64_str
                obj.save(update_fields=["image_data"])
            except Exception:
                pass
