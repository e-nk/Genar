from django.db import models
from django.contrib.auth import get_user_model
from apps.branches.models import Branch
import uuid

User = get_user_model()


class Employee(models.Model):
    """Staff/Employee records."""
    
    EMPLOYMENT_STATUS_CHOICES = [
        ('active', 'Active'),
        ('on_leave', 'On Leave'),
        ('suspended', 'Suspended'),
        ('terminated', 'Terminated'),
    ]
    
    EMPLOYMENT_TYPE_CHOICES = [
        ('full_time', 'Full Time'),
        ('part_time', 'Part Time'),
        ('contract', 'Contract'),
        ('intern', 'Intern'),
    ]
    
    GENDER_CHOICES = [
        ('male', 'Male'),
        ('female', 'Female'),
        ('other', 'Other'),
    ]

    DOCUMENT_TYPE_CHOICES = [
        ('national_id', 'National ID'),
        ('passport', 'Passport'),
        ('military_id', 'Military ID'),
        ('alien_id', 'Alien ID'),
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

    # Basic Information
    employee_id = models.CharField(
        max_length=20,
        unique=True,
        null=True,
        blank=True,
        help_text='Unique employee identifier (serial number)'
    )
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    middle_name = models.CharField(max_length=100, blank=True)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20)
    alternative_phone = models.CharField(max_length=20, blank=True)

    # Personal Details
    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, default='male')
    country = models.CharField(max_length=3, blank=True, help_text='ISO 3166-1 alpha-2 country code')
    religion = models.CharField(max_length=20, choices=RELIGION_CHOICES, blank=True)

    # Document Details
    document_type = models.CharField(max_length=20, choices=DOCUMENT_TYPE_CHOICES, blank=True)
    document_number = models.CharField(max_length=100, blank=True)

    # Legacy field for backwards compatibility
    national_id = models.CharField(max_length=50, blank=True)
    address = models.TextField(blank=True)
    
    # Employment Details
    branch = models.ForeignKey(
        Branch,
        on_delete=models.CASCADE,
        null=True,
    		blank=True,
        related_name='employees'
    )
    employment_type = models.CharField(
        max_length=20,
        choices=EMPLOYMENT_TYPE_CHOICES,
        default='full_time'
    )
    employment_status = models.CharField(
        max_length=20,
        choices=EMPLOYMENT_STATUS_CHOICES,
        default='active'
    )
    date_of_joining = models.DateField(auto_now_add=True)
    date_of_leaving = models.DateField(null=True, blank=True)
    
    # Position
    job_title = models.CharField(max_length=100, null=True, blank=True,)
    department = models.CharField(max_length=100, blank=True)
    
    # System User Link
    user = models.OneToOneField(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='employee_profile',
        help_text='Linked user account for system access'
    )
    
    # Photo
    photo = models.CharField(
        max_length=500,
        blank=True,
        help_text='Cloudflare R2 URL for employee photo'
    )
    
    # Emergency Contact
    emergency_contact_name = models.CharField(max_length=100, blank=True)
    emergency_contact_phone = models.CharField(max_length=20, blank=True)
    emergency_contact_relationship = models.CharField(max_length=50, blank=True)
    
    # Metadata
    notes = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='employees_created'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'employees'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['employee_id']),
            models.Index(fields=['email']),
            models.Index(fields=['branch']),
            models.Index(fields=['employment_status']),
        ]
    
    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.employee_id})"
    
    @property
    def full_name(self):
        """Get full name."""
        if self.middle_name:
            return f"{self.first_name} {self.middle_name} {self.last_name}"
        return f"{self.first_name} {self.last_name}"
    
    @property
    def has_system_access(self):
        """Check if employee has system access."""
        return self.user is not None
    
    @classmethod
    def generate_next_employee_id(cls):
        """
        Generate next sequential employee ID atomically.
        Format: EMP-000001, EMP-000002, etc.
        Uses database-level locking to ensure atomicity even with concurrent requests.
        """
        from django.db import connection, transaction
        from django.db.models import Max

        with transaction.atomic():
            # Get the last employee ID using select_for_update to lock the row
            # This ensures atomic generation even with concurrent requests
            last_employee = cls.objects.select_for_update().aggregate(
                max_id=Max('employee_id')
            )

            last_id = last_employee['max_id']

            if last_id and last_id.startswith('EMP-'):
                try:
                    # Extract the numeric part and increment
                    last_number = int(last_id.split('-')[1])
                    next_number = last_number + 1
                except (ValueError, IndexError):
                    # If parsing fails, start from 1
                    next_number = 1
            else:
                # No existing employee IDs, start from 1
                next_number = 1

            # Format with leading zeros (6 digits)
            return f"EMP-{next_number:06d}"

    def save(self, *args, **kwargs):
        """Override save to auto-generate employee_id if not provided."""
        if not self.employee_id:
            self.employee_id = self.generate_next_employee_id()
        super().save(*args, **kwargs)
        
class EmployeeStudent(models.Model):
    """Link between employees and their children who are students."""
    employee = models.ForeignKey(
        Employee,
        on_delete=models.CASCADE,
        related_name='student_children'
    )
    student = models.ForeignKey(
        'students.Student',
        on_delete=models.CASCADE,
        related_name='employee_parents'
    )
    relationship = models.CharField(
        max_length=50,
        choices=[
            ('father', 'Father'),
            ('mother', 'Mother'),
            ('guardian', 'Guardian'),
            ('sibling', 'Sibling'),
            ('other', 'Other'),
        ],
        default='guardian'
    )
    is_primary_contact = models.BooleanField(default=False)
    can_pickup = models.BooleanField(default=True)
    is_emergency_contact = models.BooleanField(
        default=False,
        help_text='Is this an emergency contact?'
    )
    is_notifiable = models.BooleanField(
        default=True,
        help_text='Should this employee receive notifications?'
    )
    notes = models.TextField(blank=True)

    linked_at = models.DateTimeField(auto_now_add=True)
    linked_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='employee_student_links_created'
    )
    
    class Meta:
        db_table = 'employee_students'
        unique_together = ['employee', 'student']
        verbose_name = 'Employee-Student Link'
        verbose_name_plural = 'Employee-Student Links'


class StaffSubject(models.Model):
    """
    Link between staff members and subjects they teach.
    Tracks which teacher teaches which subject to which classroom(s) in a specific academic year.
    """
    employee = models.ForeignKey(
        Employee,
        on_delete=models.CASCADE,
        related_name='staff_subjects'
    )
    subject = models.ForeignKey(
        'academics.Subject',
        on_delete=models.CASCADE,
        related_name='teaching_staff'
    )
    classroom = models.ForeignKey(
        'academics.Class',
        on_delete=models.CASCADE,
        related_name='subject_teachers',
        help_text='The classroom where this subject is taught by this teacher'
    )
    academic_year = models.ForeignKey(
        'academics.AcademicYear',
        on_delete=models.CASCADE,
        related_name='staff_subject_assignments'
    )

    # Metadata
    assigned_at = models.DateTimeField(auto_now_add=True)
    assigned_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='staff_subject_assignments_created'
    )

    class Meta:
        db_table = 'staff_subjects'
        unique_together = ['employee', 'subject', 'classroom', 'academic_year']
        verbose_name = 'Staff Subject Assignment'
        verbose_name_plural = 'Staff Subject Assignments'
        ordering = ['academic_year', 'subject', 'classroom']

    def __str__(self):
        return f"{self.employee.full_name} - {self.subject.name} ({self.classroom.name})"


class EmployeeInviteToken(models.Model):
    """
    Token for employee account setup invitation.
    When an employee is created, an invite token is generated and sent via email.
    The employee uses this token to set up their password and access the system.
    """
    employee = models.ForeignKey(
        Employee,
        on_delete=models.CASCADE,
        related_name='invite_tokens'
    )
    token = models.CharField(max_length=64, unique=True)
    expires_at = models.DateTimeField()
    used = models.BooleanField(default=False)
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'employee_invite_tokens'
        ordering = ['-created_at']

    def __str__(self):
        return f"Invite for {self.employee.email} - {'Used' if self.used else 'Pending'}"

    @property
    def is_valid(self):
        """Check if token is still valid (not used and not expired)."""
        from django.utils import timezone
        return not self.used and self.expires_at > timezone.now()

    @classmethod
    def generate_token(cls):
        """Generate a secure random token."""
        import secrets
        return secrets.token_urlsafe(48)