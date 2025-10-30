from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

app_name = 'finance'

router = DefaultRouter()
router.register(r'currencies', views.CurrencyViewSet, basename='currency')
router.register(r'payment-methods', views.PaymentMethodViewSet, basename='payment-method')
router.register(r'account-categories', views.AccountCategoryViewSet, basename='account-category')
router.register(r'accounts', views.AccountViewSet, basename='account')
router.register(r'settings', views.BranchFinanceSettingsViewSet, basename='finance-settings')

urlpatterns = [
    path('', include(router.urls)),
]