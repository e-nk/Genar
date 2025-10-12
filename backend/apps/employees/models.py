from django.db import models
from django.contrib.auth.models import User


class Employee(models.Model):
    """Employee model - branch-aware."""
    
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='employee_profile')
    branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.PROTECT,
        related_name='employees',
        null=True,  # Temporarily nullable for migration
        blank=True
    )
    
    
    # Employee Information
    employee_number = models.CharField(max_length=50, unique=True)
    employee_type = models.CharField(
        max_length=20,
        choices=[
            ('admin', 'Administrator'),
            ('teacher', 'Teacher'),
            ('support', 'Support Staff'),
            ('other', 'Other')
        ]
    )
    
    # Personal Information
    first_name = models.CharField(max_length=100)
    middle_name = models.CharField(max_length=100, blank=True)
    last_name = models.CharField(max_length=100)
    date_of_birth = models.DateField(null=True, blank=True)  # CHANGED: Made optional
    gender = models.CharField(max_length=10, blank=True)
    national_id = models.CharField(max_length=50, blank=True)
    
    # Contact Information
    email = models.EmailField()
    phone = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)
    
    # Employment Details
    hire_date = models.DateField()
    termination_date = models.DateField(null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=[
            ('active', 'Active'),
            ('inactive', 'Inactive'),
            ('terminated', 'Terminated')
        ],
        default='active'
    )
    
    # Qualifications
    qualifications = models.TextField(blank=True)
    
    # Teaching (for teachers)
    subjects = models.ManyToManyField('academics.Subject', blank=True, related_name='teachers')
    
    # Emergency Contact
    emergency_contact_name = models.CharField(max_length=200, blank=True)
    emergency_contact_phone = models.CharField(max_length=20, blank=True)
    emergency_contact_relationship = models.CharField(max_length=50, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'employees'
        ordering = ['last_name', 'first_name']
    
    def __str__(self):
        return f"{self.first_name} {self.last_name} - {self.employee_type}"
    
    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"