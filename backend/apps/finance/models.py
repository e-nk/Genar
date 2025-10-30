from django.db import models
from django.contrib.auth.models import User
from decimal import Decimal
from apps.branches.models import Branch


class Currency(models.Model):
    """
    Currencies available for the school.
    Each tenant can have multiple currencies, but each branch uses one.
    """
    code = models.CharField(max_length=3)  # KES, USD, EUR
    name = models.CharField(max_length=50)
    symbol = models.CharField(max_length=5)  # KSh, $, €
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name_plural = "Currencies"
        ordering = ['code']
        unique_together = ['code']  # One KES per tenant
    
    def __str__(self):
        return f"{self.code} - {self.name}"


class PaymentMethod(models.Model):
    """Payment methods available per branch (Cash, M-Pesa, Bank, etc.)."""
    
    METHOD_TYPES = [
        ('cash', 'Cash'),
        ('mobile_money', 'Mobile Money'),
        ('bank', 'Bank Transfer'),
        ('cheque', 'Cheque'),
        ('eft', 'EFT'),
        ('in_kind', 'In-Kind'),
    ]
    
    name = models.CharField(max_length=50)
    method_type = models.CharField(max_length=20, choices=METHOD_TYPES)
    is_active = models.BooleanField(default=True)
    requires_reference = models.BooleanField(default=False)
    is_system = models.BooleanField(default=False)
    
    # For future integrations
    api_key = models.CharField(max_length=255, blank=True, null=True)
    api_secret = models.CharField(max_length=255, blank=True, null=True)
    
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name='payment_methods')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['name']
    
    def __str__(self):
        return f"{self.name} ({self.get_method_type_display()})"


class AccountCategory(models.Model):
    """Categories to group accounts (e.g., Banks, Operating Expenses)."""
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name='account_categories')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name_plural = "Account Categories"
        ordering = ['name']
    
    def __str__(self):
        return self.name


class Account(models.Model):
    """Chart of Accounts - tracks all financial accounts."""
    
    ACCOUNT_TYPES = [
        ('asset', 'Asset'),
        ('liability', 'Liability'),
        ('equity', 'Equity'),
        ('income', 'Income'),
        ('expense', 'Expense'),
    ]
    
    ASSET_SUBTYPES = [
        ('current_asset', 'Current Asset'),
        ('non_current_asset', 'Non Current Asset'),
        ('bank', 'Bank'),
        ('cash', 'Cash'),
        ('receivable', 'Receivable'),
    ]
    
    LIABILITY_SUBTYPES = [
        ('current_liability', 'Current Liability'),
        ('non_current_liability', 'Non Current Liability'),
        ('control', 'Control'),
    ]
    
    INCOME_SUBTYPES = [
        ('operating_revenue', 'Operating Revenue'),
        ('non_operating_revenue', 'Non Operating Revenue'),
    ]
    
    EXPENSE_SUBTYPES = [
        ('operating_expense', 'Operating Expense'),
        ('non_operating_expense', 'Non Operating Expense'),
    ]
    
    code = models.CharField(max_length=20)
    name = models.CharField(max_length=200)
    account_type = models.CharField(max_length=20, choices=ACCOUNT_TYPES)
    
    # Subtype depends on account_type
    asset_subtype = models.CharField(max_length=30, choices=ASSET_SUBTYPES, blank=True, null=True)
    liability_subtype = models.CharField(max_length=30, choices=LIABILITY_SUBTYPES, blank=True, null=True)
    income_subtype = models.CharField(max_length=30, choices=INCOME_SUBTYPES, blank=True, null=True)
    expense_subtype = models.CharField(max_length=30, choices=EXPENSE_SUBTYPES, blank=True, null=True)
    equity_subtype = models.CharField(max_length=30, blank=True, null=True)
    
    category = models.ForeignKey(
        AccountCategory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='accounts'
    )
    
    description = models.TextField(blank=True)
    balance = models.DecimalField(max_digits=15, decimal_places=2, default=Decimal('0.00'))
    
    is_active = models.BooleanField(default=True)
    is_system = models.BooleanField(default=False)
    
    branch = models.ForeignKey(Branch, on_delete=models.CASCADE, related_name='accounts')
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_accounts'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['code']
        unique_together = ['code', 'branch']
    
    def __str__(self):
        return f"{self.code} - {self.name}"
    
    def get_subtype_display(self):
        """Get the human-readable subtype."""
        if self.account_type == 'asset' and self.asset_subtype:
            return dict(self.ASSET_SUBTYPES).get(self.asset_subtype)
        elif self.account_type == 'liability' and self.liability_subtype:
            return dict(self.LIABILITY_SUBTYPES).get(self.liability_subtype)
        elif self.account_type == 'income' and self.income_subtype:
            return dict(self.INCOME_SUBTYPES).get(self.income_subtype)
        elif self.account_type == 'expense' and self.expense_subtype:
            return dict(self.EXPENSE_SUBTYPES).get(self.expense_subtype)
        return None


class BranchFinanceSettings(models.Model):
    """Financial settings per branch."""
    branch = models.OneToOneField(
        Branch,
        on_delete=models.CASCADE,
        related_name='finance_settings'
    )
    currency = models.ForeignKey(Currency, on_delete=models.PROTECT)
    
    # Default accounts
    default_receivable_account = models.ForeignKey(
        Account,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='+'
    )
    default_cash_account = models.ForeignKey(
        Account,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='+'
    )
    
    # Invoice settings
    invoice_prefix = models.CharField(max_length=10, default='IN')
    receipt_prefix = models.CharField(max_length=10, default='RC')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Finance Settings - {self.branch.name}"