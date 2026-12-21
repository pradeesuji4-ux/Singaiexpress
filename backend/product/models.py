
from decimal import Decimal
from django.db import models
from django.core.validators import MinValueValidator
from django.utils.text import slugify


class Product(models.Model):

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

    # Basic product information
    name = models.CharField(
        max_length=200,
        db_index=True
    )

    slug = models.SlugField(
        max_length=250,
        unique=True,
        blank=True,
        null=True
    )

    sku = models.CharField(
        max_length=100,
        unique=True,
        blank=True,
        null=True
    )

    description = models.TextField(
        blank=True,
        default=""
    )

    # Product price
    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))]
    )

    # Business cost tracking (per product)
    cost_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    packaging_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    other_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    # Inventory
    stock = models.PositiveIntegerField(
        default=0
    )

    # Product image
    image = models.ImageField(
        upload_to="products/",
        blank=True,
        null=True
    )

    image_url = models.URLField(
        max_length=1000,
        blank=True,
        default=""
    )

    # Product status
    is_active = models.BooleanField(
        default=True,
        db_index=True
    )

    # Timestamps
    created_at = models.DateTimeField(
        auto_now_add=True,
        db_index=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )


    category = models.ForeignKey(
        "Category",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="products",
        db_index=True,
    )

    class Meta:

        ordering = ["-created_at"]

        verbose_name = "Product"

        verbose_name_plural = "Products"

        indexes = [
            models.Index(fields=["price"]),
            models.Index(fields=["stock"]),
            models.Index(fields=["is_active", "created_at"]),
        ]

    def save(self, *args, **kwargs):

        if self.name:
            self.name = self.name.strip()

        if self.name and not self.slug:
            base_slug = slugify(self.name)
            slug = base_slug
            counter = 1

            while Product.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1

            self.slug = slug

        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

    @property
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

    @property
    def is_in_stock(self):
        return self.stock > 0

    @property
    def stock_status(self):

        if self.stock == 0:
            return "Out of stock"

        elif self.stock <= 5:
            return "Low stock"

        return "In stock"

class Category(models.Model):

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

