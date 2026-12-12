from pathlib import Path
from datetime import datetime
import shutil
import sys

ROOT = Path.cwd()
BACKUP = ROOT / "backups" / f"store_categories_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

FILES = [
    "product/models.py",
    "product/serializers.py",
    "product/admin.py",
    "product/views.py",
]

for file in FILES:
    src = ROOT / file
    if not src.exists():
        print(f"ERROR: Missing file: {file}")
        sys.exit(1)

BACKUP.mkdir(parents=True, exist_ok=True)

for file in FILES:
    src = ROOT / file
    dst = BACKUP / file
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)

print(f"Backup created: {BACKUP}")

# =========================================================
# 1. CATEGORY MODEL
# =========================================================
models_path = ROOT / "product/models.py"
models = models_path.read_text()

old_category = '''class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True)
    description = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name = "Category"
        verbose_name_plural = "Categories"

    def __str__(self):
        return self.name
'''

new_category = '''class Category(models.Model):

    BUSINESS_TYPE_CHOICES = [
        ("daily_needs", "Daily Needs Express"),
        ("nightbite", "NightBite"),
        ("standard", "Standard Store"),
    ]

    business_type = models.CharField(
        max_length=20,
        choices=BUSINESS_TYPE_CHOICES,
        default="standard",
        db_index=True,
    )

    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=120)
    description = models.TextField(blank=True, default="")
    is_active = models.BooleanField(default=True, db_index=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name = "Category"
        verbose_name_plural = "Categories"
        constraints = [
            models.UniqueConstraint(
                fields=["business_type", "name"],
                name="unique_category_name_per_store",
            ),
            models.UniqueConstraint(
                fields=["business_type", "slug"],
                name="unique_category_slug_per_store",
            ),
        ]

    def __str__(self):
        return f"{self.get_business_type_display()} - {self.name}"
'''

if old_category not in models:
    print("ERROR: Category model block not found. No model changes made.")
    sys.exit(1)

models = models.replace(old_category, new_category)
models_path.write_text(models)
print("OK: Category model updated")

# =========================================================
# 2. CATEGORY SERIALIZER
# =========================================================
serializer_path = ROOT / "product/serializers.py"
serializers = serializer_path.read_text()

old_fields = 'fields = ["id", "name", "slug", "description", "sort_order"]'
new_fields = 'fields = ["id", "business_type", "name", "slug", "description", "sort_order"]'

if old_fields not in serializers:
    print("ERROR: CategorySerializer fields not found.")
    sys.exit(1)

serializers = serializers.replace(old_fields, new_fields, 1)
serializer_path.write_text(serializers)
print("OK: Category serializer updated")

# =========================================================
# 3. CATEGORY ADMIN
# =========================================================
admin_path = ROOT / "product/admin.py"
admin = admin_path.read_text()

old_admin = '''@admin.register(Category)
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
'''

new_admin = '''@admin.register(Category)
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
'''

if old_admin not in admin:
    print("ERROR: CategoryAdmin block not found.")
    sys.exit(1)

admin = admin.replace(old_admin, new_admin)
admin_path.write_text(admin)
print("OK: Category admin updated")

# =========================================================
# 4. CATEGORY API STORE FILTER
# =========================================================
views_path = ROOT / "product/views.py"
views = views_path.read_text()

old_view = '''class CategoryListView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        categories = Category.objects.filter(
            is_active=True
        ).order_by("sort_order", "name")

        serializer = CategorySerializer(categories, many=True)

        return Response(serializer.data)
'''

new_view = '''class CategoryListView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        categories = Category.objects.filter(
            is_active=True
        )

        business_type = request.query_params.get("business_type")

        allowed_business_types = [
            "daily_needs",
            "nightbite",
            "standard",
        ]

        if business_type:
            if business_type not in allowed_business_types:
                return Response(
                    {
                        "success": False,
                        "message": "Invalid business type.",
                        "allowed_business_types": allowed_business_types,
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            categories = categories.filter(
                business_type=business_type
            )

        categories = categories.order_by(
            "sort_order",
            "name",
        )

        serializer = CategorySerializer(
            categories,
            many=True,
        )

        return Response(serializer.data)
'''

if old_view not in views:
    print("ERROR: CategoryListView block not found.")
    sys.exit(1)

views = views.replace(old_view, new_view)
views_path.write_text(views)
print("OK: Category API store filtering updated")

print()
print("==========================================")
print("STORE-WISE CATEGORY PATCH COMPLETED")
print("==========================================")
print("Backup:", BACKUP)
print("Next: review code and generate migration")
