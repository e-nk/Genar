# backend/apps/finance/urls.py

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    # Existing views
    CurrencyViewSet,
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

    # New views
    PaymentMethodViewSet,
    TaxViewSet,
    InvoiceViewSet,
    ReceiptViewSet,

    # Term Fee Items views
    TermFeeItemsView,
    TermFeeItemDetailView,

    # Invoice generation
    GenerateInvoicesView,
)

router = DefaultRouter()

# Currency & Settings
router.register(r'currencies', CurrencyViewSet, basename='currency')
router.register(r'settings', BranchFinanceSettingsViewSet, basename='finance-settings')

# Chart of Accounts
router.register(r'account-categories', AccountCategoryViewSet, basename='account-category')
router.register(r'account-types', AccountTypeViewSet, basename='account-type')
router.register(r'accounts', AccountViewSet, basename='account')

# Fee Management
router.register(r'optional-fee-items', OptionalFeeItemViewSet, basename='optional-fee-item')
router.register(r'fee-structures', FeeStructureViewSet, basename='fee-structure')
router.register(r'academic-sessions', AcademicSessionViewSet, basename='academic-session')
router.register(r'fee-items', FeeItemViewSet, basename='fee-item')
router.register(r'structure-optional-items', FeeStructureOptionalItemViewSet, basename='structure-optional-item')
router.register(r'student-optional-fees', StudentOptionalFeeViewSet, basename='student-optional-fee')

# Payment & Invoicing (NEW)
router.register(r'payment-methods', PaymentMethodViewSet, basename='payment-method')
router.register(r'taxes', TaxViewSet, basename='tax')
router.register(r'invoices', InvoiceViewSet, basename='invoice')
router.register(r'receipts', ReceiptViewSet, basename='receipt')

urlpatterns = [
    path('', include(router.urls)),

    # Term-based fee items (maps terms to sessions)
    path(
        'fee-structures/<int:structure_id>/sessions/<int:term_id>/fee-items/',
        TermFeeItemsView.as_view(),
        name='term-fee-items'
    ),
    path(
        'fee-structures/<int:structure_id>/sessions/<int:term_id>/fee-items/<int:item_id>/',
        TermFeeItemDetailView.as_view(),
        name='term-fee-item-detail'
    ),

    # Invoice generation
    path(
        'invoices/generate/',
        GenerateInvoicesView.as_view(),
        name='generate-invoices'
    ),
]