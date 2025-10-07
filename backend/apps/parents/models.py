from django.db import models
from django.contrib.auth.models import User


class Parent(models.Model):
    """
    Parent/Guardian - branch-aware.
    Linked to Django user for portal access.
    """
    
    GENDER_CHOICES = [
        ('M', 'Male'),
        ('F', 'Female'),
        ('O', 'Other'),
    ]
    
    RELATIONSHIP_CHOICES = [
        ('father', 'Father'),
        ('mother', 'Mother'),
        ('guardian', 'Guardian'),
        ('other', 'Other'),
    ]
    
    # CRITICAL: Link to Django user for authentication
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='parent_profile')
    
    # CRITICAL: Every parent belongs to a branch
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='parents')
    
    # Personal Information
    first_name = models.CharField(max_length=100)
    middle_name = models.CharField(max_length=100, blank=True)
    last_name = models.CharField(max_length=100)
    gender = models.CharField(max_length=1, choices=GENDER_CHOICES)
    national_id = models.CharField(max_length=50, blank=True)
    
    # Contact
    phone = models.CharField(max_length=20)
    email = models.EmailField()
    address = models.TextField(blank=True)
    
    # Occupation
    occupation = models.CharField(max_length=100, blank=True)
    employer = models.CharField(max_length=200, blank=True)
    
    # Photo
    photo = models.ImageField(upload_to='parents/photos/', null=True, blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'parents'
        ordering = ['first_name', 'last_name']
    
    def __str__(self):
        return f"{self.first_name} {self.last_name}"
    
    @property
    def full_name(self):
        return f"{self.first_name} {self.middle_name} {self.last_name}".strip()


class StudentParent(models.Model):
    """
    Relationship between students and their parents/guardians.
    A student can have multiple guardians, and a parent can have multiple children.
    """
    
    student = models.ForeignKey('students.Student', on_delete=models.CASCADE, related_name='parent_relationships')
    parent = models.ForeignKey(Parent, on_delete=models.CASCADE, related_name='student_relationships')
    relationship = models.CharField(max_length=20, choices=Parent.RELATIONSHIP_CHOICES)
    is_primary = models.BooleanField(default=False)  # Primary contact
    is_emergency_contact = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'student_parents'
        unique_together = ['student', 'parent']
    
    def __str__(self):
        return f"{self.parent.full_name} - {self.student.full_name} ({self.relationship})"