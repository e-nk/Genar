from django.urls import path
from . import views

app_name = 'school'

urlpatterns = [
    # Authentication - Two-step
    path('auth/login/', views.SchoolLoginView.as_view(), name='login'),
    path('auth/verify-otp/', views.SchoolVerifyOTPView.as_view(), name='verify-otp'),
    path('auth/logout/', views.SchoolLogoutView.as_view(), name='logout'),
    path('auth/profile/', views.SchoolProfileView.as_view(), name='profile'),
    path('auth/change-password/', views.ChangePasswordView.as_view(), name='change-password'),
    path('auth/forgot-password/', views.ForgotPasswordView.as_view(), name='forgot-password'),
    path('auth/verify-reset-otp/', views.VerifyResetOTPView.as_view(), name='verify-reset-otp'),
    path('auth/reset-password/', views.ResetPasswordView.as_view(), name='reset-password'),

    # Employee Invite / Setup Password (Public)
    path('auth/validate-invite/<str:token>/', views.ValidateInviteTokenView.as_view(), name='validate-invite'),
    path('auth/setup-password/<str:token>/', views.SetupPasswordView.as_view(), name='setup-password'),
    path('auth/resend-invite/<int:employee_id>/', views.ResendInviteView.as_view(), name='resend-invite'),

    # Authenticator Setup
    path('auth/setup-authenticator/', views.SetupAuthenticatorView.as_view(), name='setup-authenticator'),
    path('auth/verify-authenticator/', views.VerifyAuthenticatorView.as_view(), name='verify-authenticator'),
    path('auth/disable-authenticator/', views.DisableAuthenticatorView.as_view(), name='disable-authenticator'),
    path('auth/authenticator-status/', views.GetAuthenticatorStatusView.as_view(), name='authenticator-status'),

    # Dashboard
    path('dashboard/', views.SchoolDashboardView.as_view(), name='dashboard'),

    # Settings
    path('settings/', views.SchoolSettingsView.as_view(), name='settings'),
    path('branding/', views.SchoolBrandingView.as_view(), name='branding'),

    # Branches
    path('branches/', views.SchoolBranchesView.as_view(), name='branches'),
    path('branches/switch/', views.SwitchBranchView.as_view(), name='switch-branch'),

    # School Info
    path('settings/school-info/', views.SchoolInfoView.as_view(), name='school-info'),

    # Profile
    path('profile/my-children/', views.MyChildrenView.as_view(), name='my-children'),
]