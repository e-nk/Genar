from django.db import models
from django.core.validators import MinValueValidator
from apps.branches.models import Branch
from apps.academics.models import Class
from django.db.models import Sum
from decimal import Decimal


class Student(models.Model):
    """Student model with all required fields."""
    
    GENDER_CHOICES = [
        ('male', 'Male'),
        ('female', 'Female'),
        ('other', 'Other'),
    ]
    
    RELIGION_CHOICES = [
        ('adventist', 'Adventist'),
        ('atheist', 'Atheist'),
        ('catholic', 'Catholic'),
        ('christian', 'Christian'),
        ('hindu', 'Hindu'),
        ('muslim', 'Muslim'),
        ('other', 'Other'),
    ]
    
    MODE_OF_LEARNING_CHOICES = [
        ('day', 'Day'),
        ('boarding', 'Boarding'),
    ]
    
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('alumni', 'Alumni'),
        ('deceased', 'Deceased'),
        ('graduated', 'Graduated'),
        ('inactive', 'Inactive'),
        ('suspended', 'Suspended'),
        ('transferred', 'Transferred'),
    ]
    
    # Branch
    branch = models.ForeignKey(
        Branch,
        on_delete=models.PROTECT,
        related_name='students'
    )
    
    # Basic Info
    first_name = models.CharField(max_length=100)
    middle_name = models.CharField(max_length=100, blank=True)
    last_name = models.CharField(max_length=100)
    
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES)
    religion = models.CharField(max_length=20, choices=RELIGION_CHOICES, blank=True)
    date_of_birth = models.DateField()
    birth_certificate_number = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=100, default='Kenya')
    
    # Academic Info
    admission_number = models.CharField(max_length=50, unique=True)
    current_class = models.ForeignKey(
        Class,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='students'
    )
    admission_date = models.DateField()
    mode_of_learning = models.CharField(
        max_length=10,
        choices=MODE_OF_LEARNING_CHOICES,
        default='day'
    )
    
    # Identification
    unique_personal_id = models.CharField(
				max_length=50,
				unique=True,
				blank=True,
				null=True,
				default=None,
				help_text='National ID, Passport, Birth Certificate, etc.'
		)
    
    # Status
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='active'
    )
    
    # Additional Info
    health_concerns = models.TextField(blank=True)
    note = models.TextField(blank=True)
    
    # Profile Picture
    profile_picture = models.URLField(blank=True, null=True)
    
    # Financial
    account_balance = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0.00,
        help_text='Current balance (negative means they owe)'
    )
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'students'
        ordering = ['admission_number']
    
    def __str__(self):
        return f"{self.first_name} {self.middle_name} {self.last_name} ({self.admission_number})"
    
    @property
    def full_name(self):
        """Get student's full name."""
        if self.middle_name:
            return f"{self.first_name} {self.middle_name} {self.last_name}"
        return f"{self.first_name} {self.last_name}"
    
		# ------------------------------------------------------------------
    ## 💰 Student Credit & Account Balance Methods
    # ------------------------------------------------------------------

    def get_available_credit(self):
        """Get total available credit/overpayment for this student."""
        # Defer import to prevent circular dependency if Receipt needs Student
        from apps.finance.models import Receipt

        total_overpayment = Receipt.objects.filter(
            student=self,
            branch=self.branch,
            # overpayment__gt=0 is crucial to only count actual credits
            overpayment__gt=0
        ).aggregate(
            total=Sum('overpayment')
        )['total'] or Decimal('0.00')

        return total_overpayment

    def get_account_balance(self):
        """
        Get student's *actual* account balance.
        (negative = credit/overpayment, positive = owes, zero = paid up)
        """
        # Defer import to prevent circular dependency if Invoice needs Student
        from apps.finance.models import Invoice

        # 1. Calculate the total *unpaid* balance from all invoices
        # Note: 'balance' is assumed to be the remaining amount due on the Invoice
        total_invoiced_balance = Invoice.objects.filter(
            student=self,
            branch=self.branch
        ).aggregate(total=Sum('balance'))['total'] or Decimal('0.00')

        # 2. Subtract any available credit/overpayment
        available_credit = self.get_available_credit()

        # The result is: Total Owed - Total Credit
        # - If > 0, the student owes money.
        # - If < 0, the student has a credit.
        # - If = 0, the account is settled.
        return total_invoiced_balance - available_credit
    
    
		