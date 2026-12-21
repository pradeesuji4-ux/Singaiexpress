
from django.db import models
from django.contrib.auth.models import User
from django.core.validators import RegexValidator


# =========================================================
# STRIPE PAYMENT METHOD
# Never store complete card number, CVV or raw card details.
# Stripe should handle all sensitive payment information.
# =========================================================

class StripeModel(models.Model):

    user = models.ForeignKey(
        User,
        related_name="stripe_cards",
        on_delete=models.CASCADE,
        null=True,
        blank=True
    )

    email = models.EmailField(blank=True, null=True)

    name_on_card = models.CharField(
        max_length=200,
        blank=True,
        null=True
    )

    stripe_customer_id = models.CharField(
        max_length=255,
        blank=True,
        null=True
    )

    payment_method_id = models.CharField(
    max_length=255,
    unique=True,
    blank=True,
    null=True
)

    card_brand = models.CharField(
        max_length=50,
        blank=True,
        null=True
    )

    last4 = models.CharField(
        max_length=4,
        blank=True,
        null=True
    )

    exp_month = models.PositiveSmallIntegerField(
        blank=True,
        null=True
    )

    exp_year = models.PositiveSmallIntegerField(
        blank=True,
        null=True
    )

    address_city = models.CharField(
        max_length=120,
        blank=True,
        null=True
    )

    address_country = models.CharField(
        max_length=120,
        blank=True,
        null=True
    )

    address_state = models.CharField(
        max_length=120,
        blank=True,
        null=True
    )

    address_zip = models.CharField(
        max_length=12,
        blank=True,
        null=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.card_brand or 'Card'} ending {self.last4 or '****'}"


# =========================================================
# BILLING / DELIVERY ADDRESS
# =========================================================

class BillingAddress(models.Model):

    user = models.ForeignKey(
        User,
        related_name="billing_addresses",
        on_delete=models.CASCADE,
        null=True,
        blank=True
    )

    name = models.CharField(
        max_length=200
    )

    phone_number = models.CharField(
        max_length=10,
        validators=[
            RegexValidator(
                regex=r"^[6-9]\d{9}$",
                message="Enter a valid 10-digit Indian mobile number."
            )
        ]
    )

    pin_code = models.CharField(
        max_length=6,
        validators=[
            RegexValidator(
                regex=r"^\d{6}$",
                message="PIN code must contain exactly 6 digits."
            )
        ]
    )

    house_no = models.CharField(
        max_length=300
    )

    landmark = models.CharField(
        max_length=120,
        blank=True
    )

    city = models.CharField(
        max_length=120
    )

    state = models.CharField(
        max_length=120
    )

    is_default = models.BooleanField(
        default=False
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = ["-is_default", "-created_at"]

    def __str__(self):
        return f"{self.name} - {self.city}"


# =========================================================
# ORDER
# =========================================================

class OrderModel(models.Model):

    user = models.ForeignKey(
        User,
        related_name="orders",
        on_delete=models.CASCADE,
        null=True,
        blank=True
    )

    business_type = models.CharField(
        max_length=20,
        choices=[
            ("standard", "Standard Store"),
            ("daily_needs", "Daily Needs Express"),
            ("nightbite", "NightBite"),
        ],
        null=True,
        blank=True,
        db_index=True,
    )

    name = models.CharField(
        max_length=120
    )

    ordered_item = models.TextField(
        blank=True,
        default="Not Set"
    )

    # Stripe payment reference only.
    payment_reference = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        unique=True
    )

    address = models.TextField(
        blank=True,
        null=True
    )

    paid_status = models.BooleanField(
        default=False
    )

    paid_at = models.DateTimeField(
        blank=True,
        null=True
    )

    total_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        blank=True,
        null=True
    )

    status = models.CharField(
        max_length=20,
        choices=[
            ("pending", "Pending"),
            ("paid", "Paid"),
            ("shipped", "Shipped"),
            ("delivered", "Delivered"),
            ("cancelled", "Cancelled"),
        ],
        default="paid",
        db_index=True,
    )

    refund_reference = models.CharField(
        max_length=255,
        blank=True,
        null=True,
    )

    is_delivered = models.BooleanField(
        default=False
    )

    delivered_at = models.DateTimeField(
        blank=True,
        null=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Order #{self.id} - {self.name}"



# =========================================================
# USER PROFILE PHOTO
# =========================================================
class UserProfile(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="profile",
    )
    profile_photo = models.ImageField(
        upload_to="profile_photos/",
        blank=True,
        null=True,
    )
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} Profile"


# =========================================================
# ORDER ITEMS (multi-product orders)
# =========================================================
class OrderItem(models.Model):
    order = models.ForeignKey(OrderModel, related_name="items", on_delete=models.CASCADE)
    product = models.ForeignKey("product.Product", related_name="order_items", on_delete=models.SET_NULL, null=True, blank=True)
    product_name = models.CharField(max_length=200)
    quantity = models.PositiveIntegerField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    line_total = models.DecimalField(max_digits=10, decimal_places=2)

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)

        store_types = list(
            self.order.items
            .filter(product__isnull=False)
            .values_list("product__business_type", flat=True)
            .distinct()[:2]
        )

        store_type = store_types[0] if len(store_types) == 1 else None

        if self.order.business_type != store_type:
            OrderModel.objects.filter(pk=self.order_id).update(
                business_type=store_type
            )
            self.order.business_type = store_type

    def __str__(self):
        return f"{self.product_name} x {self.quantity}"


# =========================================================
# STORE MEMBERSHIP - STORE-WISE USER ROLES
# =========================================================

class StoreMembership(models.Model):

    STORE_CHOICES = [
        ("standard", "Standard Store"),
        ("daily_needs", "Daily Needs Express"),
        ("nightbite", "NightBite"),
    ]

    ROLE_CHOICES = [
        ("store_admin", "Store Admin"),
        ("manager", "Manager"),
        ("staff", "Staff"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="store_memberships",
    )

    business_type = models.CharField(
        max_length=20,
        choices=STORE_CHOICES,
        db_index=True,
    )

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["business_type", "role"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "business_type"],
                name="unique_user_store_membership",
            )
        ]

    def __str__(self):
        return f"{self.user.username} - {self.business_type} - {self.role}"


class PasswordResetOTP(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="password_reset_otps",
    )
    otp_hash = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    is_verified = models.BooleanField(default=False)
    verified_at = models.DateTimeField(blank=True, null=True)
    is_used = models.BooleanField(default=False)
    reset_token_hash = models.CharField(
        max_length=255,
        blank=True,
        null=True,
    )
    reset_token_expires_at = models.DateTimeField(
        blank=True,
        null=True,
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Password reset OTP for user {self.user_id}"


class PendingRegistrationOTP(models.Model):
    username = models.CharField(max_length=150, blank=True, null=True)
    email = models.EmailField(db_index=True)
    password_hash = models.CharField(max_length=255, blank=True, null=True)
    otp_hash = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    is_verified = models.BooleanField(default=False)
    completion_token_hash = models.CharField(max_length=255, blank=True, null=True)
    completion_expires_at = models.DateTimeField(blank=True, null=True)
    is_used = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Pending registration for {self.email}"


# =========================================================
# AUTH TOKEN VERSION - SERVER-SIDE JWT REVOCATION
# =========================================================

class AuthTokenVersion(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        primary_key=True,
        related_name="auth_token_version",
    )
    version = models.PositiveIntegerField(default=0)

    def __str__(self):
        return f"{self.user_id}: v{self.version}"


from django.db.models.signals import post_save
from django.dispatch import receiver

@receiver(post_save, sender=OrderModel)
def notify_admin_on_new_order(sender, instance, created, **kwargs):
    if created:
        try:
            from account.order_notify import send_order_alert_emails
            send_order_alert_emails(instance, instance.user.email if instance.user else "")
        except Exception:
            pass
