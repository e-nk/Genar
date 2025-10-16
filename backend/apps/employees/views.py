from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.db.models import Q, Count
from django.contrib.auth import get_user_model
import logging

from .models import Employee
from .serializers import (
    EmployeeListSerializer, EmployeeDetailSerializer,
    EmployeeCreateSerializer, EmployeeUpdateSerializer,
    CreateUserAccountSerializer, AssignRoleSerializer
)
from apps.roles.models import Role, StaffRole
from apps.roles.permissions import invalidate_user_permissions_cache

User = get_user_model()
logger = logging.getLogger(__name__)


class EmployeeListView(APIView):
    """List all employees with filtering."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all employees."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('view_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # Get query parameters
        branch_id = request.query_params.get('branch')
        employment_status = request.query_params.get('status')
        search = request.query_params.get('search')
        
        # Base queryset
        queryset = Employee.objects.select_related('branch', 'user').all()
        
        # Apply filters
        if branch_id:
            queryset = queryset.filter(branch_id=branch_id)
        
        if employment_status:
            queryset = queryset.filter(employment_status=employment_status)
        
        if search:
            queryset = queryset.filter(
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search) |
                Q(employee_id__icontains=search) |
                Q(email__icontains=search) |
                Q(phone__icontains=search) |
                Q(job_title__icontains=search)
            )
        
        serializer = EmployeeListSerializer(queryset, many=True)
        
        # Get statistics
        stats = {
            'total': Employee.objects.count(),
            'active': Employee.objects.filter(employment_status='active').count(),
            'on_leave': Employee.objects.filter(employment_status='on_leave').count(),
            'with_system_access': Employee.objects.filter(user__isnull=False).count(),
        }
        
        return Response({
            'employees': serializer.data,
            'count': queryset.count(),
            'stats': stats
        })


class EmployeeCreateView(APIView):
    """Create new employee."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request):
        """Create new employee."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('create_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        data = request.data.copy()
        data['created_by'] = request.user.id
        
        serializer = EmployeeCreateSerializer(data=data)
        
        if serializer.is_valid():
            employee = serializer.save()
            
            return Response({
                'success': True,
                'message': 'Employee created successfully',
                'employee': EmployeeDetailSerializer(employee).data
            }, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class EmployeeDetailView(APIView):
    """Get, update, or delete employee."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, employee_id):
        """Get employee details."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('view_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            employee = Employee.objects.select_related('branch', 'user').get(id=employee_id)
            serializer = EmployeeDetailSerializer(employee)
            return Response(serializer.data)
            
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    @transaction.atomic
    def patch(self, request, employee_id):
        """Update employee."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('update_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            employee = Employee.objects.get(id=employee_id)
            
            serializer = EmployeeUpdateSerializer(employee, data=request.data, partial=True)
            
            if serializer.is_valid():
                employee = serializer.save()
                
                return Response({
                    'success': True,
                    'message': 'Employee updated successfully',
                    'employee': EmployeeDetailSerializer(employee).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    @transaction.atomic
    def delete(self, request, employee_id):
        """Delete employee."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('delete_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            employee = Employee.objects.get(id=employee_id)
            
            # Soft delete - mark as inactive instead of hard delete
            employee.is_active = False
            employee.employment_status = 'terminated'
            employee.save()
            
            return Response({
                'success': True,
                'message': 'Employee deactivated successfully'
            })
            
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)


class CreateUserAccountView(APIView):
    """Create user account for existing employee."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request, employee_id):
        """Create user account."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('create_user'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            employee = Employee.objects.get(id=employee_id)
            
            # Check if user already exists
            if employee.user:
                return Response({
                    'error': 'User account already exists for this employee'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            serializer = CreateUserAccountSerializer(data=request.data)
            
            if serializer.is_valid():
                # Create user account
                user = User.objects.create_user(
                    username=employee.email,
                    email=employee.email,
                    password=serializer.validated_data['password'],
                    first_name=employee.first_name,
                    last_name=employee.last_name,
                    is_active=True,
                    is_staff=False
                )
                
                # Link to employee
                employee.user = user
                employee.save()
                
                return Response({
                    'success': True,
                    'message': 'User account created successfully',
                    'employee': EmployeeDetailSerializer(employee).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssignRoleView(APIView):
    """Assign role to employee."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request, employee_id):
        """Assign role."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('manage_role'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            employee = Employee.objects.get(id=employee_id)
            
            # Check if employee has user account
            if not employee.user:
                return Response({
                    'error': 'Employee must have a user account before assigning roles'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            serializer = AssignRoleSerializer(data=request.data)
            
            if serializer.is_valid():
                role_id = serializer.validated_data['role_id']
                branch_id = serializer.validated_data.get('branch_id')
                
                # Get role
                try:
                    role = Role.objects.get(id=role_id)
                except Role.DoesNotExist:
                    return Response({
                        'error': 'Role not found'
                    }, status=status.HTTP_404_NOT_FOUND)
                
                # Check if already assigned
                existing = StaffRole.objects.filter(
                    user=employee.user,
                    role=role,
                    branch_id=branch_id
                ).first()
                
                if existing:
                    return Response({
                        'error': 'Role already assigned to this employee'
                    }, status=status.HTTP_400_BAD_REQUEST)
                
                # Assign role
                staff_role = StaffRole.objects.create(
                    user=employee.user,
                    role=role,
                    branch_id=branch_id,
                    assigned_by=request.user
                )
                
                # Invalidate permissions cache
                invalidate_user_permissions_cache(employee.user, employee.branch)
                
                return Response({
                    'success': True,
                    'message': 'Role assigned successfully',
                    'employee': EmployeeDetailSerializer(employee).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)


class RemoveRoleView(APIView):
    """Remove role from employee."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def delete(self, request, employee_id, staff_role_id):
        """Remove role."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('manage_role'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            employee = Employee.objects.get(id=employee_id)
            
            # Get staff role
            staff_role = StaffRole.objects.get(
                id=staff_role_id,
                user=employee.user
            )
            
            # Invalidate permissions cache
            invalidate_user_permissions_cache(employee.user, staff_role.branch)
            
            staff_role.delete()
            
            return Response({
                'success': True,
                'message': 'Role removed successfully',
                'employee': EmployeeDetailSerializer(employee).data
            })
            
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except StaffRole.DoesNotExist:
            return Response({
                'error': 'Role assignment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class EmployeeStatsView(APIView):
    """Get employee statistics."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get statistics."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('view_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        stats = {
            'total': Employee.objects.count(),
            'by_status': {
                'active': Employee.objects.filter(employment_status='active').count(),
                'on_leave': Employee.objects.filter(employment_status='on_leave').count(),
                'suspended': Employee.objects.filter(employment_status='suspended').count(),
                'terminated': Employee.objects.filter(employment_status='terminated').count(),
            },
            'by_type': {
                'full_time': Employee.objects.filter(employment_type='full_time').count(),
                'part_time': Employee.objects.filter(employment_type='part_time').count(),
                'contract': Employee.objects.filter(employment_type='contract').count(),
                'intern': Employee.objects.filter(employment_type='intern').count(),
            },
            'with_system_access': Employee.objects.filter(user__isnull=False).count(),
            'without_system_access': Employee.objects.filter(user__isnull=True).count(),
        }
        
        return Response(stats)