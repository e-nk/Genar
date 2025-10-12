from django.db import models
from decimal import Decimal


class FeeStructure(models.Model):
    """Fee structure for different grades - branch-aware."""
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='fee_structures')
    grade = models.ForeignKey('academics.Grade', on_delete=models.PROTECT, related_name='fee_structures')
    academic_year = models.ForeignKey(
				'academics.AcademicYear',
				on_delete=models.CASCADE,
				related_name='fee_structures'
		)
    
    name = models.CharField(max_length=200)  # e.g., "Grade 5 Annual Fees"
    description = models.TextField(blank=True)
    
    # Total amount
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'fee_structures'
        ordering = ['-created_at']
        unique_together = ['branch', 'grade', 'academic_year', 'name']
    
    def __str__(self):
        return f"{self.name} - {self.grade.name}"


class FeeItem(models.Model):
    """Individual fee items (tuition, transport, meals, etc.)."""
    
    fee_structure = models.ForeignKey(FeeStructure, on_delete=models.CASCADE, related_name='fee_items')
    
    name = models.CharField(max_length=200)  # Tuition, Transport, Lunch, etc.
    description = models.TextField(blank=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    
    is_mandatory = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'fee_items'
        ordering = ['name']
    
    def __str__(self):
        return f"{self.name} - KES {self.amount}"


class Invoice(models.Model):
    """Student fee invoice - branch-aware."""
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('partially_paid', 'Partially Paid'),
        ('paid', 'Paid'),
        ('overdue', 'Overdue'),
        ('cancelled', 'Cancelled'),
    ]
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='invoices')
    student = models.ForeignKey('students.Student', on_delete=models.PROTECT, related_name='invoices')
    fee_structure = models.ForeignKey(FeeStructure, on_delete=models.PROTECT, related_name='invoices')
    term = models.ForeignKey(
				'academics.Term',
				on_delete=models.SET_NULL,
				null=True,
				blank=True,
				related_name='invoices'
		)
    
    invoice_number = models.CharField(max_length=50, unique=True)
    invoice_date = models.DateField()
    due_date = models.DateField()
    
    # Amounts
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    balance = models.DecimalField(max_digits=10, decimal_places=2)
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    
    notes = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'invoices'
        ordering = ['-invoice_date']
        indexes = [
            models.Index(fields=['branch', 'student', 'status']),
            models.Index(fields=['invoice_number']),
        ]
    
    def __str__(self):
        return f"Invoice {self.invoice_number} - {self.student.full_name}"
    
    def update_balance(self):
        """Recalculate balance after payment."""
        self.balance = self.total_amount - self.amount_paid
        
        if self.balance <= 0:
            self.status = 'paid'
        elif self.amount_paid > 0:
            self.status = 'partially_paid'
        
        self.save()


class Receipt(models.Model):
    """Payment receipt - branch-aware."""
    
    PAYMENT_METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('mpesa', 'M-Pesa'),
        ('bank_transfer', 'Bank Transfer'),
        ('cheque', 'Cheque'),
        ('card', 'Card'),
    ]
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='receipts')
    invoice = models.ForeignKey(Invoice, on_delete=models.PROTECT, related_name='receipts')
    student = models.ForeignKey('students.Student', on_delete=models.PROTECT, related_name='receipts')
    
    receipt_number = models.CharField(max_length=50, unique=True)
    payment_date = models.DateField()
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    
    payment_method = models.CharField(max_length=20, choices=PAYMENT_METHOD_CHOICES)
    transaction_reference = models.CharField(max_length=100, blank=True)  # M-Pesa code, cheque number, etc.
    
    notes = models.TextField(blank=True)
    
    # Commission tracking (2.5% to platform)
    platform_commission = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    
    created_by = models.ForeignKey('employees.Employee', on_delete=models.SET_NULL, null=True, related_name='receipts_created')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'receipts'
        ordering = ['-payment_date']
        indexes = [
            models.Index(fields=['branch', 'payment_date']),
            models.Index(fields=['receipt_number']),
        ]
    
    def __str__(self):
        return f"Receipt {self.receipt_number} - KES {self.amount}"
    
    def save(self, *args, **kwargs):
        # Calculate platform commission (2.5%)
        if not self.platform_commission:
            self.platform_commission = self.amount * Decimal('0.025')
        
        super().save(*args, **kwargs)
        
        # Update invoice balance
        self.invoice.amount_paid += self.amount
        self.invoice.update_balance()


class Expense(models.Model):
    """School expenses - branch-aware."""
    
    CATEGORY_CHOICES = [
        ('salaries', 'Salaries'),
        ('utilities', 'Utilities'),
        ('supplies', 'Supplies'),
        ('maintenance', 'Maintenance'),
        ('transport', 'Transport'),
        ('other', 'Other'),
    ]
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='expenses')
    
    expense_number = models.CharField(max_length=50, unique=True)
    date = models.DateField()
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
    description = models.TextField()
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Payment details
    payment_method = models.CharField(max_length=50, blank=True)
    reference_number = models.CharField(max_length=100, blank=True)
    
    # Attachments
    receipt_document = models.FileField(upload_to='expenses/receipts/', null=True, blank=True)
    
    created_by = models.ForeignKey('employees.Employee', on_delete=models.SET_NULL, null=True, related_name='expenses_created')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'expenses'
        ordering = ['-date']
        indexes = [
            models.Index(fields=['branch', 'category', 'date']),
        ]
    
    def __str__(self):
        return f"{self.category} - KES {self.amount} ({self.date})"