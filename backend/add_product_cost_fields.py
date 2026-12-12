from pathlib import Path
from datetime import datetime
import shutil
import sys

file = Path("product/models.py")
source = file.read_text()

if "cost_price = models.DecimalField(" in source:
    print("Cost fields already exist. No changes made.")
    sys.exit(0)

anchor = '''    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0.01)]
    )
'''

replacement = anchor + '''
    # Business cost tracking (per product)
    cost_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)]
    )

    packaging_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)]
    )

    other_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)]
    )
'''

if source.count(anchor) != 1:
    print("ERROR: Expected price field block not found exactly once.")
    sys.exit(1)

backup = file.with_name(
    f"models.py.before_cost_patch_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
)
shutil.copy2(file, backup)

source = source.replace(anchor, replacement, 1)

property_anchor = '''    @property
    def is_in_stock(self):
        return self.stock > 0
'''

property_replacement = '''    @property
    def total_cost(self):
        return self.cost_price + self.packaging_cost + self.other_cost

    @property
    def profit(self):
        return self.price - self.total_cost

    @property
    def profit_margin(self):
        if self.price <= 0:
            return 0
        return (self.profit / self.price) * 100

''' + property_anchor

if source.count(property_anchor) != 1:
    print("ERROR: Expected stock property block not found exactly once.")
    shutil.copy2(backup, file)
    sys.exit(1)

source = source.replace(property_anchor, property_replacement, 1)
file.write_text(source)

print("SUCCESS: Cost fields and calculation properties added.")
print("Backup:", backup)
