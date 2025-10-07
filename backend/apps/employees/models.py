from django.db import models
from django.contrib.auth.models import User


class Employee(models.Model):
    """
    Employee (Teachers & Staff) - branch-aware.
    Each employee is linked to a Django user for authentication.
    """
    
    EMPLOYEE_TYPE_CHOICES = [
        ('teacher', 'Teacher'),
        ('admin', 'Administrator'),
        ('support', 'Support Staff'),
        ('other', 'Other'),
    ]
    
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('on_leave', 'On Leave'),
        ('suspended', 'Suspended'),
        ('terminated', 'Terminated'),
    ]
    
    GENDER_CHOICES = [
        ('M', 'Male'),
        ('F', 'Female'),
        ('O', 'Other'),
    ]
    
    # CRITICAL: Link to Django user for authentication
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='employee_profile')
    
    # CRITICAL: Every employee belongs to a branch
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='employees')
    
    # Employee Details
    employee_number = models.CharField(max_length=50, unique=True)
    employee_type = models.CharField(max_length=20, choices=EMPLOYEE_TYPE_CHOICES)
    
    # Personal Information
    first_name = models.CharField(max_length=100)
    middle_name = models.CharField(max_length=100, blank=True)
    last_name = models.CharField(max_length=100)
    date_of_birth = models.DateField()
    gender = models.CharField(max_length=1, choices=GENDER_CHOICES)
    national_id = models.CharField(max_length=50, blank=True)
    
    # Contact
    phone = models.CharField(max_length=20)
    email = models.EmailField()
    address = models.TextField(blank=True)
    
    # Employment Details
    hire_date = models.DateField()
    contract_type = models.CharField(max_length=50, blank=True)  # permanent, contract, part-time
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    
    # Teaching Specific (for teachers)
    subjects = models.ManyToManyField('academics.Subject', blank=True, related_name='teachers')
    
    # Emergency Contact
    emergency_contact_name = models.CharField(max_length=200, blank=True)
    emergency_contact_phone = models.CharField(max_length=20, blank=True)
    emergency_contact_relationship = models.CharField(max_length=50, blank=True)
    
    # Photo
    photo = models.ImageField(upload_to='employees/photos/', null=True, blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'employees'
        ordering = ['first_name', 'last_name']
        indexes = [
            models.Index(fields=['branch', 'employee_type', 'status']),
            models.Index(fields=['employee_number']),
        ]
    
    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.employee_type})"
    
    @property
    def full_name(self):
        return f"{self.first_name} {self.middle_name} {self.last_name}".strip()