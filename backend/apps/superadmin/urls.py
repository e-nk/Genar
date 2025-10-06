from django.urls import path
from . import views

app_name = 'superadmin'

urlpatterns = [
    # Health check
    path('health/', views.health_check, name='health'),
    
    # Authentication
    path('auth/login/', views.LoginView.as_view(), name='login'),
    path('auth/verify-otp/', views.VerifyOTPView.as_view(), name='verify-otp'),
    path('auth/logout/', views.LogoutView.as_view(), name='logout'),
    path('auth/setup-authenticator/', views.SetupAuthenticatorView.as_view(), name='setup-authenticator'),
    path('auth/profile/', views.ProfileView.as_view(), name='profile'),
]