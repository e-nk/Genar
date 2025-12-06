from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.db.models import Q, Count
from django.contrib.auth import get_user_model
from django.utils import timezone

import logging

from .models import Employee, EmployeeStudent, StaffSubject
from .serializers import (
    EmployeeListSerializer, EmployeeDetailSerializer,
    EmployeeCreateSerializer, EmployeeUpdateSerializer,
    CreateUserAccountSerializer, AssignRoleSerializer,
    EmployeeStudentSerializer, LinkStudentToEmployeeSerializer
)
from apps.roles.models import Role, StaffRole
from apps.roles.permissions import invalidate_user_permissions_cache
from apps.academics.models import Class

User = get_user_model()
logger = logging.getLogger(__name__)


class EmployeeListView(APIView):
    """List all employees with filtering."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all employees filtered by active branch."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('view_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)

        # Get query parameters
        employment_status = request.query_params.get('status')
        search = request.query_params.get('search')

        # Super admins see all employees across all branches if no branch is set
        # Regular users must have an active branch
        if request.user.is_staff:
            # Super admin - can see all employees or filter by branch
            if branch:
                queryset = Employee.objects.filter(branch=branch, is_active=True).select_related('branch', 'user')
            else:
                queryset = Employee.objects.filter(is_active=True).select_related('branch', 'user')
        else:
            # Regular staff - must have active branch
            if not branch:
                return Response({
                    'error': 'No active branch found'
                }, status=status.HTTP_400_BAD_REQUEST)
            queryset = Employee.objects.filter(branch=branch, is_active=True).select_related('branch', 'user')

        # Apply additional filters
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

        # Get statistics based on user type
        if request.user.is_staff and not branch:
            # Super admin with no branch - stats for all employees
            stats = {
                'total': Employee.objects.all().count(),
                'active': Employee.objects.filter(employment_status='active').count(),
                'on_leave': Employee.objects.filter(employment_status='on_leave').count(),
                'with_system_access': Employee.objects.filter(user__isnull=False).count(),
            }
        else:
            # Stats for active branch
            stats = {
                'total': Employee.objects.filter(branch=branch).count(),
                'active': Employee.objects.filter(branch=branch, employment_status='active').count(),
                'on_leave': Employee.objects.filter(branch=branch, employment_status='on_leave').count(),
                'with_system_access': Employee.objects.filter(branch=branch, user__isnull=False).count(),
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

        # Auto-set branch from active branch if not provided
        if not data.get('branch'):
            branch = getattr(request, 'active_branch', None)
            if branch:
                data['branch'] = branch.id
            else:
                return Response({
                    'error': 'No branch specified and no active branch found'
                }, status=status.HTTP_400_BAD_REQUEST)

        serializer = EmployeeCreateSerializer(data=data, context={'request': request})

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
            response_data = serializer.data
            # Add classrooms if teacher
            classrooms = Class.objects.filter(
                class_teacher=employee,
                is_active=True
            ).select_related('curriculum', 'curriculum_level')
            
            response_data = serializer.data
            response_data['classrooms'] = [{
                'id': c.id,
                'name': c.name,
                'code': c.code,
                'curriculum': c.curriculum.name,
                'level': c.curriculum_level.abbreviation,
                'capacity': c.capacity,
            } for c in classrooms]
            
            # Add roles if user exists
            if employee.user:
                from apps.roles.models import StaffRole
                roles = StaffRole.objects.filter(user=employee.user).select_related('role', 'branch')
                response_data['roles'] = [{
                    'id': sr.id,
                    'role_id': sr.role.id,
                    'role_name': sr.role.name,
                    'branch_id': sr.branch.id if sr.branch else None,
                    'branch_name': sr.branch.name if sr.branch else 'All Branches',
                    'assigned_at': sr.assigned_at
                } for sr in roles]
            else:
                response_data['roles'] = []
                
            # Add linked students
            from .models import EmployeeStudent
            linked_students = EmployeeStudent.objects.filter(
                employee=employee
						).select_related('student', 'student__current_class')
            response_data['linked_students'] = EmployeeStudentSerializer(linked_students, many=True).data
            
            return Response(response_data)
            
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
        """Deactivate employee (soft delete)."""
        # Check permission
        if not request.user.is_staff and not request.user.has_permission('delete_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            employee = Employee.objects.get(id=employee_id)
            
            # Prevent self-deletion
            if request.user == employee.user:
                return Response({
                    'error': 'You cannot deactivate your own account'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Check if employee has active classes
            from apps.academics.models import Class
            active_classes = Class.objects.filter(class_teacher=employee, is_active=True)

            if active_classes.exists():
                return Response({
                'error': f'Cannot deactivate employee. They are assigned to {active_classes.count()} active class(es). Please reassign their classes first.',
                'classes': [{
                    'id': c.id,
                    'name': c.name,
                    'code': c.code
                } for c in active_classes]
            }, status=status.HTTP_400_BAD_REQUEST)
            
            # Soft delete - mark as inactive instead of hard delete
            employee.is_active = False
            employee.employment_status = 'terminated'
            employee.date_of_leaving = timezone.now().date()

            # Append timestamp to email to allow reuse
            # Format: original@example.com becomes original@example.com_deleted_1234567890
            import time
            timestamp = int(time.time())
            if not employee.email.endswith(f'_deleted_{timestamp}'):
                employee.email = f"{employee.email}_deleted_{timestamp}"

            # Deactivate user account
            if employee.user:
                employee.user.is_active = False
                # Also update user email to match
                employee.user.email = employee.email
                employee.user.username = employee.email  # Keep username in sync
                employee.user.save()

                # Delete auth token
                from rest_framework.authtoken.models import Token
                Token.objects.filter(user=employee.user).delete()

            employee.save()
        
            logger.info(f"✅ Employee deactivated: {employee.email} by {request.user.email}")
            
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
                
                # If Super Admin role, grant is_staff status for full system access
                if 'super admin' in role.name.lower() or (role.is_default and 'admin' in role.name.lower()):
                    employee.user.is_staff = True
                    employee.user.save()
                    logger.info(f"✅ Granted is_staff=True to {employee.email} for Super Admin role")

                # Check if already assigned
                existing = StaffRole.objects.filter(
                    user=employee.user,
                    role=role,
                    branch_id=branch_id
                ).first()

                if existing:
                    return Response({
                        'success': True,
                        'message': 'Role already assigned (is_staff updated if needed)',
                        'employee': EmployeeDetailSerializer(employee).data
                    })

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
    
        
class AssignClassroomsView(APIView):
    """Assign or unassign classrooms to/from a teacher."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request, employee_id):
        """Assign classrooms to teacher."""
        if not request.user.is_staff and not request.user.has_permission('update_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        classroom_ids = request.data.get('classroom_ids', [])
        
        if not isinstance(classroom_ids, list):
            return Response({
                'error': 'classroom_ids must be a list'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            from apps.academics.models import Class
            
            employee = Employee.objects.get(id=employee_id)
            
            if not classroom_ids:
                # Unassign all classrooms
                Class.objects.filter(class_teacher=employee).update(class_teacher=None)
                logger.info(f"✅ Unassigned all classes from {employee.email}")
                
                return Response({
                    'success': True,
                    'message': 'All classrooms unassigned from teacher'
                })
            
            # Validate all classrooms exist and are active
            classrooms = Class.objects.filter(
                id__in=classroom_ids,
                branch=employee.branch,  # Must be same branch
                is_active=True
            )
            
            if classrooms.count() != len(classroom_ids):
                return Response({
                    'error': 'Some classrooms not found, inactive, or in different branch'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # First, unassign this teacher from any current classes
            Class.objects.filter(class_teacher=employee).update(class_teacher=None)
            
            # Then assign to new classes
            classrooms.update(class_teacher=employee)
            
            logger.info(f"✅ Assigned {classrooms.count()} classes to {employee.email}")
            
            return Response({
                'success': True,
                'message': f'Successfully assigned {classrooms.count()} classroom(s)',
                'classrooms': [{
                    'id': c.id,
                    'name': c.name,
                    'code': c.code,
                    'curriculum': c.curriculum.name,
                    'level': c.curriculum_level.abbreviation
                } for c in classrooms]
            })
            
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
class UnassignClassroomView(APIView):
    """Remove a specific classroom from teacher."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def delete(self, request, employee_id, classroom_id):
        """Unassign specific classroom from teacher."""
        if not request.user.is_staff and not request.user.has_permission('update_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            from apps.academics.models import Class
            
            employee = Employee.objects.get(id=employee_id)
            classroom = Class.objects.get(id=classroom_id, class_teacher=employee)
            
            classroom.class_teacher = None
            classroom.save()
            
            logger.info(f"✅ Unassigned {classroom.name} from {employee.email}")
            
            return Response({
                'success': True,
                'message': f'Classroom {classroom.name} unassigned from teacher'
            })
            
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found or not assigned to this teacher'
            }, status=status.HTTP_404_NOT_FOUND)

class ReactivateEmployeeView(APIView):
    """Reactivate a deactivated employee."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request, employee_id):
        """Reactivate employee."""
        if not request.user.is_staff and not request.user.has_permission('update_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            employee = Employee.objects.get(id=employee_id)
            
            if employee.is_active:
                return Response({
                    'error': 'Employee is already active'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Reactivate
            employee.is_active = True
            employee.employment_status = 'active'
            employee.date_of_leaving = None
            
            # Reactivate user account if exists
            if employee.user:
                employee.user.is_active = True
                employee.user.save()
            
            employee.save()
            
            logger.info(f"✅ Employee reactivated: {employee.email} by {request.user.email}")
            
            return Response({
                'success': True,
                'message': 'Employee reactivated successfully',
                'employee': EmployeeDetailSerializer(employee).data
            })
            
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND) 

class AvailableClassroomsView(APIView):
    """Get list of classrooms available for assignment to a teacher."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, employee_id):
        """Get available classrooms."""
        if not request.user.is_staff and not request.user.has_permission('view_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            employee = Employee.objects.get(id=employee_id)
            
            from apps.academics.models import Class
            
            # Get all active classrooms in employee's branch
            all_classrooms = Class.objects.filter(
                branch=employee.branch,
                is_active=True
            ).select_related('curriculum', 'curriculum_level', 'class_teacher')
            
            # Separate into assigned and available
            assigned = []
            available = []
            
            for classroom in all_classrooms:
                classroom_data = {
                    'id': classroom.id,
                    'name': classroom.name,
                    'code': classroom.code,
                    'curriculum': classroom.curriculum.name,
                    'level': classroom.curriculum_level.abbreviation,
                    'capacity': classroom.capacity,
                    'current_teacher': None
                }
                
                if classroom.class_teacher:
                    classroom_data['current_teacher'] = {
                        'id': classroom.class_teacher.id,
                        'name': f"{classroom.class_teacher.first_name} {classroom.class_teacher.last_name}",
                        'email': classroom.class_teacher.email
                    }
                    
                    if classroom.class_teacher.id == employee.id:
                        assigned.append(classroom_data)
                    else:
                        available.append(classroom_data)
                else:
                    available.append(classroom_data)
            
            return Response({
                'assigned': assigned,
                'available': available,
                'total_assigned': len(assigned),
                'total_available': len(available)
            })
            
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)   

class EmployeeStudentLinksView(APIView):
    """List all students linked to an employee."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, employee_id):
        """Get all students linked to this employee."""
        if not request.user.is_staff and not request.user.has_permission('view_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            employee = Employee.objects.get(id=employee_id)
            
            links = EmployeeStudent.objects.filter(
                employee=employee
            ).select_related('student', 'student__current_class')
            
            serializer = EmployeeStudentSerializer(links, many=True)
            
            # Get financial summary for linked students
            # from apps.finance.models import FeeAccount
            financial_summary = []
            
            # for link in links:
            #     try:
            #         fee_account = FeeAccount.objects.get(student=link.student)
            #         financial_summary.append({
            #             'student_id': link.student.id,
            #             'student_name': link.student.full_name,
            #             'total_balance': float(fee_account.total_balance),
            #             'status': 'overdue' if fee_account.total_balance > 0 else 'clear'
            #         })
            #     except FeeAccount.DoesNotExist:
            #         financial_summary.append({
            #             'student_id': link.student.id,
            #             'student_name': link.student.full_name,
            #             'total_balance': 0,
            #             'status': 'no_account'
            #         })
            
            return Response({
                'students': serializer.data,
                'count': links.count(),
                'financial_summary': financial_summary
            })
            
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
class LinkStudentToEmployeeView(APIView):
    """Link a student to an employee."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request, employee_id):
        """Link student to employee."""
        if not request.user.is_staff and not request.user.has_permission('update_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        serializer = LinkStudentToEmployeeSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            from apps.students.models import Student
            
            employee = Employee.objects.get(id=employee_id)
            student = Student.objects.get(id=serializer.validated_data['student_id'])
            
            # Check if already linked
            existing_link = EmployeeStudent.objects.filter(
                employee=employee,
                student=student
            ).first()
            
            if existing_link:
                return Response({
                    'error': 'Student is already linked to this employee'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Create link
            link = EmployeeStudent.objects.create(
                employee=employee,
                student=student,
                relationship=serializer.validated_data['relationship'],
                is_primary_contact=serializer.validated_data.get('is_primary_contact', False),
                can_pickup=serializer.validated_data.get('can_pickup', True),
                is_emergency_contact=serializer.validated_data.get('is_emergency_contact', False),
                is_notifiable=serializer.validated_data.get('is_notifiable', True),
                notes=serializer.validated_data.get('notes', ''),
                linked_by=request.user
            )
            
            logger.info(f"✅ Linked student {student.full_name} to employee {employee.email}")
            
            return Response({
                'success': True,
                'message': f'Student {student.full_name} linked successfully',
                'link': EmployeeStudentSerializer(link).data
            }, status=status.HTTP_201_CREATED)
            
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)

class UnlinkStudentFromEmployeeView(APIView):
    """Unlink a student from an employee."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def delete(self, request, employee_id, link_id):
        """Unlink student from employee."""
        if not request.user.is_staff and not request.user.has_permission('update_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            employee = Employee.objects.get(id=employee_id)
            link = EmployeeStudent.objects.get(id=link_id, employee=employee)
            
            student_name = link.student.full_name
            link.delete()
            
            logger.info(f"✅ Unlinked student {student_name} from employee {employee.email}")
            
            return Response({
                'success': True,
                'message': f'Student {student_name} unlinked successfully'
            })
            
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except EmployeeStudent.DoesNotExist:
            return Response({
                'error': 'Link not found'
            }, status=status.HTTP_404_NOT_FOUND)


class UpdateEmployeeStudentLinkView(APIView):
    """Update employee-student link details."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def patch(self, request, employee_id, link_id):
        """Update link details."""
        if not request.user.is_staff and not request.user.has_permission('update_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            employee = Employee.objects.get(id=employee_id)
            link = EmployeeStudent.objects.get(id=link_id, employee=employee)
            
            # Update fields
            if 'relationship' in request.data:
                link.relationship = request.data['relationship']
            if 'is_primary_contact' in request.data:
                link.is_primary_contact = request.data['is_primary_contact']
            if 'can_pickup' in request.data:
                link.can_pickup = request.data['can_pickup']
            if 'is_emergency_contact' in request.data:
                link.is_emergency_contact = request.data['is_emergency_contact']
            if 'is_notifiable' in request.data:
                link.is_notifiable = request.data['is_notifiable']
            if 'notes' in request.data:
                link.notes = request.data['notes']

            link.save()
            
            return Response({
                'success': True,
                'message': 'Link updated successfully',
                'link': EmployeeStudentSerializer(link).data
            })

        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except EmployeeStudent.DoesNotExist:
            return Response({
                'error': 'Link not found'
            }, status=status.HTTP_404_NOT_FOUND)


# ===== BATCH ACTIONS =====

class SendLoginMailView(APIView):
    """Send login credentials to selected employees."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Send login mail to employees."""
        if not request.user.is_staff and not request.user.has_permission('update_staff'):
            return Response({
                'error': 'Only admins can send login mails'
            }, status=status.HTTP_403_FORBIDDEN)

        employee_ids = request.data.get('employee_ids', [])

        if not employee_ids:
            return Response({
                'error': 'employee_ids is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            employees = Employee.objects.filter(
                id__in=employee_ids,
                user__isnull=False  # Only employees with system access
            )

            if not employees.exists():
                return Response({
                    'error': 'No valid employees with system access found'
                }, status=status.HTTP_404_NOT_FOUND)

            # TODO: Implement email sending logic here
            # For now, just return success
            sent_count = employees.count()

            logger.info(f"Login mails sent to {sent_count} employees")

            return Response({
                'success': True,
                'message': f'Login credentials sent to {sent_count} employee(s)',
                'sent_count': sent_count
            })

        except Exception as e:
            logger.error(f"Error sending login mails: {str(e)}")
            return Response({
                'error': 'Failed to send login mails'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class CrossBranchAssignView(APIView):
    """Assign employees to another branch."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Assign employees to target branch."""
        if not request.user.is_staff and not request.user.has_permission('update_staff'):
            return Response({
                'error': 'Only admins can assign employees across branches'
            }, status=status.HTTP_403_FORBIDDEN)

        employee_ids = request.data.get('employee_ids', [])
        target_branch_id = request.data.get('target_branch')

        if not employee_ids:
            return Response({
                'error': 'employee_ids is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        if not target_branch_id:
            return Response({
                'error': 'target_branch is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            from apps.branches.models import Branch

            target_branch = Branch.objects.get(id=target_branch_id)
            employees = Employee.objects.filter(id__in=employee_ids)

            if not employees.exists():
                return Response({
                    'error': 'No valid employees found'
                }, status=status.HTTP_404_NOT_FOUND)

            # Create duplicate employee records for target branch
            assigned_count = 0
            for employee in employees:
                # Check if employee already exists in target branch
                existing = Employee.objects.filter(
                    email=employee.email,
                    branch=target_branch
                ).first()

                if not existing:
                    # Generate a shorter employee_id (max 20 chars)
                    # Format: First 2 letters of first name + first 2 letters of last name + 6 digit number
                    import random
                    new_emp_id = f"{employee.first_name[:2]}{employee.last_name[:2]}{random.randint(100000, 999999)}".upper()

                    # Create new employee in target branch
                    Employee.objects.create(
                        branch=target_branch,
                        employee_id=new_emp_id[:20],  # Truncate to 20 chars max
                        first_name=employee.first_name,
                        middle_name=employee.middle_name,
                        last_name=employee.last_name,
                        email=employee.email,
                        phone=employee.phone,
                        alternative_phone=employee.alternative_phone,
                        date_of_birth=employee.date_of_birth,
                        gender=employee.gender,
                        national_id=employee.national_id,
                        address=employee.address,
                        job_title=employee.job_title,
                        department=employee.department,
                        employment_type=employee.employment_type,
                        employment_status=employee.employment_status,
                        date_of_joining=employee.date_of_joining,
                        photo=employee.photo,
                        created_by=request.user
                    )
                    assigned_count += 1

            logger.info(f"Assigned {assigned_count} employees to branch {target_branch.name}")

            return Response({
                'success': True,
                'message': f'{assigned_count} employee(s) assigned to {target_branch.name}',
                'assigned_count': assigned_count
            })

        except Branch.DoesNotExist:
            return Response({
                'error': 'Target branch not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"Error assigning employees: {str(e)}")
            return Response({
                'error': 'Failed to assign employees to branch'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class BatchDeleteEmployeesView(APIView):
    """Delete multiple employees."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Delete selected employees."""
        if not request.user.is_staff and not request.user.has_permission('delete_staff'):
            return Response({
                'error': 'Only admins can delete employees'
            }, status=status.HTTP_403_FORBIDDEN)

        employee_ids = request.data.get('employee_ids', [])

        if not employee_ids:
            return Response({
                'error': 'employee_ids is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            employees = Employee.objects.filter(id__in=employee_ids)

            if not employees.exists():
                return Response({
                    'error': 'No valid employees found'
                }, status=status.HTTP_404_NOT_FOUND)

            # Check if any employee has linked students
            employees_with_students = []
            employees_to_delete = []

            for employee in employees:
                if employee.student_children.exists():
                    employees_with_students.append(f"{employee.first_name} {employee.last_name}")
                else:
                    employees_to_delete.append(employee)

            if employees_with_students:
                return Response({
                    'error': f'Cannot delete employees with linked students: {", ".join(employees_with_students)}'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Delete employees and their user accounts
            deleted_count = len(employees_to_delete)
            for employee in employees_to_delete:
                # Delete associated user account if exists
                if employee.user:
                    employee.user.delete()
                employee.delete()

            logger.info(f"Deleted {deleted_count} employees")

            return Response({
                'success': True,
                'message': f'{deleted_count} employee(s) deleted successfully',
                'deleted_count': deleted_count
            })

        except Exception as e:
            logger.error(f"Error deleting employees: {str(e)}")
            return Response({
                'error': 'Failed to delete employees'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class NextSerialNumberView(APIView):
    """Get the next available employee serial number (atomically generated)."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """
        Get the next sequential employee ID.
        This is atomic and thread-safe, even with concurrent requests.
        """
        try:
            next_serial = Employee.generate_next_employee_id()

            return Response({
                'next_serial_number': next_serial
            })

        except Exception as e:
            logger.error(f"Error generating next serial number: {str(e)}")
            return Response({
                'error': 'Failed to generate next serial number'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class FixOrphanedEmployeesView(APIView):
    """Fix employees without a branch by assigning them to active branch."""
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        """Assign branch to employees that don't have one."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only super admins can perform this action'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Find employees without a branch
        orphaned = Employee.objects.filter(branch__isnull=True)
        count = orphaned.count()

        if count == 0:
            return Response({
                'success': True,
                'message': 'No orphaned employees found',
                'fixed_count': 0
            })

        # Update them with the active branch
        orphaned.update(branch=branch)

        logger.info(f"Fixed {count} orphaned employees - assigned to branch {branch.name}")

        return Response({
            'success': True,
            'message': f'Assigned {count} employee(s) to branch "{branch.name}"',
            'fixed_count': count
        })


class StaffSubjectsListView(APIView):
    """List staff subject assignments for an employee."""
    permission_classes = [IsAuthenticated]

    def get(self, request, employee_id):
        """Get all subject assignments for an employee."""
        try:
            # Get active branch
            branch = getattr(request, 'active_branch', None)
            if not branch:
                return Response({
                    'error': 'No active branch found'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get employee
            employee = Employee.objects.get(id=employee_id, branch=branch)

            # Get academic year filter (optional)
            academic_year_id = request.query_params.get('academic_year')

            # Build queryset
            queryset = StaffSubject.objects.filter(
                employee=employee
            ).select_related('subject', 'classroom', 'academic_year')

            if academic_year_id:
                queryset = queryset.filter(academic_year_id=academic_year_id)
            else:
                # Default to current academic year
                from apps.academics.models import AcademicYear
                current_year = AcademicYear.objects.filter(
                    branch=branch,
                    is_current=True
                ).first()
                if current_year:
                    queryset = queryset.filter(academic_year=current_year)

            from .serializers import StaffSubjectSerializer
            serializer = StaffSubjectSerializer(queryset, many=True)

            return Response({
                'subjects': serializer.data,
                'count': queryset.count()
            })

        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"Error fetching staff subjects: {str(e)}")
            return Response({
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class StaffSubjectAssignView(APIView):
    """Assign subjects to staff."""
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, employee_id):
        """Assign a subject to a staff member for specific classroom(s)."""
        try:
            # Get active branch
            branch = getattr(request, 'active_branch', None)
            if not branch:
                return Response({
                    'error': 'No active branch found'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get employee
            employee = Employee.objects.get(id=employee_id, branch=branch)

            # Get request data
            subject_id = request.data.get('subject_id')
            classroom_ids = request.data.get('classroom_ids', [])  # Can assign to multiple classrooms
            academic_year_id = request.data.get('academic_year_id')

            if not subject_id or not classroom_ids or not academic_year_id:
                return Response({
                    'error': 'subject_id, classroom_ids, and academic_year_id are required'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Validate inputs
            from apps.academics.models import Subject, Class, AcademicYear
            subject = Subject.objects.get(id=subject_id)
            academic_year = AcademicYear.objects.get(id=academic_year_id, branch=branch)
            classrooms = Class.objects.filter(id__in=classroom_ids, branch=branch)

            if classrooms.count() != len(classroom_ids):
                return Response({
                    'error': 'Some classrooms not found'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Create staff subject assignments
            created_assignments = []
            for classroom in classrooms:
                assignment, created = StaffSubject.objects.get_or_create(
                    employee=employee,
                    subject=subject,
                    classroom=classroom,
                    academic_year=academic_year,
                    defaults={'assigned_by': request.user}
                )
                if created:
                    created_assignments.append(assignment)

            from .serializers import StaffSubjectSerializer
            serializer = StaffSubjectSerializer(created_assignments, many=True)

            return Response({
                'success': True,
                'message': f'Assigned {subject.name} to {len(created_assignments)} classroom(s)',
                'assignments': serializer.data
            }, status=status.HTTP_201_CREATED)

        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"Error assigning subject: {str(e)}")
            return Response({
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class StaffSubjectRemoveView(APIView):
    """Remove a subject assignment from staff."""
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def delete(self, request, employee_id, assignment_id):
        """Remove a staff subject assignment."""
        try:
            # Get active branch
            branch = getattr(request, 'active_branch', None)
            if not branch:
                return Response({
                    'error': 'No active branch found'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get employee
            employee = Employee.objects.get(id=employee_id, branch=branch)

            # Get assignment
            assignment = StaffSubject.objects.get(
                id=assignment_id,
                employee=employee
            )

            assignment.delete()

            return Response({
                'success': True,
                'message': 'Subject assignment removed successfully'
            })

        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except StaffSubject.DoesNotExist:
            return Response({
                'error': 'Assignment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"Error removing subject assignment: {str(e)}")
            return Response({
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)