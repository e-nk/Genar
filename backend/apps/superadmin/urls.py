from django.urls import path
from . import views

app_name = 'superadmin'

urlpatterns = [
    # Health check
    path('health/', views.health_check, name='health'),
		path('cors-test/', views.cors_test, name='cors-test'),
    
    # Authentication
    path('auth/login/', views.LoginView.as_view(), name='login'),
    path('auth/request-otp/', views.RequestOTPView.as_view(), name='request-otp'),  # NEW
    path('auth/verify-otp/', views.VerifyOTPView.as_view(), name='verify-otp'),
    path('auth/logout/', views.LogoutView.as_view(), name='logout'),
    path('auth/setup-authenticator/', views.SetupAuthenticatorView.as_view(), name='setup-authenticator'),
    path('auth/profile/', views.ProfileView.as_view(), name='profile'),

    # Dashboard
    path('dashboard/', views.DashboardView.as_view(), name='dashboard'),
    path('schools/', views.SchoolListView.as_view(), name='school-list'),
    path('schools/<int:school_id>/', views.SchoolDetailView.as_view(), name='school-detail'),

    # School Management
    path('schools/create/', views.CreateSchoolView.as_view(), name='school-create'),
    path('schools/<int:school_id>/action/', views.SchoolActionView.as_view(), name='school-action'),
]