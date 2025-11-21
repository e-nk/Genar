from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.core.cache import cache
import logging

from .models import Permission, Role, BranchRoleOverride, StaffRole
from .serializers import (
    PermissionSerializer, RoleSerializer, RoleDetailSerializer,
    BranchRoleOverrideSerializer, StaffRoleSerializer
)
from .permissions import invalidate_user_permissions_cache

logger = logging.getLogger(__name__)


class PermissionListView(APIView):
    """List all permissions grouped by module."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all permissions."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('view_role'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        cache_key = 'all_permissions_grouped'
        
        # Try cache
        cached_data = cache.get(cache_key)
        if cached_data:
            return Response(cached_data)
        
        # Get all permissions
        permissions = Permission.objects.all()
        
        # Group by module
        grouped = {}
        for perm in permissions:
            module_name = dict(Permission.MODULE_CHOICES).get(perm.module, perm.module)
            if module_name not in grouped:
                grouped[module_name] = []
            grouped[module_name].append(PermissionSerializer(perm).data)
        
        response_data = {
            'permissions': grouped,
            'total': permissions.count()
        }
        
        # Cache for 1 hour
        cache.set(cache_key, response_data, timeout=3600)
        
        return Response(response_data)


class RoleListView(APIView):
    """List all roles."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Get all roles."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('view_role'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)

        from django.db.models import Count

        roles = Role.objects.all().prefetch_related('permissions').annotate(
            permission_count=Count('permissions')
        )
        serializer = RoleSerializer(roles, many=True)

        return Response({
            'roles': serializer.data,
            'count': roles.count()
        })


class RoleCreateView(APIView):
    """Create new role."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request):
        """Create new role."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('manage_role'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        data = request.data.copy()
        data['created_by'] = request.user.id
        
        serializer = RoleSerializer(data=data)
        
        if serializer.is_valid():
            role = serializer.save()
            
            return Response({
                'success': True,
                'message': 'Role created successfully',
                'role': RoleDetailSerializer(role).data
            }, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class RoleDetailView(APIView):
    """Get, update, or delete a role."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, role_id):
        """Get role details."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('view_role'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            role = Role.objects.prefetch_related('permissions').get(id=role_id)
            serializer = RoleDetailSerializer(role)
            return Response(serializer.data)
            
        except Role.DoesNotExist:
            return Response({
                'error': 'Role not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    @transaction.atomic
    def patch(self, request, role_id):
        """Update role."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('manage_role'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            role = Role.objects.get(id=role_id)
            
            # Check if role is editable
            if not role.is_editable:
                return Response({
                    'error': 'This role cannot be modified'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            serializer = RoleSerializer(role, data=request.data, partial=True)
            
            if serializer.is_valid():
                role = serializer.save()
                
                # Invalidate permissions cache for all users with this role
                staff_roles = StaffRole.objects.filter(role=role)
                for sr in staff_roles:
                    invalidate_user_permissions_cache(sr.user, sr.branch)
                
                return Response({
                    'success': True,
                    'message': 'Role updated successfully',
                    'role': RoleDetailSerializer(role).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Role.DoesNotExist:
            return Response({
                'error': 'Role not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    @transaction.atomic
    def delete(self, request, role_id):
        """Delete role."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('manage_role'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            role = Role.objects.get(id=role_id)
            
            # Check if role is default (cannot be deleted)
            if role.is_default:
                return Response({
                    'error': 'Default roles cannot be deleted'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Check if role is assigned to users
            if StaffRole.objects.filter(role=role).exists():
                return Response({
                    'error': 'Cannot delete role that is assigned to users. Reassign users first.'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            role.delete()
            
            return Response({
                'success': True,
                'message': 'Role deleted successfully'
            })
            
        except Role.DoesNotExist:
            return Response({
                'error': 'Role not found'
            }, status=status.HTTP_404_NOT_FOUND)


class RoleDuplicateView(APIView):
    """Duplicate an existing role."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request, role_id):
        """Duplicate role."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('manage_role'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            original_role = Role.objects.prefetch_related('permissions').get(id=role_id)
            
            # Create duplicate
            new_role = Role.objects.create(
                name=f"{original_role.name} (Copy)",
                description=original_role.description,
                is_default=False,
                is_editable=True,
                created_by=request.user
            )
            
            # Copy permissions
            new_role.permissions.set(original_role.permissions.all())
            
            return Response({
                'success': True,
                'message': 'Role duplicated successfully',
                'role': RoleDetailSerializer(new_role).data
            }, status=status.HTTP_201_CREATED)
            
        except Role.DoesNotExist:
            return Response({
                'error': 'Role not found'
            }, status=status.HTTP_404_NOT_FOUND)


class StaffRoleAssignView(APIView):
    """Assign role to staff."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request):
        """Assign role to staff."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('manage_role'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        data = request.data.copy()
        data['assigned_by'] = request.user.id
        
        serializer = StaffRoleSerializer(data=data)
        
        if serializer.is_valid():
            staff_role = serializer.save()
            
            # Invalidate user permissions cache
            invalidate_user_permissions_cache(staff_role.user, staff_role.branch)
            
            return Response({
                'success': True,
                'message': 'Role assigned successfully',
                'staff_role': StaffRoleSerializer(staff_role).data
            }, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class StaffRoleRemoveView(APIView):
    """Remove role from staff."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def delete(self, request, staff_role_id):
        """Remove role from staff."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('manage_role'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            staff_role = StaffRole.objects.get(id=staff_role_id)
            
            # Invalidate user permissions cache
            invalidate_user_permissions_cache(staff_role.user, staff_role.branch)
            
            staff_role.delete()
            
            return Response({
                'success': True,
                'message': 'Role removed successfully'
            })
            
        except StaffRole.DoesNotExist:
            return Response({
                'error': 'Staff role assignment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class UserPermissionsView(APIView):
    """Get current user's permissions."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Get user permissions."""
        branch = getattr(request, 'active_branch', None)

        permissions = request.user.get_permissions(branch)

        # Check if user has Super Admin role OR is_staff
        is_super_admin = request.user.is_staff

        # Also check if user has a role marked as super admin
        if not is_super_admin:
            try:
                has_super_admin_role = StaffRole.objects.filter(
                    user=request.user,
                    role__is_super_admin=True
                ).exists()
                is_super_admin = has_super_admin_role
            except:
                pass

        return Response({
            'permissions': list(permissions),
            'count': len(permissions),
            'is_super_admin': is_super_admin
        })