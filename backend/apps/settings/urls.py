from django.urls import path
from . import views

app_name = 'school'

urlpatterns = [
    # Authentication
    path('auth/login/', views.SchoolLoginView.as_view(), name='login'),
    path('auth/logout/', views.SchoolLogoutView.as_view(), name='logout'),
    path('auth/profile/', views.SchoolProfileView.as_view(), name='profile'),
    
    # Dashboard
    path('dashboard/', views.SchoolDashboardView.as_view(), name='dashboard'),
]