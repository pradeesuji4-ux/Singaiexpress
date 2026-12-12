from pathlib import Path
from datetime import datetime
import shutil

path = Path("product/serializers.py")
backup_dir = Path("backups")
backup_dir.mkdir(exist_ok=True)

backup = backup_dir / (
    f"product_serializer_before_store_validation_"
    f"{datetime.now().strftime('%Y%m%d_%H%M%S')}.py"
)

shutil.copy2(path, backup)

text = path.read_text()

start_marker = "    # Additional validation\n    def validate(self, attrs):"
end_marker = "\n\n\nclass CategorySerializer"

start = text.find(start_marker)
end = text.find(end_marker, start)

if start == -1 or end == -1:
    print("ERROR: Validation method not found.")
    print("Original file backup:", backup)
    raise SystemExit(1)

new_method = '''    # Additional validation: keep product/category store types aligned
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
'''

path.write_text(text[:start] + new_method + text[end:])

print("======================================")
print("PRODUCT STORE VALIDATION PATCH OK")
print("======================================")
print("Backup:", backup)
