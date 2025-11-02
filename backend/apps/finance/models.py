from django.db import models
from django.contrib.auth.models import User
from decimal import Decimal
from apps.branches.models import Branch
from django.conf import settings
from django.core.exceptions import ValidationError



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
    
class AccountType(models.Model):
    """Dynamic account subtypes that can be managed from UI."""
    
    TYPE_CATEGORIES = [
        ('asset', 'Asset'),
        ('liability', 'Liability'),
        ('equity', 'Equity'),
        ('income', 'Income'),
        ('expense', 'Expense'),
    ]
    
    category = models.CharField(max_length=20, choices=TYPE_CATEGORIES)
    code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    is_system = models.BooleanField(default=False)
    
    branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.CASCADE,
        related_name='account_types',
        null=True,
        blank=True
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'finance_account_types'
        ordering = ['category', 'name']
        unique_together = ['branch', 'code']
    
    def __str__(self):
        return f"{self.name} ({self.get_category_display()})"

    
class Account(models.Model):
    """Chart of Accounts model with hierarchical structure."""
    
    ACCOUNT_TYPES = [
        ('asset', 'Asset'),
        ('liability', 'Liability'),
        ('equity', 'Equity'),
        ('income', 'Income'),
        ('expense', 'Expense'),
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
    
    # NEW: Use AccountType instead of hardcoded choices
    account_subtype = models.ForeignKey(
        'AccountType',
        on_delete=models.PROTECT,
        related_name='accounts',
        null=True,
        blank=True
    )
    
    # KEEP OLD FIELDS for backward compatibility (will migrate data later)
    asset_subtype = models.CharField(max_length=30, null=True, blank=True)
    liability_subtype = models.CharField(max_length=30, null=True, blank=True)
    income_subtype = models.CharField(max_length=30, null=True, blank=True)
    expense_subtype = models.CharField(max_length=30, null=True, blank=True)
    equity_subtype = models.CharField(max_length=30, null=True, blank=True)
    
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
        """Get display name for the subtype."""
        if self.account_subtype:
            return self.account_subtype.name
        
        # Fallback to old fields for backward compatibility
        if self.account_type == 'asset' and self.asset_subtype:
            return self.asset_subtype.replace('_', ' ').title()
        elif self.account_type == 'liability' and self.liability_subtype:
            return self.liability_subtype.replace('_', ' ').title()
        elif self.account_type == 'income' and self.income_subtype:
            return self.income_subtype.replace('_', ' ').title()
        elif self.account_type == 'expense' and self.expense_subtype:
            return self.expense_subtype.replace('_', ' ').title()
        elif self.account_type == 'equity' and self.equity_subtype:
            return self.equity_subtype.replace('_', ' ').title()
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
    current_academic_year = models.ForeignKey(
        'academics.AcademicYear',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='finance_settings',
        help_text='Current academic year for fee structures'
    )
    
    # Invoice settings
    invoice_prefix = models.CharField(max_length=10, default='IN')
    receipt_prefix = models.CharField(max_length=10, default='RC')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Finance Settings - {self.branch.name}"
    

class OptionalFeeItem(models.Model):
    """Global optional fee items that can be added to structures or students."""
    
    # Link to income account
    income_account = models.ForeignKey(
        'Account',
        on_delete=models.PROTECT,
        related_name='optional_fee_items',
        limit_choices_to={'account_type': 'income', 'is_active': True},
        null=True,
        blank=True,
        help_text="Income account this fee is linked to"
    )
    
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    default_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    is_active = models.BooleanField(default=True)
    
    branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.CASCADE,
        related_name='optional_fee_items'
    )
    
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_optional_fee_items'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'finance_optional_fee_items'
        ordering = ['name']
        unique_together = ['branch', 'income_account']
    
    def __str__(self):
        return self.name


class FeeStructure(models.Model):
    """Fee structure for a specific academic year, curriculum, and grade."""
    
    name = models.CharField(max_length=255, help_text="e.g., 2025 CBC GRADE 9")
    academic_year = models.ForeignKey(
        'academics.AcademicYear',
        on_delete=models.CASCADE,
        related_name='fee_structures'
    )
    curriculum = models.ForeignKey(
        'academics.Curriculum',
        on_delete=models.CASCADE,
        related_name='fee_structures'
    )
    
    # FIXED: Changed 'Classroom' to 'Class'
    classes = models.ManyToManyField(
        'academics.Class',  # Changed from 'Classroom'
        related_name='fee_structures',
        blank=True
    )
    
    # Optional fees at structure level (applies to all students in this structure)
    optional_fees = models.ManyToManyField(
        'OptionalFeeItem',
        through='FeeStructureOptionalItem',
        related_name='fee_structures',
        blank=True
    )
    
    branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.CASCADE,
        related_name='fee_structures'
    )
    
    is_active = models.BooleanField(default=True)
    
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_fee_structures'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'finance_fee_structures'
        ordering = ['-academic_year__start_date', 'name']
        unique_together = ['branch', 'academic_year', 'curriculum', 'name']
    
    def __str__(self):
        return f"{self.name} - {self.academic_year}"
    
    def get_total_mandatory_fees(self):
        """Calculate total mandatory fees across all terms."""
        total = 0
        for session in self.sessions.all():
            for item in session.fee_items.filter(is_optional=False):
                total += item.amount
        return total
    
    def get_classes_count(self):
        """Get number of classes using this structure."""
        return self.classes.count()
    
    def get_students_count(self):
        """Get total number of students in all classes."""
        return sum(cls.students.filter(status='active').count() for cls in self.classes.all())


class AcademicSession(models.Model):
    """Terms/Sessions within a fee structure (Term 1, Term 2, Term 3)."""
    
    fee_structure = models.ForeignKey(
        'FeeStructure',
        on_delete=models.CASCADE,
        related_name='sessions'
    )
    
    name = models.CharField(max_length=100, help_text="e.g., Term 1")
    start_date = models.DateField()
    end_date = models.DateField()
    order = models.PositiveIntegerField(default=1)
    
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'finance_academic_sessions'
        ordering = ['fee_structure', 'order']
        unique_together = ['fee_structure', 'name']
    
    def __str__(self):
        return f"{self.fee_structure.name} - {self.name}"
    
    def clean(self):
        """Validate dates."""
        if self.start_date and self.end_date and self.start_date >= self.end_date:
            raise ValidationError('Start date must be before end date.')
    
    def get_mandatory_total(self):
        """Get total mandatory fees for this session."""
        return sum(
            item.amount for item in self.fee_items.filter(is_optional=False)
        )


class FeeItem(models.Model):
    """Individual fee items within a session (Tuition, Transport, etc)."""
    
    session = models.ForeignKey(
        'AcademicSession',
        on_delete=models.CASCADE,
        related_name='fee_items'
    )
    
    name = models.CharField(max_length=255, help_text="e.g., Tuition Fee")
    description = models.TextField(blank=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    
    is_optional = models.BooleanField(
        default=False,
        help_text="If True, this fee is optional for students"
    )
    
    # For ordering display
    order = models.PositiveIntegerField(default=1)
    
    # Link to optional fee item if this is based on one
    optional_fee_item = models.ForeignKey(
        'OptionalFeeItem',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='fee_items'
    )
    
    # Account to credit when this fee is paid
    income_account = models.ForeignKey(
        'Account',
        on_delete=models.PROTECT,
        related_name='fee_items',
        null=True,
        blank=True,
        help_text="Income account to credit when this fee is paid"
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'finance_fee_items'
        ordering = ['session', 'order', 'name']
        unique_together = ['session', 'name']
    
    def __str__(self):
        return f"{self.session.name} - {self.name} ({self.amount})"


class FeeStructureOptionalItem(models.Model):
    """Through model for optional fees at structure level."""
    
    fee_structure = models.ForeignKey(
        'FeeStructure',
        on_delete=models.CASCADE,
        related_name='structure_optional_items'
    )
    optional_fee_item = models.ForeignKey(
        'OptionalFeeItem',
        on_delete=models.CASCADE,
        related_name='structure_optional_items'
    )
    
    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        help_text="Override default amount if needed"
    )
    
    # Which session this optional fee applies to
    session = models.ForeignKey(
        'AcademicSession',
        on_delete=models.CASCADE,
        related_name='structure_optional_items',
        null=True,
        blank=True,
        help_text="If specified, applies only to this session"
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'finance_fee_structure_optional_items'
        unique_together = ['fee_structure', 'optional_fee_item', 'session']
    
    def __str__(self):
        return f"{self.fee_structure.name} - {self.optional_fee_item.name}"


class StudentOptionalFee(models.Model):
    """Optional fees assigned to individual students."""
    
    student = models.ForeignKey(
        'students.Student',
        on_delete=models.CASCADE,
        related_name='optional_fees'
    )
    optional_fee_item = models.ForeignKey(
        'OptionalFeeItem',
        on_delete=models.CASCADE,
        related_name='student_optional_fees'
    )
    
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Which academic year/session this applies to
    academic_year = models.ForeignKey(
        'academics.AcademicYear',
        on_delete=models.CASCADE,
        related_name='student_optional_fees'
    )
    session = models.ForeignKey(
        'AcademicSession',
        on_delete=models.CASCADE,
        related_name='student_optional_fees',
        null=True,
        blank=True
    )
    
    is_active = models.BooleanField(default=True)
    
    assigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_student_optional_fees'
    )
    assigned_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'finance_student_optional_fees'
        unique_together = ['student', 'optional_fee_item', 'academic_year', 'session']
    
    def __str__(self):
        return f"{self.student.full_name} - {self.optional_fee_item.name}"