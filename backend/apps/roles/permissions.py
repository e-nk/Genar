from django.core.cache import cache
from django.db import models
import logging

logger = logging.getLogger(__name__)


def user_has_permission(user, permission_codename, branch=None):
    """
    Check if user has a specific permission.

    Args:
        user: User instance
        permission_codename: String like 'view_student'
        branch: Optional Branch instance for branch-specific checks

    Returns:
        Boolean
    """
    # Import here to avoid circular import
    from .models import StaffRole, BranchRoleOverride

    # Check if user is staff (platform super admin with full access)
    if user.is_staff:
        return True

    # Check if user has a role marked as super admin
    has_super_admin_role = StaffRole.objects.filter(
        user=user,
        role__is_super_admin=True
    ).exists()

    if has_super_admin_role:
        return True

    # Build cache key
    cache_key = f'user_perms_{user.id}_{branch.id if branch else "all"}'

    # Try cache first
    cached_perms = cache.get(cache_key)
    if cached_perms is not None:
        return permission_codename in cached_perms
    
    # Get all user roles
    staff_roles = StaffRole.objects.filter(user=user).select_related('role')
    
    # If branch specified, filter by branch or global roles
    if branch:
        staff_roles = staff_roles.filter(
            models.Q(branch=branch) | models.Q(branch__isnull=True)
        )
    
    # Collect all permissions from all roles
    all_permissions = set()
    
    for staff_role in staff_roles:
        # Base role permissions
        role_permissions = staff_role.role.permissions.values_list('codename', flat=True)
        all_permissions.update(role_permissions)
        
        # Branch-specific additions
        if branch and staff_role.branch == branch:
            try:
                override = BranchRoleOverride.objects.filter(
                    branch=branch,
                    role=staff_role.role
                ).prefetch_related('additional_permissions').first()
                
                if override:
                    additional = override.additional_permissions.values_list('codename', flat=True)
                    all_permissions.update(additional)
            except Exception as e:
                logger.warning(f"Error getting branch override: {e}")
    
    # Cache for 10 minutes
    cache.set(cache_key, all_permissions, timeout=600)
    
    return permission_codename in all_permissions


def get_user_permissions(user, branch=None):
    """
    Get all permissions for a user.

    Returns:
        Set of permission codenames
    """
    # Import here to avoid circular import
    from .models import Permission, StaffRole, BranchRoleOverride

    # Check if user is staff (platform super admin with full access)
    if user.is_staff:
        return set(Permission.objects.values_list('codename', flat=True))

    # Check if user has a role marked as super admin - give them all permissions
    has_super_admin_role = StaffRole.objects.filter(
        user=user,
        role__is_super_admin=True
    ).exists()

    if has_super_admin_role:
        return set(Permission.objects.values_list('codename', flat=True))

    # Build cache key
    cache_key = f'user_perms_{user.id}_{branch.id if branch else "all"}'

    # Try cache first
    cached_perms = cache.get(cache_key)
    if cached_perms is not None:
        return cached_perms

    # Get all user roles
    staff_roles = StaffRole.objects.filter(user=user).select_related('role')
    
    if branch:
        staff_roles = staff_roles.filter(
            models.Q(branch=branch) | models.Q(branch__isnull=True)
        )
    
    # Collect all permissions
    all_permissions = set()
    
    for staff_role in staff_roles:
        # Base role permissions
        role_permissions = staff_role.role.permissions.values_list('codename', flat=True)
        all_permissions.update(role_permissions)
        
        # Branch-specific additions
        if branch and staff_role.branch == branch:
            try:
                override = BranchRoleOverride.objects.filter(
                    branch=branch,
                    role=staff_role.role
                ).prefetch_related('additional_permissions').first()
                
                if override:
                    additional = override.additional_permissions.values_list('codename', flat=True)
                    all_permissions.update(additional)
            except Exception:
                pass
    
    # Cache for 10 minutes
    cache.set(cache_key, all_permissions, timeout=600)
    
    return all_permissions


def invalidate_user_permissions_cache(user, branch=None):
    """Invalidate user permissions cache."""
    if branch:
        cache.delete(f'user_perms_{user.id}_{branch.id}')
    else:
        cache.delete(f'user_perms_{user.id}_all')
    
    # Also clear all branch-specific caches for this user
    from apps.branches.models import Branch
    for b in Branch.objects.all():
        cache.delete(f'user_perms_{user.id}_{b.id}')


# Add to User model (monkey patch)
from django.contrib.auth import get_user_model
User = get_user_model()

User.add_to_class('has_permission', lambda self, perm, branch=None: user_has_permission(self, perm, branch))
User.add_to_class('get_permissions', lambda self, branch=None: get_user_permissions(self, branch))