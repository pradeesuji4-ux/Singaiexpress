from pathlib import Path
from datetime import datetime
import shutil
import sys

ROOT = Path.cwd()
BACKUP = ROOT / "backups" / f"business_setup_step1_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

FILES = [
    "backend/product/models.py",
    "backend/product/serializers.py",
    "backend/product/views.py",
    "backend/product/admin.py",
]

for f in FILES:
    src = ROOT / f
    if not src.exists():
        sys.exit(f"ERROR: Missing file: {f}")

BACKUP.mkdir(parents=True, exist_ok=True)

for f in FILES:
    shutil.copy2(ROOT / f, BACKUP / Path(f).name)

print(f"BACKUP CREATED: {BACKUP}")

# ==================================================
# 1. PRODUCT MODEL
# ==================================================

p = ROOT / "backend/product/models.py"
s = p.read_text()

anchor = "class Product(models.Model):\n"
if "business_type = models.CharField(" not in s:
    if anchor not in s:
        sys.exit("ERROR: Product model anchor not found")

    insert = '''class Product(models.Model):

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
    s = s.replace(anchor, insert, 1)

p.write_text(s)

# ==================================================
# 2. PRODUCT SERIALIZER
# ==================================================

p = ROOT / "backend/product/serializers.py"
s = p.read_text()

anchor = '            "id",\n            "category",\n'
replacement = '            "id",\n            "business_type",\n            "category",\n'

if '"business_type",' not in s:
    if anchor not in s:
        sys.exit("ERROR: Serializer fields anchor not found")
    s = s.replace(anchor, replacement, 1)

p.write_text(s)

# ==================================================
# 3. PRODUCT API BUSINESS FILTER
# ==================================================

p = ROOT / "backend/product/views.py"
s = p.read_text()

anchor = '''        products = Product.objects.filter(
            is_active=True
        )
'''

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

if "BUSINESS TYPE FILTER" not in s:
    if anchor not in s:
        sys.exit("ERROR: ProductView filter anchor not found")
    s = s.replace(anchor, replacement, 1)

p.write_text(s)

# ==================================================
# 4. PRODUCT ADMIN
# ==================================================

p = ROOT / "backend/product/admin.py"
s = p.read_text()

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

if "business_type" not in s:
    if old not in s:
        sys.exit("ERROR: ProductAdmin anchor not found")
    s = s.replace(old, new, 1)

p.write_text(s)

print("\nPATCH SUCCESSFUL")
print("Updated files:")
for f in FILES:
    print(" -", f)

print("\nCreating Django migration...")

backend = ROOT / "backend"

result = shutil.which("python")
if not result:
    sys.exit("ERROR: Python executable not found")

import subprocess

r = subprocess.run(
    [result, "manage.py", "makemigrations", "product"],
    cwd=backend
)

if r.returncode != 0:
    sys.exit("ERROR: makemigrations failed. Source backups are available.")

print("\nApplying migrations...")

r = subprocess.run(
    [result, "manage.py", "migrate"],
    cwd=backend
)

if r.returncode != 0:
    sys.exit("ERROR: migrate failed. Source backups are available.")

print("\nRunning Django system check...")

r = subprocess.run(
    [result, "manage.py", "check"],
    cwd=backend
)

if r.returncode != 0:
    sys.exit("ERROR: Django check failed.")

print("\n==========================================")
print("BUSINESS TYPE BACKEND STEP 1 SUCCESS")
print("==========================================")
print("Backup:", BACKUP)
print("Existing products default to Standard Store.")
print("Business types:")
print("1. daily_needs")
print("2. nightbite")
print("3. standard")
