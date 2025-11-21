from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()


class Permission(models.Model):
    """System-wide permissions."""
    
    MODULE_CHOICES = [
        ('academics', 'Academics'),
        ('branch', 'Branch'),
        ('calendar', 'Calendar'),
        ('communication', 'Communication'),
        ('data_import', 'Data Import'),
        ('donations', 'Donations'),
        ('finance', 'Finance'),
        ('human_resource', 'Human Resource'),
        ('inventory', 'Inventory'),
        ('people', 'People'),
        ('role', 'Role'),
        ('sales', 'Sales'),
        ('transport', 'Transport'),
    ]
    
    codename = models.CharField(
        max_length=100,
        unique=True,
        help_text='Unique permission identifier (e.g., view_student)'
    )
    name = models.CharField(
        max_length=255,
        help_text='Human-readable permission name (e.g., View Student)'
    )
    module = models.CharField(
        max_length=50,
        choices=MODULE_CHOICES,
        help_text='Module this permission belongs to'
    )
    description = models.TextField(blank=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'permissions'
        ordering = ['module', 'name']
        indexes = [
            models.Index(fields=['module']),
            models.Index(fields=['codename']),
        ]
    
    def __str__(self):
        return f"{self.module}: {self.name}"


class Role(models.Model):
    """School-level roles."""
    
    # School/Tenant specific (will be set via middleware)
    # Note: We're not using ForeignKey to avoid circular dependency
    # The school context will be managed at the application level
    
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    permissions = models.ManyToManyField(
        Permission,
        blank=True,
        related_name='roles'
    )
    
    # Flags
    is_default = models.BooleanField(
        default=False,
        help_text='Default roles (Super Admin, None) cannot be deleted'
    )
    is_super_admin = models.BooleanField(
        default=False,
        help_text='Super admin role with full system access (all permissions)'
    )
    is_editable = models.BooleanField(
        default=True,
        help_text='Whether role can be modified'
    )
    
    # Metadata
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_roles'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'roles'
        ordering = ['name']
    
    def __str__(self):
        return self.name


class BranchRoleOverride(models.Model):
    """Branch-specific permission additions to a role."""
    
    from apps.branches.models import Branch
    
    branch = models.ForeignKey(
        Branch,
        on_delete=models.CASCADE,
        related_name='role_overrides'
    )
    role = models.ForeignKey(
        Role,
        on_delete=models.CASCADE,
        related_name='branch_overrides'
    )
    additional_permissions = models.ManyToManyField(
        Permission,
        blank=True,
        related_name='branch_overrides'
    )
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'branch_role_overrides'
        unique_together = ['branch', 'role']
    
    def __str__(self):
        return f"{self.role.name} override for {self.branch.name}"


class StaffRole(models.Model):
    """Assign multiple roles to staff/users."""
    
    from apps.branches.models import Branch
    
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='staff_roles'  # CHANGED from 'user_roles'
    )
    role = models.ForeignKey(
        Role,
        on_delete=models.CASCADE,
        related_name='staff_assignments'  # CHANGED from 'user_assignments'
    )
    branch = models.ForeignKey(
        Branch,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        help_text='Specific branch for this role (optional)'
    )
    
    # Metadata
    assigned_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='staff_role_assignments_made'  # CHANGED
    )
    assigned_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'staff_roles'  # CHANGED from 'user_roles'
        unique_together = ['user', 'role', 'branch']
    
    def __str__(self):
        branch_info = f" ({self.branch.name})" if self.branch else ""
        return f"{self.user.email} - {self.role.name}{branch_info}"