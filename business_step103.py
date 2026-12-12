from pathlib import Path
import shutil
import sys

ROOT = Path.cwd()
BACKUP = ROOT / "backups" / "business_setup_20261201_185925"

FILES = [
    "product/models.py",
    "product/serializers.py",
    "product/views.py",
    "product/admin.py",
]

backend = ROOT / "backend"

def restore():
    print("\nRESTORING ORIGINAL SOURCE FILES...")
    for name in FILES:
        src = BACKUP / Path(name).name
        dst = backend / name
        if src.exists():
            shutil.copy2(src, dst)
            print("RESTORED:", name)

try:
    for name in FILES:
        if not (backend / name).exists():
            raise Exception(f"Missing file: {name}")

    if not BACKUP.exists():
        raise Exception("Step 102 backup folder not found")

    # ------------------------------
    # 1. Product Model
    # ------------------------------
    p = backend / "product/models.py"
    s = p.read_text()

    anchor = "class Product(models.Model):"

    if "business_type = models.CharField(" not in s:
        if anchor not in s:
            raise Exception("Product model anchor missing")

        replacement = '''class Product(models.Model):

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
'''

        s = s.replace(anchor, replacement, 1)

    p.write_text(s)

    # ------------------------------
    # 2. Product Serializer
    # ------------------------------
    p = backend / "product/serializers.py"
    s = p.read_text()

    if '"business_type"' not in s:
        anchor = '            "id",\n            "category",'

        if anchor not in s:
            raise Exception("Serializer fields anchor missing")

        s = s.replace(
            anchor,
            '            "id",\n            "business_type",\n            "category",',
            1
        )

    p.write_text(s)

    # ------------------------------
    # 3. Product API Filter
    # ------------------------------
    p = backend / "product/views.py"
    s = p.read_text()

    if "BUSINESS TYPE FILTER" not in s:
        anchor = '''        products = Product.objects.filter(
            is_active=True
        )
'''

        if anchor not in s:
            raise Exception("Product API filter anchor missing")

        replacement = '''        products = Product.objects.filter(
            is_active=True
        )

        # BUSINESS TYPE FILTER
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

            products = products.filter(
                business_type=business_type
            )
'''

        s = s.replace(anchor, replacement, 1)

    p.write_text(s)

    # ------------------------------
    # 4. Product Admin
    # ------------------------------
    p = backend / "product/admin.py"
    s = p.read_text()

    if "business_type" not in s:
        old = '''@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "category",
        "price",
        "stock",
        "is_active",
        "created_at",
    )
    list_editable = (
        "price",
        "stock",
        "is_active",
    )
    list_filter = (
        "category",
        "is_active",
    )
'''

        new = '''@admin.register(Product)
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
'''

        if old not in s:
            raise Exception("Product Admin anchor missing")

        s = s.replace(old, new, 1)

    p.write_text(s)

    print("\nSOURCE PATCH SUCCESS")

    # ------------------------------
    # Validate Django
    # ------------------------------
    import subprocess

    check = subprocess.run(
        ["python", "manage.py", "check"],
        cwd=backend
    )

    if check.returncode != 0:
        raise Exception("Django check failed")

    print("\nSTEP 103 SUCCESS")
    print("Source files patched.")
    print("Database migration NOT applied yet.")

except Exception as e:
    print("\nSTEP 103 FAILED:", e)
    restore()
    sys.exit(1)
