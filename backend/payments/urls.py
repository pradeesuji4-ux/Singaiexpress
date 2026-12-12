from django.urls import path
from payments import views
from payments import modern_views
from payments import verify_views
from payments import saved_cards_views


urlpatterns = [
    path('delete-saved-card/', saved_cards_views.DeleteSavedCardView.as_view(), name='delete-saved-card'),
    path('saved-cards/', saved_cards_views.SavedCardsListView.as_view(), name='saved-cards'),
    path('setup-intent/', saved_cards_views.CreateSetupIntentView.as_view(), name='setup-intent'),
    path('verify-payment/', verify_views.VerifyPaymentView.as_view(), name='verify-payment'),
    path('create-intent/', modern_views.CreatePaymentIntentView.as_view(), name='create-payment-intent'),
    path('test-payment/', views.TestStripeImplementation.as_view()),
    path('create-card/', views.CreateCardTokenView.as_view()),
    path('charge-customer/', views.ChargeCustomerView.as_view()),
    path('update-card/', views.CardUpdateView.as_view()),    
    path('delete-card/', views.DeleteCardView.as_view()),    
    path('card-details/', views.RetrieveCardView.as_view()),
    path('check-token/', views.CheckTokenValidation.as_view()),
]