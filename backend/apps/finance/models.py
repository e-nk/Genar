from django.db import models
from django.contrib.auth.models import User
from decimal import Decimal
from apps.branches.models import Branch
from django.conf import settings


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
    """Chart of Accounts model with hierarchical structure."""
    
    ACCOUNT_TYPES = [
        ('asset', 'Asset'),
        ('liability', 'Liability'),
        ('equity', 'Equity'),
        ('income', 'Income'),
        ('expense', 'Expense'),
    ]
    
    # Asset subtypes (more granular)
    ASSET_SUBTYPES = [
        ('bank', 'Bank'),
        ('cash', 'Cash'),
        ('current_asset', 'Current Asset'),
        ('non_current_asset', 'Non Current Asset'),
        ('receivable', 'Receivable'),
        ('inventory', 'Inventory'),
        ('contra_asset', 'Contra Asset'),
    ]
    
    # Liability subtypes
    LIABILITY_SUBTYPES = [
        ('current_liability', 'Current Liability'),
        ('non_current_liability', 'Non Current Liability'),
        ('payable', 'Payable'),
        ('control', 'Control'),
        ('reconciliation', 'Reconciliation'),
    ]
    
    # Income subtypes
    INCOME_SUBTYPES = [
        ('operating_revenue', 'Operating Revenue'),
        ('non_operating_revenue', 'Non Operating Revenue'),
    ]
    
    # Expense subtypes
    EXPENSE_SUBTYPES = [
        ('operating_expense', 'Operating Expense'),
        ('non_operating_expense', 'Non Operating Expense'),
    ]
    
    # Equity subtypes
    EQUITY_SUBTYPES = [
        ('equity', 'Equity'),
    ]
    
    branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.CASCADE,
        related_name='accounts'
    )
    code = models.CharField(max_length=20)
    name = models.CharField(max_length=255)
    account_type = models.CharField(max_length=20, choices=ACCOUNT_TYPES)
    
    # Hierarchical structure
    parent = models.ForeignKey(
        'self',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='sub_accounts'
    )
    
    # Subtypes based on account type
    asset_subtype = models.CharField(max_length=30, choices=ASSET_SUBTYPES, null=True, blank=True)
    liability_subtype = models.CharField(max_length=30, choices=LIABILITY_SUBTYPES, null=True, blank=True)
    income_subtype = models.CharField(max_length=30, choices=INCOME_SUBTYPES, null=True, blank=True)
    expense_subtype = models.CharField(max_length=30, choices=EXPENSE_SUBTYPES, null=True, blank=True)
    equity_subtype = models.CharField(max_length=30, choices=EQUITY_SUBTYPES, null=True, blank=True)
    
    category = models.ForeignKey(
        'AccountCategory',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='accounts'
    )
    
    description = models.TextField(blank=True)
    balance = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    is_active = models.BooleanField(default=True)
    is_system = models.BooleanField(default=False)
    
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_accounts'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'finance_accounts'
        ordering = ['code']
        unique_together = ['branch', 'code']
        indexes = [
            models.Index(fields=['branch', 'account_type']),
            models.Index(fields=['branch', 'parent']),
            models.Index(fields=['code']),
        ]
    
    def __str__(self):
        return f"{self.code} - {self.name}"
    
    def get_subtype_display(self):
        """Get display name for the subtype based on account type."""
        if self.account_type == 'asset' and self.asset_subtype:
            return dict(self.ASSET_SUBTYPES).get(self.asset_subtype)
        elif self.account_type == 'liability' and self.liability_subtype:
            return dict(self.LIABILITY_SUBTYPES).get(self.liability_subtype)
        elif self.account_type == 'income' and self.income_subtype:
            return dict(self.INCOME_SUBTYPES).get(self.income_subtype)
        elif self.account_type == 'expense' and self.expense_subtype:
            return dict(self.EXPENSE_SUBTYPES).get(self.expense_subtype)
        elif self.account_type == 'equity' and self.equity_subtype:
            return dict(self.EQUITY_SUBTYPES).get(self.equity_subtype)
        return None
    
    def get_full_path(self):
        """Get full hierarchical path of account."""
        if self.parent:
            return f"{self.parent.get_full_path()} > {self.name}"
        return self.name
    
    def get_children_count(self):
        """Get count of direct sub-accounts."""
        return self.sub_accounts.count()
    
    def clean(self):
        """Validate account data."""
        from django.core.exceptions import ValidationError
        
        # Ensure correct subtype is set for account type
        if self.account_type == 'asset' and not self.asset_subtype:
            raise ValidationError('Asset subtype is required for asset accounts.')
        elif self.account_type == 'liability' and not self.liability_subtype:
            raise ValidationError('Liability subtype is required for liability accounts.')
        elif self.account_type == 'income' and not self.income_subtype:
            raise ValidationError('Income subtype is required for income accounts.')
        elif self.account_type == 'expense' and not self.expense_subtype:
            raise ValidationError('Expense subtype is required for expense accounts.')
        
        # Prevent circular parent relationships
        if self.parent:
            parent = self.parent
            while parent:
                if parent == self:
                    raise ValidationError('Cannot create circular parent relationship.')
                parent = parent.parent
        
        # Ensure parent has same account type
        if self.parent and self.parent.account_type != self.account_type:
            raise ValidationError('Sub-account must have the same account type as parent.')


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