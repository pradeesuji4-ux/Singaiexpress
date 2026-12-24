from django.urls import path
from account import views
from account import order_views
from account.superadmin_views import SuperAdminOverviewView, SuperAdminAICopilotView, SuperAdminActionView
from account.auth_session_views import SessionTokenRefreshView, SessionLogoutView

urlpatterns = [
    path('password-reset/', views.PasswordResetRequestView.as_view(), name='password-reset'),
    path('password-reset-verify/', views.PasswordResetVerifyOTPView.as_view(), name='password-reset-verify'),
    path('password-reset-confirm/', views.PasswordResetConfirmView.as_view(), name='password-reset-confirm'),
    path('google-login/', views.GoogleLoginView.as_view(), name='google-login'),
    path('google-register/', views.GoogleRegisterView.as_view(), name='google-register'),
    # User registration & login
    path('register/', views.UserRegisterView.as_view(), name='register-page'),
    path('register-verify/', views.RegisterVerifyOTPView.as_view(), name='register-verify'),
    path('register-complete/', views.RegisterCompleteView.as_view(), name='register-complete'),
    path('login/', views.MyTokenObtainPairView.as_view(), name='login-page'),
    path('token/refresh/', SessionTokenRefreshView.as_view(), name='token-refresh'),
    path('logout/', SessionLogoutView.as_view(), name='logout'),

    # User account
    path('user/<int:pk>/', views.UserAccountDetailsView.as_view(), name='user-details'),
    path('user_update/<int:pk>/', views.UserAccountUpdateView.as_view(), name='user-update'),
    path('user_delete/<int:pk>/', views.UserAccountDeleteView.as_view(), name='user-delete'),

    # Addresses
    path('all-address-details/', views.UserAddressesListView.as_view(), name='all-address-details'),
    path('address-details/<int:pk>/', views.UserAddressDetailsView.as_view(), name='address-details'),
    path('create-address/', views.CreateUserAddressView.as_view(), name='create-address'),
    path('update-address/<int:pk>/', views.UpdateUserAddressView.as_view(), name='update-address-details'),
    path('delete-address/<int:pk>/', views.DeleteUserAddressView.as_view(), name='delete-address'),

    # Orders
    path('all-orders-list/', views.OrdersListView.as_view(), name='all-orders-list'),
    path('change-order-status/<int:pk>/', views.ChangeOrderStatus.as_view(), name='change-order-status'),

    # Stripe cards
    path('stripe-cards/', views.CardsListView.as_view(), name='stripe-cards-list-page'),
    # Order status flow
    path('create-direct-order/', order_views.DirectOrderCreateView.as_view(), name='create-direct-order'),
    path('my-orders/', order_views.MyOrdersView.as_view(), name='my-orders'),
    path('my-orders/<int:pk>/', order_views.MyOrderDetailView.as_view(), name='my-order-detail'),
    path('my-orders/<int:pk>/cancel/', order_views.MyOrderCancelView.as_view(), name='my-order-cancel'),
    path('order-status/<int:pk>/', order_views.UpdateOrderStatusView.as_view(), name='order-status'),

    path('profile-photo/', views.UserProfilePhotoView.as_view(), name='profile-photo'),
    path('superadmin/overview/', SuperAdminOverviewView.as_view(), name='superadmin-overview'),
    path('superadmin/ai-copilot/', SuperAdminAICopilotView.as_view(), name='superadmin-ai-copilot'),
    path('superadmin/action/', SuperAdminActionView.as_view(), name='superadmin-action'),
]
