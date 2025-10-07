from django.db import models


class SchoolSettings(models.Model):
    """School-wide settings - branch-aware."""
    
    branch = models.OneToOneField('branches.Branch', on_delete=models.CASCADE, related_name='settings')
    
    # School Information
    school_motto = models.CharField(max_length=200, blank=True)
    school_vision = models.TextField(blank=True)
    school_mission = models.TextField(blank=True)
    
    # Academic Settings
    term_system = models.CharField(max_length=20, default='3_terms')  # 3_terms, 2_semesters
    grading_system = models.CharField(max_length=20, default='percentage')  # percentage, gpa, letter
    
    # Fee Settings
    late_payment_penalty = models.DecimalField(max_digits=5, decimal_places=2, default=0)  # Percentage
    early_payment_discount = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    
    # Communication Settings
    sms_sender_name = models.CharField(max_length=11, blank=True)
    email_from_address = models.EmailField(blank=True)
    
    # Notification Settings
    notify_fee_due = models.BooleanField(default=True)
    notify_attendance = models.BooleanField(default=True)
    notify_discipline = models.BooleanField(default=True)
    
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'school_settings'
        verbose_name = 'School Settings'
        verbose_name_plural = 'School Settings'
    
    def __str__(self):
        return f"Settings for {self.branch.name}"


class UserRole(models.Model):
    """Custom user roles and permissions - branch-aware."""
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='user_roles')
    
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    
    # Permissions (we'll expand this with granular permissions)
    can_manage_students = models.BooleanField(default=False)
    can_manage_employees = models.BooleanField(default=False)
    can_manage_finance = models.BooleanField(default=False)
    can_view_reports = models.BooleanField(default=False)
    can_manage_settings = models.BooleanField(default=False)
    
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'user_roles'
        ordering = ['name']
        unique_together = ['branch', 'name']
    
    def __str__(self):
        return f"{self.name} ({self.branch.name})"