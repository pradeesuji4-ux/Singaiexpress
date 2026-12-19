from celery import shared_task
from django.conf import settings
from django.core.mail import send_mail


@shared_task(
    bind=True,
    autoretry_for=(Exception,),
    retry_kwargs={"max_retries": 2},
    retry_backoff=True,
    retry_jitter=True,
)
def send_registration_otp_email(self, email, otp):
    """Send registration OTP in the background with automatic retries."""
    return send_mail(
        subject="ShopVerse Registration OTP",
        message=(
            "Hello,\\n\\n"
            f"Your ShopVerse registration OTP is: {otp}\\n\\n"
            "This OTP is valid for 30 seconds only.\\n"
            "You have a maximum of 3 attempts.\\n"
            "If you did not request this, please ignore this email."
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[email],
        fail_silently=False,
    )


@shared_task
def celery_test_task():
    return "ShopVerse Celery background task working successfully"
