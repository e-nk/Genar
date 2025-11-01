
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    CurrencyViewSet,
    PaymentMethodViewSet,
    AccountCategoryViewSet,
    AccountViewSet,
    AccountTypeViewSet,
    BranchFinanceSettingsViewSet,
    OptionalFeeItemViewSet,
    FeeStructureViewSet,
    AcademicSessionViewSet,
    FeeItemViewSet,
    FeeStructureOptionalItemViewSet,
    StudentOptionalFeeViewSet,
)

router = DefaultRouter()
router.register(r'currencies', CurrencyViewSet, basename='currency')
router.register(r'payment-methods', PaymentMethodViewSet, basename='payment-method')
router.register(r'account-categories', AccountCategoryViewSet, basename='account-category')
router.register(r'account-types', AccountTypeViewSet, basename='account-type')
router.register(r'accounts', AccountViewSet, basename='account')
router.register(r'settings', BranchFinanceSettingsViewSet, basename='finance-settings')

# Fee Management
router.register(r'optional-fee-items', OptionalFeeItemViewSet, basename='optional-fee-item')
router.register(r'fee-structures', FeeStructureViewSet, basename='fee-structure')
router.register(r'academic-sessions', AcademicSessionViewSet, basename='academic-session')
router.register(r'fee-items', FeeItemViewSet, basename='fee-item')
router.register(r'structure-optional-items', FeeStructureOptionalItemViewSet, basename='structure-optional-item')
router.register(r'student-optional-fees', StudentOptionalFeeViewSet, basename='student-optional-fee')

urlpatterns = [
    path('', include(router.urls)),
]