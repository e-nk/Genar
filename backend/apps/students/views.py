from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from django.core.cache import cache
import logging

from .models import Student
from .serializers import StudentSerializer, StudentDetailSerializer

logger = logging.getLogger(__name__)


class StudentListView(APIView):
    """List all students with filtering."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all students filtered by active branch and query params."""
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Check if filtering by classroom first
        classroom_filter = request.query_params.get('classroom')

        # Don't cache classroom-filtered queries as they change frequently
        should_cache = not classroom_filter

        # Build cache key based on filters
        filters_str = request.GET.urlencode()
        cache_key = f'students_list_{branch.id}_{filters_str}'

        # Try to get from cache first (only if not filtering by classroom)
        if should_cache:
            cached_data = cache.get(cache_key)
            if cached_data:
                logger.info(f"✅ Cache HIT for students list")
                return Response(cached_data)
            logger.info(f"❌ Cache MISS for students list")
        else:
            logger.info(f"⚠️  Skipping cache for classroom-filtered query")

        # Optimize query with select_related
        # If filtering by classroom, show students from historical records AND current assignments
        if classroom_filter:
            from apps.academics.models import StudentClassroom
            from django.db.models import Q

            # Get student IDs from StudentClassroom historical records
            historical_student_ids = list(StudentClassroom.objects.filter(
                classroom_id=classroom_filter
            ).values_list('student_id', flat=True).distinct())

            logger.info(f"🔍 Classroom {classroom_filter}: Found {len(historical_student_ids)} students in StudentClassroom records: {historical_student_ids}")

            # Show students who either:
            # 1. Have a StudentClassroom record for this classroom (historical - for allocated/promoted students)
            # 2. OR their current_class is this classroom (for initially assigned students)
            students = Student.objects.filter(
                Q(id__in=historical_student_ids) | Q(current_class_id=classroom_filter)
            ).select_related('current_class', 'branch').distinct()

            logger.info(f"🔍 Classroom {classroom_filter}: Final query will return {students.count()} students")
        else:
            # Otherwise, filter by branch
            students = Student.objects.filter(branch=branch).select_related(
                'current_class', 'branch'
            )

        # Apply other filters
        status_filter = request.query_params.get('status')
        if status_filter:
            students = students.filter(status=status_filter)

        gender_filter = request.query_params.get('gender')
        if gender_filter:
            students = students.filter(gender=gender_filter)
        
        mode_filter = request.query_params.get('mode_of_learning')
        if mode_filter:
            students = students.filter(mode_of_learning=mode_filter)
        
        # ⭐ SEARCH - using only existing fields
        search = request.query_params.get('search')
        if search:
            students = students.filter(
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search) |
                Q(middle_name__icontains=search) |
                Q(admission_number__icontains=search) |
                Q(unique_personal_id__icontains=search)
            )
        
        # ⭐ ADD is_active FILTER (using status field)
        is_active = request.query_params.get('is_active')
        if is_active is not None:
            if is_active.lower() == 'true':
                students = students.filter(status='active')
            else:
                students = students.exclude(status='active')
        
        # Ordering
        order_by = request.query_params.get('order_by', 'admission_number')
        if order_by == 'name':
            students = students.order_by('first_name', 'last_name')
        elif order_by == '-name':
            students = students.order_by('-first_name', '-last_name')
        elif order_by == '-admission_number':
            students = students.order_by('-admission_number')
        else:
            students = students.order_by('admission_number')
        
        serializer = StudentSerializer(students, many=True)
        
        response_data = {
            'students': serializer.data,
            'count': students.count()
        }

        # Cache for 2 minutes (only if not filtering by classroom)
        if should_cache:
            cache.set(cache_key, response_data, timeout=120)

        return Response(response_data)


class StudentCreateView(APIView):
    """Create new student."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Create new student."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can add students'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        data = request.data.copy()
        data['branch'] = branch.id
        
        serializer = StudentSerializer(data=data)
        
        if serializer.is_valid():
            student = serializer.save()
            
            # Simple cache invalidation - clear the main list cache
            cache.delete(f'students_list_{branch.id}_')
            
            return Response({
                'success': True,
                'message': 'Student added successfully',
                'student': StudentSerializer(student).data
            }, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class StudentDetailView(APIView):
    """Get detailed information about a specific student."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, student_id):
        """Get student details with parents, guardians, and employee-parents."""
        if not request.user.is_staff and not request.user.has_permission('view_student'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            student = Student.objects.select_related(
                'current_class__curriculum',
                'branch'
            ).get(id=student_id)
            
            # Serialize data
            serializer = StudentDetailSerializer(student)
            
            # Get regular parents - use try/except in case model doesn't exist yet
            parents_data = []
            try:
                from apps.parents.models import Parent
                # Try to get parent-student links
                parent_links = Parent.objects.filter(
                    students__id=student_id
                ).distinct()
                
                for parent in parent_links:
                    parents_data.append({
                        'id': parent.id,
                        'parent_name': parent.full_name,
                        'parent_email': parent.email,
                        'parent_phone': parent.phone_number,
                        'relationship': 'parent'  # You can enhance this later
                    })
            except Exception as e:
                logger.warning(f"Could not load parents: {e}")
            
            # Get employee-parents
            employee_parents = []
            try:
                from apps.employees.models import EmployeeStudent
                employee_links = EmployeeStudent.objects.filter(
                    student=student
                ).select_related('employee')
                
                for link in employee_links:
                    employee_parents.append({
                        'id': link.id,
                        'employee_id': link.employee.id,
                        'employee_number': link.employee.employee_id,
                        'full_name': link.employee.full_name,
                        'email': link.employee.email,
                        'phone': link.employee.phone,
                        'photo': link.employee.photo.url if hasattr(link.employee, 'photo') and link.employee.photo else None,
                        'relationship': link.relationship,
                        'is_primary_contact': link.is_primary_contact,
                        'can_pickup': link.can_pickup,
                        'type': 'employee'
                    })
            except Exception as e:
                logger.warning(f"Could not load employee-parents: {e}")
            
            return Response({
                'student': serializer.data,
                'parents': parents_data,
                'employee_parents': employee_parents,
                'parent_count': len(parents_data) + len(employee_parents)
            })
            
        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def patch(self, request, student_id):
        """Update student."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update students'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        try:
            student = Student.objects.get(
                id=student_id,
                branch=branch
            )
            
            serializer = StudentSerializer(student, data=request.data, partial=True)
            
            if serializer.is_valid():
                student = serializer.save()
                
                # Invalidate caches
                cache.delete(f'student_detail_{branch.id}_{student_id}')
                cache.delete(f'students_list_{branch.id}_')
                
                return Response({
                    'success': True,
                    'message': 'Student updated successfully',
                    'student': StudentSerializer(student).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, student_id):
        """Change student status to inactive (soft delete)."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete students'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        try:
            student = Student.objects.get(
                id=student_id,
                branch=branch
            )
            
            # Soft delete - change status to inactive
            student.status = 'inactive'
            student.save()
            
            # Invalidate caches
            cache.delete(f'student_detail_{branch.id}_{student_id}')
            cache.delete(f'students_list_{branch.id}_')
            
            return Response({
                'success': True,
                'message': 'Student marked as inactive'
            })
            
        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)


class StudentUnlinkEmployeeView(APIView):
    """Unlink an employee from a student."""
    permission_classes = [IsAuthenticated]
    
    def delete(self, request, student_id, link_id):
        """Remove employee-student link."""
        if not request.user.is_staff and not request.user.has_permission('manage_parent_student_links'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            student = Student.objects.get(id=student_id)
            
            from apps.employees.models import EmployeeStudent
            link = EmployeeStudent.objects.get(id=link_id, student=student)
            
            employee_name = link.employee.full_name
            link.delete()
            
            logger.info(f"✅ Unlinked employee {employee_name} from student {student.full_name}")
            
            return Response({
                'message': f'Employee {employee_name} unlinked successfully'
            })
            
        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({
                'error': 'Link not found'
            }, status=status.HTTP_404_NOT_FOUND)