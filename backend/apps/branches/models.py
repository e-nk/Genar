from django.db import models
from config.storage_backends import CloudflareR2Storage


class Branch(models.Model):
    """
    Branches within a school group.
    Single-branch schools will have one "Main" branch.
    Multi-branch schools can have multiple branches.
    """

    name = models.CharField(max_length=200)
    code = models.CharField(max_length=50)
    is_main = models.BooleanField(default=False)

    # Branding
    logo = models.ImageField(
        storage=CloudflareR2Storage(),
        upload_to='school/branches/',
        null=True,
        blank=True
    )

    # Branch Classification
    type = models.CharField(
        max_length=20,
        choices=[
            ('campus', 'Campus'),
            ('section', 'Section'),
            ('school', 'School'),
        ],
        default='school',
        blank=True
    )
    level = models.CharField(
        max_length=20,
        choices=[
            ('group', 'Group'),
            ('kindergarten', 'Kindergarten'),
            ('primary', 'Primary'),
            ('secondary', 'Secondary'),
        ],
        default='primary',
        blank=True
    )

    # Student Numbering
    serialize_students_from = models.IntegerField(
        null=True,
        blank=True,
        help_text='Starting number for student admission numbers'
    )
    student_number_prefix = models.CharField(
        max_length=10,
        blank=True,
        help_text='Prefix for student admission numbers (e.g., CAL)'
    )

    # Tax Information
    tax_id = models.CharField(
        max_length=50,
        blank=True,
        help_text='Tax ID/PIN/Number for this branch'
    )

    # Contact Information
    address = models.TextField(blank=True)
    city = models.CharField(max_length=100, blank=True)
    phone = models.CharField(max_length=20, blank=True)
    email = models.EmailField(blank=True)
    website = models.URLField(blank=True)

    # Status
    is_active = models.BooleanField(default=True)

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'branches'
        ordering = ['-is_main', 'name']
        unique_together = ['code']

    def __str__(self):
        return f"{self.name} {'(Main)' if self.is_main else ''}"