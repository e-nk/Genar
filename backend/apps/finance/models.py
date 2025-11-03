from django.db import models
from django.contrib.auth.models import User
from decimal import Decimal
from apps.branches.models import Branch
from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.cache import cache
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.core.validators import MinValueValidator, MaxValueValidator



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
    """Payment methods for transactions (Cash, M-Pesa, Bank, Cheque, etc.)"""
    
    name = models.CharField(max_length=100)
    
    # REMOVE null=True, blank=True
    code = models.CharField(max_length=50) 
    
    description = models.TextField(blank=True)
    
    # REMOVE null=True, blank=True
    account = models.ForeignKey(
        'Account',
        on_delete=models.PROTECT,
        related_name='payment_methods',
        help_text="Account where payments via this method are recorded"
    )
    
    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False) 
    
    requires_reference = models.BooleanField(
        default=False,
        help_text="Whether this method requires a payment reference (e.g., M-Pesa code, Cheque number)"
    )
    
    branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.CASCADE,
        related_name='payment_methods'
    )
    
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_payment_methods'
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True) 
    
    class Meta:
        # NEW / FINAL META
        db_table = 'finance_payment_methods'
        ordering = ['name']
        unique_together = ['branch', 'code']
    
    def __str__(self):
        return f"{self.name}"

    # ADD THE CUSTOM SAVE METHOD
    def save(self, *args, **kwargs):
        # Ensure only one default method per branch
        if self.is_default:
            PaymentMethod.objects.filter(
                branch=self.branch,
                is_default=True
            ).exclude(id=self.id).update(is_default=False)
        super().save(*args, **kwargs)
        
        # Clear cache (Assuming 'cache' is imported and configured)
        cache_key = f'payment_methods_branch_{self.branch_id}'
        cache.delete(cache_key)


# Signal to clear cache on delete
@receiver(post_delete, sender=PaymentMethod)
def clear_payment_method_cache(sender, instance, **kwargs):
    cache_key = f'payment_methods_branch_{instance.branch_id}'
    cache.delete(cache_key)
  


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
    
# backend/apps/finance/models.py

class Tax(models.Model):
    """Tax/VAT configurations"""
    
    TAX_TYPE_CHOICES = [
        ('sales', 'Sales Tax'),
        ('purchase', 'Purchase Tax'),
    ]
    
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=50)
    description = models.TextField(blank=True)
    
    tax_type = models.CharField(
        max_length=20,
        choices=TAX_TYPE_CHOICES,
        help_text="Whether this is a sales tax or purchase tax"
    )
    
    rate = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        help_text="Tax rate as percentage (e.g., 16 for 16%)"
    )
    
    # Link to Chart of Accounts liability
    account = models.ForeignKey(
        'Account',
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name='taxes',
        limit_choices_to={'account_type': 'liability'},
        help_text="Liability account where tax is recorded"
    )
    
    is_active = models.BooleanField(default=True)
    is_default = models.BooleanField(default=False)
    
    branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.CASCADE,
        related_name='taxes'
    )
    
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_taxes'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'finance_taxes'
        ordering = ['name']
        unique_together = ['branch', 'code']
        verbose_name_plural = 'Taxes'
    
    def __str__(self):
        return f"{self.name} ({self.rate}%)"
    
    def save(self, *args, **kwargs):
        # Ensure only one default tax per branch per type
        if self.is_default:
            Tax.objects.filter(
                branch=self.branch,
                tax_type=self.tax_type,
                is_default=True
            ).exclude(id=self.id).update(is_default=False)
        super().save(*args, **kwargs)
        
        # Clear cache
        cache_key = f'taxes_branch_{self.branch_id}'
        cache.delete(cache_key)
    
    def calculate_tax_amount(self, base_amount):
        """Calculate tax amount for a given base amount"""
        return (Decimal(base_amount) * self.rate) / 100


@receiver(post_delete, sender=Tax)
def clear_tax_cache(sender, instance, **kwargs):
    cache_key = f'taxes_branch_{instance.branch_id}'
    cache.delete(cache_key)
    

class Invoice(models.Model):
    """Student fee invoices"""
    
    STATUS_CHOICES = [
        ('unpaid', 'Unpaid'),
        ('uncleared', 'Uncleared'),
        ('paid', 'Paid'),
    ]
    
    reference = models.CharField(max_length=50, unique=True, db_index=True)
    
    # Student information
    student = models.ForeignKey(
        'students.Student',
        on_delete=models.PROTECT,
        related_name='invoices'
    )
    
    # Academic information - CORRECTED: academics.Class
    classroom = models.ForeignKey(
        'academics.Class',  # ✅ Correct reference
        on_delete=models.PROTECT,
        related_name='invoices'
    )
    
    academic_session = models.ForeignKey(
        'AcademicSession',
        on_delete=models.PROTECT,
        related_name='invoices'
    )
    
    fee_structure = models.ForeignKey(
        'FeeStructure',
        on_delete=models.PROTECT,
        related_name='invoices'
    )
    
    # Dates
    invoice_date = models.DateField()
    due_date = models.DateField()
    
    # Financial details
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    tax_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    balance = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='unpaid',
        db_index=True
    )
    
    # Notes
    narration = models.TextField(blank=True)
    notes = models.TextField(blank=True)
    
    branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.CASCADE,
        related_name='invoices'
    )
    
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_invoices'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'finance_invoices'
        ordering = ['-invoice_date', '-created_at']
        indexes = [
            models.Index(fields=['student', 'status']),
            models.Index(fields=['classroom', 'academic_session']),
            models.Index(fields=['invoice_date']),
            models.Index(fields=['due_date']),
        ]
    
    def __str__(self):
        return f"{self.reference} - {self.student}"
    
    def save(self, *args, **kwargs):
        # Auto-generate reference if not set
        if not self.reference:
            self.reference = self.generate_reference()
        
        # Calculate balance
        self.balance = self.total - self.amount_paid
        
        # Update status based on balance
        if self.amount_paid == 0:
            self.status = 'unpaid'
        elif self.balance > 0:
            self.status = 'uncleared'
        else:
            self.status = 'paid'
        
        super().save(*args, **kwargs)
        
        # Clear student's invoice cache
        cache_key = f'student_{self.student_id}_invoices'
        cache.delete(cache_key)
    
    def generate_reference(self):
        """Generate invoice reference number"""
        try:
            settings = BranchFinanceSettings.objects.get(branch=self.branch)
            prefix = settings.invoice_prefix
        except BranchFinanceSettings.DoesNotExist:
            prefix = 'IN'
        
        # Get the last invoice number for this branch
        last_invoice = Invoice.objects.filter(
            branch=self.branch,
            reference__startswith=prefix
        ).order_by('-id').first()
        
        if last_invoice and last_invoice.reference:
            try:
                last_number = int(last_invoice.reference.split('-')[-1])
                new_number = last_number + 1
            except (ValueError, IndexError):
                new_number = 1
        else:
            new_number = 1
        
        return f"{prefix}-{new_number}"
    
    def update_totals(self):
        """Recalculate invoice totals from items"""
        items = self.items.all()
        
        self.subtotal = sum(item.line_total for item in items)
        self.discount_amount = sum(item.discount_amount for item in items)
        self.tax_amount = sum(item.tax_amount for item in items)
        self.total = self.subtotal - self.discount_amount + self.tax_amount
        self.balance = self.total - self.amount_paid
        
        self.save()
    
    def record_payment(self, amount, payment_method, payment_reference='', notes=''):
        """Record a payment against this invoice"""
        # Create receipt
        receipt = Receipt.objects.create(
            invoice=self,
            student=self.student,
            amount_received=amount,
            payment_method=payment_method,
            payment_reference=payment_reference,
            notes=notes,
            branch=self.branch,
            created_by=self.created_by
        )
        
        # Update invoice payment amount
        self.amount_paid = models.F('amount_paid') + amount
        self.save()
        self.refresh_from_db()
        
        return receipt
    

class InvoiceItem(models.Model):
    """Line items on an invoice"""
    
    invoice = models.ForeignKey(
        'Invoice',
        on_delete=models.CASCADE,
        related_name='items'
    )
    
    # Fee item details
    fee_item = models.ForeignKey(
        'FeeItem',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='invoice_items'
    )
    
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    
    # Pricing
    rate = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=1)
    
    # Discount
    discount_type = models.CharField(
        max_length=20,
        choices=[('percentage', 'Percentage'), ('fixed', 'Fixed Amount')],
        default='fixed'
    )
    discount_value = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    discount_reason = models.TextField(blank=True)
    
    # Tax
    tax = models.ForeignKey(
        'Tax',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='invoice_items'
    )
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    tax_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    
    # Totals
    line_total = models.DecimalField(max_digits=10, decimal_places=2)
    
    order = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'finance_invoice_items'
        ordering = ['order', 'id']
    
    def __str__(self):
        return f"{self.name} - {self.invoice.reference}"
    
    def save(self, *args, **kwargs):
        # Calculate discount amount
        subtotal = self.rate * self.quantity
        
        if self.discount_type == 'percentage':
            self.discount_amount = (subtotal * self.discount_value) / 100
        else:
            self.discount_amount = self.discount_value
        
        # Calculate after discount
        after_discount = subtotal - self.discount_amount
        
        # Calculate tax on discounted amount
        if self.tax:
            self.tax_rate = self.tax.rate
            self.tax_amount = (after_discount * self.tax_rate) / 100
        else:
            self.tax_rate = 0
            self.tax_amount = 0
        
        # Calculate line total
        self.line_total = after_discount + self.tax_amount
        
        super().save(*args, **kwargs)
        
        # Update invoice totals
        self.invoice.update_totals()
        

class Receipt(models.Model):
    """Payment receipts"""
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('complete', 'Complete'),
    ]
    
    reference = models.CharField(max_length=50, unique=True, db_index=True)
    
    # Student information
    student = models.ForeignKey(
        'students.Student',
        on_delete=models.PROTECT,
        related_name='receipts'
    )
    
    # Payment details
    amount_received = models.DecimalField(max_digits=10, decimal_places=2)
    amount_cleared = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    overpayment = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    
    payment_method = models.ForeignKey(
        'PaymentMethod',
        on_delete=models.PROTECT,
        related_name='receipts'
    )
    
    payment_reference = models.CharField(
        max_length=255,
        blank=True,
        help_text="External reference (M-Pesa code, Cheque number, etc.)"
    )
    
    payment_date = models.DateField(auto_now_add=True)
    
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )
    
    # Narration & notes
    narration = models.TextField(blank=True)
    notes = models.TextField(blank=True)
    
    branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.CASCADE,
        related_name='receipts'
    )
    
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='created_receipts'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'finance_receipts'
        ordering = ['-payment_date', '-created_at']
        indexes = [
            models.Index(fields=['student', 'status']),
            models.Index(fields=['payment_date']),
        ]
    
    def __str__(self):
        return f"{self.reference} - {self.student}"
    
    def save(self, *args, **kwargs):
        # Auto-generate reference if not set
        if not self.reference:
            self.reference = self.generate_reference()
        
        # Calculate overpayment
        self.overpayment = self.amount_received - self.amount_cleared
        
        # Update status
        if self.amount_cleared > 0:
            self.status = 'complete'
        
        super().save(*args, **kwargs)
        
        # Clear student's receipt cache
        cache_key = f'student_{self.student_id}_receipts'
        cache.delete(cache_key)
    
    def generate_reference(self):
        """Generate receipt reference number"""
        from apps.finance.models import BranchFinanceSettings
        
        try:
            settings = BranchFinanceSettings.objects.get(branch=self.branch)
            prefix = settings.receipt_prefix
        except BranchFinanceSettings.DoesNotExist:
            prefix = 'RC'
        
        # Get the last receipt number for this branch
        last_receipt = Receipt.objects.filter(
            branch=self.branch,
            reference__startswith=prefix
        ).order_by('-id').first()
        
        if last_receipt and last_receipt.reference:
            try:
                last_number = int(last_receipt.reference.split('-')[-1])
                new_number = last_number + 1
            except (ValueError, IndexError):
                new_number = 1
        else:
            new_number = 1
        
        return f"{prefix}-{new_number}"
    
    def assign_to_invoice(self, invoice, amount):
        """Assign this receipt (or part of it) to an invoice"""
        if amount > self.overpayment:
            raise ValueError("Cannot assign more than overpayment amount")
        
        # Create receipt item
        ReceiptItem.objects.create(
            receipt=self,
            invoice=invoice,
            amount=amount,
            is_credit=True if self.overpayment > 0 else False
        )
        
        # Update receipt cleared amount
        self.amount_cleared = models.F('amount_cleared') + amount
        self.save()
        self.refresh_from_db()
        
        # Update invoice payment
        invoice.amount_paid = models.F('amount_paid') + amount
        invoice.save()
        invoice.refresh_from_db()


class ReceiptItem(models.Model):
    """Items/invoices cleared by a receipt"""
    
    receipt = models.ForeignKey(
        'Receipt',
        on_delete=models.CASCADE,
        related_name='items'
    )
    
    invoice = models.ForeignKey(
        'Invoice',
        on_delete=models.PROTECT,
        related_name='receipt_items'
    )
    
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    
    is_credit = models.BooleanField(
        default=False,
        help_text="Whether this is a credit application from overpayment"
    )
    
    credit_from_receipt = models.ForeignKey(
        'Receipt',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='credit_applications',
        help_text="Original receipt where overpayment/credit came from"
    )
    
    notes = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'finance_receipt_items'
        ordering = ['created_at']
    
    def __str__(self):
        return f"{self.receipt.reference} → {self.invoice.reference}"