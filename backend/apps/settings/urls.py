from django.urls import path
from . import views

app_name = 'school'

urlpatterns = [
    # Authentication - Two-step
    path('auth/login/', views.SchoolLoginView.as_view(), name='login'),
    path('auth/verify-otp/', views.SchoolVerifyOTPView.as_view(), name='verify-otp'),
    path('auth/logout/', views.SchoolLogoutView.as_view(), name='logout'),
    path('auth/profile/', views.SchoolProfileView.as_view(), name='profile'),
    
    # Dashboard
    path('dashboard/', views.SchoolDashboardView.as_view(), name='dashboard'),

		# Settings
    path('settings/', views.SchoolSettingsView.as_view(), name='settings'),
    path('branding/', views.SchoolBrandingView.as_view(), name='branding'),
]