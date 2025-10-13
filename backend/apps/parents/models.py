from django.db import models
from apps.branches.models import Branch
from apps.students.models import Student


class Parent(models.Model):
    """Parent/Guardian model."""
    
    GENDER_CHOICES = [
        ('male', 'Male'),
        ('female', 'Female'),
        ('other', 'Other'),
    ]
    
    RELATIONSHIP_CHOICES = [
        ('father', 'Father'),
        ('mother', 'Mother'),
        ('guardian', 'Guardian'),
        ('other', 'Other'),
    ]
    
    # Branch
    branch = models.ForeignKey(
        Branch,
        on_delete=models.PROTECT,
        related_name='parents'
    )
    
    # Basic Info
    first_name = models.CharField(max_length=100)
    middle_name = models.CharField(max_length=100, blank=True)
    last_name = models.CharField(max_length=100)
    
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES)
    
    # Contact Info
    email = models.EmailField(blank=True)
    phone_number = models.CharField(max_length=20)
    alternative_phone = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)
    
    # Professional
    occupation = models.CharField(max_length=100, blank=True)
    
    # Profile
    profile_picture = models.URLField(blank=True, null=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'parents'
        ordering = ['first_name', 'last_name']
    
    def __str__(self):
        return f"{self.first_name} {self.middle_name} {self.last_name}".strip()
    
    @property
    def full_name(self):
        """Get parent's full name."""
        if self.middle_name:
            return f"{self.first_name} {self.middle_name} {self.last_name}"
        return f"{self.first_name} {self.last_name}"


class StudentParent(models.Model):
    """Many-to-many relationship between Students and Parents."""
    
    RELATIONSHIP_CHOICES = [
        ('father', 'Father'),
        ('mother', 'Mother'),
        ('guardian', 'Guardian'),
        ('other', 'Other'),
    ]
    
    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name='student_parents'
    )
    parent = models.ForeignKey(
        Parent,
        on_delete=models.CASCADE,
        related_name='parent_students'
    )
    relationship = models.CharField(
        max_length=20,
        choices=RELATIONSHIP_CHOICES,
        help_text='Relationship to student'
    )
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'student_parents'
        unique_together = ['student', 'parent']
        ordering = ['student', 'relationship']
    
    def __str__(self):
        return f"{self.parent.full_name} - {self.relationship} of {self.student.full_name}"