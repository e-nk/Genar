
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    AccountTypeViewSet,
    CurrencyViewSet,
    PaymentMethodViewSet,
    AccountCategoryViewSet,
    AccountViewSet,
    BranchFinanceSettingsViewSet
)

router = DefaultRouter()
router.register(r'currencies', CurrencyViewSet, basename='currency')
router.register(r'payment-methods', PaymentMethodViewSet, basename='payment-method')
router.register(r'account-categories', AccountCategoryViewSet, basename='account-category')
router.register(r'account-types', AccountTypeViewSet, basename='account-type')
router.register(r'accounts', AccountViewSet, basename='account')
router.register(r'settings', BranchFinanceSettingsViewSet, basename='finance-settings')

urlpatterns = [
    path('', include(router.urls)),
]