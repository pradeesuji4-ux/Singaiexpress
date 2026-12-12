import stripe

from django.conf import settings
from django.db import transaction

from rest_framework import permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response

from account.models import StripeModel


def get_stripe_customer(user):
    existing = StripeModel.objects.filter(
        user=user,
        stripe_customer_id__isnull=False
    ).exclude(
        stripe_customer_id=""
    ).first()

    if existing:
        return existing.stripe_customer_id

    customer = stripe.Customer.create(
        email=user.email,
        name=user.username,
        metadata={"user_id": str(user.id)}
    )

    StripeModel.objects.create(
        user=user,
        email=user.email,
        name_on_card="",
        stripe_customer_id=customer.id
    )

    return customer.id


class CreateSetupIntentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        stripe.api_key = settings.STRIPE_TEST_SECRET_KEY

        if not stripe.api_key:
            return Response(
                {"detail": "Stripe is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        try:
            customer_id = get_stripe_customer(request.user)

            setup_intent = stripe.SetupIntent.create(
                customer=customer_id,
                payment_method_types=["card"],
                usage="off_session",
                metadata={"user_id": str(request.user.id)}
            )

            return Response({
                "setup_intent_id": setup_intent.id,
                "client_secret": setup_intent.client_secret,
                "customer_id": customer_id,
            }, status=status.HTTP_201_CREATED)

        except stripe.StripeError:
            return Response(
                {"detail": "Unable to initialize card setup."},
                status=status.HTTP_502_BAD_GATEWAY
            )


class SavedCardsListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        stripe.api_key = settings.STRIPE_TEST_SECRET_KEY

        record = StripeModel.objects.filter(
            user=request.user,
            stripe_customer_id__isnull=False
        ).exclude(
            stripe_customer_id=""
        ).first()

        if not record:
            return Response({"cards": []})

        try:
            methods = stripe.PaymentMethod.list(
                customer=record.stripe_customer_id,
                type="card"
            )

            cards = []

            for pm in methods.data:
                card = pm.card

                local_card, _ = StripeModel.objects.update_or_create(
                    payment_method_id=pm.id,
                    defaults={
                        "user": request.user,
                        "email": request.user.email,
                        "stripe_customer_id": record.stripe_customer_id,
                        "card_brand": card.brand,
                        "last4": card.last4,
                        "exp_month": card.exp_month,
                        "exp_year": card.exp_year,
                    }
                )

                cards.append({
                    "id": local_card.id,
                    "payment_method_id": pm.id,
                    "brand": card.brand,
                    "last4": card.last4,
                    "exp_month": card.exp_month,
                    "exp_year": card.exp_year,
                })

            return Response({"cards": cards})

        except stripe.StripeError:
            return Response(
                {"detail": "Unable to retrieve saved cards."},
                status=status.HTTP_502_BAD_GATEWAY
            )


class DeleteSavedCardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        stripe.api_key = settings.STRIPE_TEST_SECRET_KEY

        pm_id = request.data.get("payment_method_id")

        if not pm_id:
            return Response(
                {"detail": "Payment method ID is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        local_card = StripeModel.objects.filter(
            user=request.user,
            payment_method_id=pm_id
        ).first()

        if not local_card:
            return Response(
                {"detail": "Saved card not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            # Confirm the payment method belongs to this user's customer
            pm = stripe.PaymentMethod.retrieve(pm_id)

            if pm.customer != local_card.stripe_customer_id:
                return Response(
                    {"detail": "Card ownership verification failed."},
                    status=status.HTTP_403_FORBIDDEN
                )

            stripe.PaymentMethod.detach(pm_id)

            local_card.delete()

            return Response({
                "success": True,
                "message": "Saved card removed."
            })

        except stripe.StripeError:
            return Response(
                {"detail": "Unable to remove saved card."},
                status=status.HTTP_502_BAD_GATEWAY
            )
