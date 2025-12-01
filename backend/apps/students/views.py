from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from django.db.models import Q
from django.core.cache import cache
from django.conf import settings
from django.db import transaction
import logging
import uuid
import boto3
from botocore.exceptions import ClientError
import csv
import io
from datetime import datetime

from .models import Student
from .serializers import StudentSerializer, StudentDetailSerializer
from .utils import generate_admission_number, get_upload_path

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

        # Pagination
        page = int(request.query_params.get('page', 1))
        page_size = int(request.query_params.get('page_size', 50))

        total_count = students.count()
        start = (page - 1) * page_size
        end = start + page_size

        paginated_students = students[start:end]
        serializer = StudentSerializer(paginated_students, many=True)

        # Calculate if there's a next page
        has_next = end < total_count
        next_url = None
        if has_next:
            next_url = f"?page={page + 1}&page_size={page_size}"

        response_data = {
            'students': serializer.data,
            'count': total_count,
            'next': next_url,
            'page': page,
            'page_size': page_size,
            'total_pages': (total_count + page_size - 1) // page_size
        }

        # Cache for 2 minutes (only if not filtering by classroom)
        if should_cache:
            cache.set(cache_key, response_data, timeout=120)

        return Response(response_data)


class StudentCreateView(APIView):
    """Create new student."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Create new student with auto-generated admission number."""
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

        # Auto-generate admission number if not provided
        # This uses database-level locking to prevent conflicts
        if not data.get('admission_number'):
            data['admission_number'] = generate_admission_number(branch)
            logger.info(f"✅ Auto-generated admission number: {data['admission_number']}")

        serializer = StudentSerializer(data=data)

        if serializer.is_valid():
            student = serializer.save()

            # If student has a classroom, create StudentClassroom record
            if student.current_class:
                from apps.academics.models import StudentClassroom
                StudentClassroom.objects.get_or_create(
                    student=student,
                    classroom=student.current_class,
                    academic_year=student.current_class.academic_year,
                    defaults={'assignment_type': 'initial'}
                )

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


class StudentCrossBranchAssignView(APIView):
    """Assign students across branches."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Assign students to a different branch."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can assign students across branches'
            }, status=status.HTTP_403_FORBIDDEN)

        source_branch = getattr(request, 'active_branch', None)
        if not source_branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        student_ids = request.data.get('student_ids', [])
        target_branch_id = request.data.get('target_branch')

        if not student_ids:
            return Response({
                'error': 'No students selected'
            }, status=status.HTTP_400_BAD_REQUEST)

        if not target_branch_id:
            return Response({
                'error': 'Target branch is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            from apps.branches.models import Branch
            target_branch = Branch.objects.get(id=target_branch_id)

            # Get students - ONLY from the current active branch
            students = Student.objects.filter(id__in=student_ids, branch=source_branch)
            count = students.count()

            if count == 0:
                return Response({
                    'error': 'No valid students found in this branch'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Update students' branch
            students.update(branch=target_branch, current_class=None)

            # Invalidate cache for both branches
            cache.delete(f'students_list_{source_branch.id}_')
            cache.delete(f'students_list_{target_branch.id}_')

            logger.info(f"✅ Assigned {count} students to branch {target_branch.name}")

            return Response({
                'success': True,
                'message': f'Successfully assigned {count} student(s) to {target_branch.name}'
            })

        except Branch.DoesNotExist:
            return Response({
                'error': 'Target branch not found'
            }, status=status.HTTP_404_NOT_FOUND)


class StudentAllocateClassroomView(APIView):
    """Allocate students to a classroom."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Allocate students to a classroom."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can allocate students'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        student_ids = request.data.get('student_ids', [])
        classroom_id = request.data.get('classroom')
        set_as_current = request.data.get('set_as_current', True)

        if not student_ids:
            return Response({
                'error': 'No students selected'
            }, status=status.HTTP_400_BAD_REQUEST)

        if not classroom_id:
            return Response({
                'error': 'Classroom is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            from apps.academics.models import Class, StudentClassroom, StudentSubject

            # Verify classroom belongs to the active branch
            classroom = Class.objects.get(id=classroom_id, branch=branch)

            # Get students - ONLY from the active branch
            students = Student.objects.filter(id__in=student_ids, branch=branch)
            count = students.count()

            if count == 0:
                return Response({
                    'error': 'No valid students found in this branch'
                }, status=status.HTTP_400_BAD_REQUEST)

            already_assigned = []
            subjects_moved_count = 0

            for student in students:
                # Check if student is already in this classroom
                exists = StudentClassroom.objects.filter(
                    student=student,
                    classroom=classroom,
                    academic_year=classroom.academic_year
                ).exists()

                if exists:
                    already_assigned.append(student.full_name)
                    continue

                old_classroom = student.current_class

                # Preserve OLD classroom record (if they have one)
                if old_classroom and old_classroom != classroom:
                    StudentClassroom.objects.get_or_create(
                        student=student,
                        classroom=old_classroom,
                        academic_year=old_classroom.academic_year,
                        defaults={'assignment_type': 'initial'}
                    )

                    # Move student's subjects to new classroom (within same branch only)
                    if old_classroom.branch == classroom.branch:
                        # Update existing subject assignments to point to new classroom
                        updated = StudentSubject.objects.filter(
                            student=student,
                            classroom=old_classroom
                        ).update(classroom=classroom)
                        subjects_moved_count += updated
                        logger.info(f"📚 Moved {updated} subject(s) for student {student.full_name} from {old_classroom.name} to {classroom.name}")

                # Create NEW classroom record
                StudentClassroom.objects.get_or_create(
                    student=student,
                    classroom=classroom,
                    academic_year=classroom.academic_year,
                    defaults={'assignment_type': 'promotion'}
                )

            # Return error if all students already assigned
            if already_assigned and len(already_assigned) == count:
                return Response({
                    'error': f'Student(s) already assigned to this classroom: {", ".join(already_assigned)}'
                }, status=status.HTTP_400_BAD_REQUEST)

            # If set_as_current is True, update current_class pointer
            if set_as_current:
                students.update(current_class=classroom)
                if already_assigned:
                    message = f'Moved {count - len(already_assigned)} student(s) to {classroom.name}. Already assigned: {", ".join(already_assigned)}'
                else:
                    message = f'Successfully moved {count} student(s) to {classroom.name}'
            else:
                if already_assigned:
                    message = f'Allocated {count - len(already_assigned)} student(s). Already assigned: {", ".join(already_assigned)}'
                else:
                    message = f'Successfully allocated {count} student(s) to {classroom.name}'

            # Add subjects moved info to message
            if subjects_moved_count > 0:
                message += f' ({subjects_moved_count} subject assignment(s) transferred)'

            # Invalidate cache for this branch only
            cache.delete(f'students_list_{branch.id}_')

            logger.info(f"✅ Allocated {count} students to classroom {classroom.name} (set_as_current={set_as_current}, subjects_moved={subjects_moved_count})")

            return Response({
                'success': True,
                'message': message
            })

        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)


class StudentBatchUpdateView(APIView):
    """Batch update students."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Batch update student field."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can batch update students'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        student_ids = request.data.get('student_ids', [])
        field = request.data.get('field')
        value = request.data.get('value')

        if not student_ids:
            return Response({
                'error': 'No students selected'
            }, status=status.HTTP_400_BAD_REQUEST)

        if not field or not value:
            return Response({
                'error': 'Field and value are required'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate field
        allowed_fields = ['status', 'mode_of_learning']
        if field not in allowed_fields:
            return Response({
                'error': f'Invalid field. Allowed fields: {", ".join(allowed_fields)}'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get students - ONLY from the active branch
            students = Student.objects.filter(id__in=student_ids, branch=branch)
            count = students.count()

            if count == 0:
                return Response({
                    'error': 'No valid students found in this branch'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Update students
            students.update(**{field: value})

            # Invalidate cache for this branch only
            cache.delete(f'students_list_{branch.id}_')

            logger.info(f"✅ Updated {count} students: {field}={value}")

            return Response({
                'success': True,
                'message': f'Successfully updated {count} student(s)'
            })

        except Exception as e:
            logger.error(f"Error batch updating students: {e}")
            return Response({
                'error': 'Failed to update students'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class PhotoUploadView(APIView):
    """
    Upload photo to Cloudflare R2 with branch-specific structure.
    Can be used for students, parents, or employees.
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        """Upload photo to R2 storage."""
        if not request.user.is_staff:
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        photo = request.FILES.get('photo')
        entity_type = request.data.get('entity_type', 'students')  # students, parents, or employees

        if not photo:
            return Response({
                'error': 'No photo provided'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate file type
        allowed_extensions = ['.jpg', '.jpeg', '.png', '.webp']
        file_ext = photo.name.lower()[photo.name.rfind('.'):]
        if file_ext not in allowed_extensions:
            return Response({
                'error': f'Invalid file type. Allowed: {", ".join(allowed_extensions)}'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate file size (max 5MB)
        if photo.size > 5 * 1024 * 1024:
            return Response({
                'error': 'File too large. Maximum size is 5MB'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get school subdomain from request (tenant is set by django-tenants middleware)
            tenant = getattr(request, 'tenant', None)
            school_subdomain = tenant.schema_name if tenant else 'default'

            # Generate upload path
            upload_path = get_upload_path(
                school_subdomain,
                branch.id,
                entity_type,
                photo.name
            )

            # Upload to R2
            s3_client = boto3.client(
                's3',
                endpoint_url=settings.R2_ENDPOINT_URL,
                aws_access_key_id=settings.R2_ACCESS_KEY_ID,
                aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
                region_name='auto'
            )

            # Upload file
            s3_client.upload_fileobj(
                photo,
                settings.R2_BUCKET_NAME,
                upload_path,
                ExtraArgs={
                    'ContentType': photo.content_type,
                }
            )

            # Generate public URL (ensure https:// protocol)
            if settings.AWS_S3_CUSTOM_DOMAIN:
                photo_url = f"https://{settings.AWS_S3_CUSTOM_DOMAIN}/{upload_path}"
            else:
                # Fallback to R2 endpoint
                photo_url = f"{settings.R2_ENDPOINT_URL}/{settings.R2_BUCKET_NAME}/{upload_path}"

            logger.info(f"✅ Photo uploaded: {photo_url}")

            return Response({
                'success': True,
                'photo_url': photo_url,
                'message': 'Photo uploaded successfully'
            })

        except ClientError as e:
            logger.error(f"R2 upload error: {e}")
            return Response({
                'error': 'Failed to upload photo to storage'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        except Exception as e:
            logger.error(f"Photo upload error: {e}")
            return Response({
                'error': 'Failed to upload photo'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class StudentSubjectsListView(APIView):
    """Get all subjects for a specific student."""
    permission_classes = [IsAuthenticated]

    def get(self, request, student_id):
        """Get student's subjects."""
        try:
            student = Student.objects.get(
                id=student_id,
                branch=request.active_branch
            )

            # Get all subjects for this student
            from apps.academics.models import StudentSubject

            student_subjects = StudentSubject.objects.filter(
                student=student
            ).select_related('subject', 'classroom')

            subjects_data = []
            for ss in student_subjects:
                subjects_data.append({
                    'id': ss.subject.id,
                    'name': ss.subject.name,
                    'code': ss.subject.code,
                    'abbreviation': ss.subject.abbreviation,
                    'classroom_id': ss.classroom.id,
                    'classroom_name': ss.classroom.name,
                    'is_compulsory': ss.is_compulsory,
                    'assigned_date': ss.assigned_date.isoformat()
                })

            return Response({
                'subjects': subjects_data,
                'count': len(subjects_data)
            })

        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)


class StudentSubjectsAddView(APIView):
    """Add subjects to a student."""
    permission_classes = [IsAuthenticated]

    def post(self, request, student_id):
        """Add subjects to student."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can manage student subjects'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            student = Student.objects.get(
                id=student_id,
                branch=request.active_branch
            )

            subject_ids = request.data.get('subject_ids', [])

            if not subject_ids:
                return Response({
                    'error': 'No subjects selected'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get student's current classroom
            if not student.current_class:
                return Response({
                    'error': 'Student must be assigned to a classroom before adding subjects'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get subjects
            from apps.academics.models import Subject, StudentSubject

            subjects = Subject.objects.filter(id__in=subject_ids)

            added_count = 0
            already_assigned_count = 0
            updated_count = 0

            # Add subjects to student
            for subject in subjects:
                # Check if student already has this subject in ANY classroom
                existing = StudentSubject.objects.filter(
                    student=student,
                    subject=subject
                ).first()

                if existing:
                    # Subject already assigned
                    if existing.classroom == student.current_class:
                        # Same classroom, nothing to do
                        already_assigned_count += 1
                    else:
                        # Different classroom - update to current classroom
                        existing.classroom = student.current_class
                        existing.save(update_fields=['classroom', 'updated_at'])
                        updated_count += 1
                        logger.info(f"📚 Updated subject {subject.name} for student {student.full_name} to classroom {student.current_class.name}")
                else:
                    # Create new assignment
                    StudentSubject.objects.create(
                        student=student,
                        subject=subject,
                        classroom=student.current_class,
                        is_compulsory=False
                    )
                    added_count += 1

            logger.info(f"✅ Added {added_count} subjects to student {student.full_name} ({already_assigned_count} already existed, {updated_count} updated)")

            # Build response message
            parts = []
            if added_count > 0:
                parts.append(f'Added {added_count} subject(s)')
            if updated_count > 0:
                parts.append(f'updated {updated_count}')
            if already_assigned_count > 0:
                parts.append(f'{already_assigned_count} already existed')

            message = '. '.join(parts) if parts else 'No changes made'

            return Response({
                'success': True,
                'message': message,
                'added': added_count,
                'updated': updated_count,
                'already_existed': already_assigned_count
            })

        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)


class StudentSubjectsRemoveView(APIView):
    """Remove subjects from a student."""
    permission_classes = [IsAuthenticated]

    def post(self, request, student_id):
        """Remove subjects from student."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can manage student subjects'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            student = Student.objects.get(
                id=student_id,
                branch=request.active_branch
            )

            subject_ids = request.data.get('subject_ids', [])

            if not subject_ids:
                return Response({
                    'error': 'No subjects selected'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Remove subject assignments
            from apps.academics.models import StudentSubject

            deleted_count = StudentSubject.objects.filter(
                student=student,
                subject_id__in=subject_ids
            ).delete()[0]

            logger.info(f"✅ Removed {deleted_count} subjects from student {student.full_name}")

            return Response({
                'success': True,
                'message': f'Successfully removed {deleted_count} subject(s)'
            })

        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)


class StudentClassroomsListView(APIView):
    """Get all classrooms a student has been assigned to."""
    permission_classes = [IsAuthenticated]

    def get(self, request, student_id):
        """Get student's classroom history."""
        try:
            student = Student.objects.get(
                id=student_id,
                branch=request.active_branch
            )

            # Get all classrooms from StudentClassroom records
            from apps.academics.models import StudentClassroom, Class
            from datetime import datetime

            student_classrooms = StudentClassroom.objects.filter(
                student=student
            ).select_related('classroom')

            classrooms_data = []
            classroom_ids_seen = set()

            # Add classrooms from StudentClassroom records
            for sc in student_classrooms:
                classroom_ids_seen.add(sc.classroom_id)
                student_count = Student.objects.filter(current_class=sc.classroom).count()

                classrooms_data.append({
                    'id': sc.id,
                    'classroom_id': sc.classroom_id,
                    'classroom_name': sc.classroom.name,
                    'student_count': student_count,
                    'assigned_date': sc.assigned_date.isoformat()
                })

            # If student has a current_class that's not in StudentClassroom records, add it
            if student.current_class and student.current_class.id not in classroom_ids_seen:
                student_count = Student.objects.filter(current_class=student.current_class).count()

                classrooms_data.append({
                    'id': 0,  # Temporary ID for current class not in records
                    'classroom_id': student.current_class.id,
                    'classroom_name': student.current_class.name,
                    'student_count': student_count,
                    'assigned_date': student.admission_date.isoformat() if student.admission_date else datetime.now().isoformat()
                })

            return Response({
                'classrooms': classrooms_data
            })

        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)


class StudentImportView(APIView):
    """
    Bulk import students from CSV/Excel file.
    Supports classroom assignment by name.
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    # Valid field mappings
    GENDER_MAP = {
        'male': 'male', 'm': 'male',
        'female': 'female', 'f': 'female',
        'other': 'other', 'o': 'other',
    }

    RELIGION_MAP = {
        'adventist': 'adventist',
        'atheist': 'atheist',
        'catholic': 'catholic',
        'christian': 'christian',
        'hindu': 'hindu',
        'muslim': 'muslim',
        'other': 'other',
    }

    MODE_MAP = {
        'day': 'day', 'd': 'day',
        'boarding': 'boarding', 'b': 'boarding',
    }

    STATUS_MAP = {
        'active': 'active',
        'inactive': 'inactive',
        'suspended': 'suspended',
        'graduated': 'graduated',
        'transferred': 'transferred',
        'alumni': 'alumni',
        'deceased': 'deceased',
    }

    def post(self, request):
        """Import students from uploaded file."""
        # Permission check
        if not request.user.is_staff and not request.user.has_permission('manage_data_import'):
            return Response({
                'error': 'You do not have permission to import data'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        file = request.FILES.get('file')
        if not file:
            return Response({
                'error': 'No file provided'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate file type
        filename = file.name.lower()
        if not (filename.endswith('.csv') or filename.endswith('.xlsx') or filename.endswith('.xls')):
            return Response({
                'error': 'Invalid file type. Please upload a CSV or Excel file.'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Parse the file
            if filename.endswith('.csv'):
                rows = self._parse_csv(file)
            else:
                rows = self._parse_excel(file)

            if not rows:
                return Response({
                    'error': 'File is empty or could not be parsed'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get classrooms for this branch (for name-based lookup)
            from apps.academics.models import Class
            classrooms = {c.name.lower(): c for c in Class.objects.filter(branch=branch)}

            # Process rows
            imported = 0
            skipped = 0
            errors = []

            for idx, row in enumerate(rows, start=2):  # Start at 2 (1 is header)
                try:
                    result = self._process_row(row, branch, classrooms, idx)
                    if result['success']:
                        imported += 1
                    else:
                        skipped += 1
                        if result.get('error'):
                            errors.append(f"Row {idx}: {result['error']}")
                except Exception as e:
                    skipped += 1
                    errors.append(f"Row {idx}: {str(e)}")
                    logger.error(f"Error processing row {idx}: {e}")

            # Invalidate cache
            cache.delete(f'students_list_{branch.id}_')

            logger.info(f"✅ Student import completed: {imported} imported, {skipped} skipped")

            return Response({
                'message': f'Import completed. {imported} student(s) imported, {skipped} skipped.',
                'details': {
                    'total': len(rows),
                    'imported': imported,
                    'skipped': skipped,
                    'errors': errors[:10]  # Limit errors shown
                }
            })

        except Exception as e:
            logger.error(f"Student import error: {e}")
            return Response({
                'error': f'Failed to process file: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _parse_csv(self, file):
        """Parse CSV file and return list of dictionaries."""
        content = file.read().decode('utf-8-sig')  # Handle BOM
        reader = csv.DictReader(io.StringIO(content))
        rows = []
        for row in reader:
            # Normalize keys (lowercase, strip whitespace)
            normalized = {k.lower().strip().replace(' ', '_'): v.strip() for k, v in row.items() if k}
            rows.append(normalized)
        return rows

    def _parse_excel(self, file):
        """Parse Excel file and return list of dictionaries."""
        try:
            import openpyxl
        except ImportError:
            raise Exception('openpyxl is required for Excel files. Please install it.')

        wb = openpyxl.load_workbook(file, read_only=True, data_only=True)
        sheet = wb.active

        rows = []
        headers = None

        for row_idx, row in enumerate(sheet.iter_rows(values_only=True)):
            if row_idx == 0:
                # First row is headers
                headers = [str(cell).lower().strip().replace(' ', '_') if cell else '' for cell in row]
                continue

            # Skip empty rows
            if all(cell is None or cell == '' for cell in row):
                continue

            row_dict = {}
            for col_idx, cell in enumerate(row):
                if col_idx < len(headers) and headers[col_idx]:
                    value = str(cell).strip() if cell is not None else ''
                    row_dict[headers[col_idx]] = value

            rows.append(row_dict)

        return rows

    def _process_row(self, row, branch, classrooms, row_num):
        """Process a single row and create a student."""
        # Required fields validation
        first_name = row.get('first_name', '').strip()
        last_name = row.get('last_name', '').strip()
        gender = row.get('gender', '').strip().lower()
        date_of_birth = row.get('date_of_birth', '').strip()
        admission_date = row.get('admission_date', '').strip()
        mode_of_learning = row.get('mode_of_learning', 'day').strip().lower()

        if not first_name:
            return {'success': False, 'error': 'Missing first_name'}
        if not last_name:
            return {'success': False, 'error': 'Missing last_name'}
        if not gender:
            return {'success': False, 'error': 'Missing gender'}
        if not date_of_birth:
            return {'success': False, 'error': 'Missing date_of_birth'}
        if not admission_date:
            return {'success': False, 'error': 'Missing admission_date'}

        # Validate and map gender
        gender = self.GENDER_MAP.get(gender)
        if not gender:
            return {'success': False, 'error': f'Invalid gender. Use: male, female, or other'}

        # Validate and map mode_of_learning
        mode_of_learning = self.MODE_MAP.get(mode_of_learning, 'day')

        # Parse dates
        try:
            dob = self._parse_date(date_of_birth)
        except ValueError as e:
            return {'success': False, 'error': f'Invalid date_of_birth format: {e}'}

        try:
            admission = self._parse_date(admission_date)
        except ValueError as e:
            return {'success': False, 'error': f'Invalid admission_date format: {e}'}

        # Optional fields
        middle_name = row.get('middle_name', '').strip()
        status_val = row.get('status', 'active').strip().lower()
        status_val = self.STATUS_MAP.get(status_val, 'active')

        country = row.get('country', 'Kenya').strip() or 'Kenya'

        religion = row.get('religion', '').strip().lower()
        religion = self.RELIGION_MAP.get(religion, '')

        classroom_name = row.get('classroom', '').strip()
        birth_certificate_number = row.get('birth_certificate_number', '').strip()
        unique_personal_id = row.get('unique_personal_id', '').strip()

        # Handle UPI uniqueness - set to None if empty
        if not unique_personal_id:
            unique_personal_id = None
        else:
            # Check if UPI already exists
            if Student.objects.filter(unique_personal_id=unique_personal_id).exists():
                return {'success': False, 'error': f'Duplicate unique_personal_id: {unique_personal_id}'}

        # Lookup classroom by name
        classroom = None
        if classroom_name:
            classroom = classrooms.get(classroom_name.lower())
            if not classroom:
                logger.warning(f"Classroom '{classroom_name}' not found for row {row_num}")

        # Generate admission number
        admission_number = generate_admission_number(branch)

        # Create student
        with transaction.atomic():
            student = Student.objects.create(
                branch=branch,
                first_name=first_name,
                middle_name=middle_name,
                last_name=last_name,
                gender=gender,
                religion=religion,
                date_of_birth=dob,
                birth_certificate_number=birth_certificate_number,
                country=country,
                admission_number=admission_number,
                current_class=classroom,
                admission_date=admission,
                mode_of_learning=mode_of_learning,
                unique_personal_id=unique_personal_id,
                status=status_val,
            )

            # If student has a classroom, create StudentClassroom record
            if classroom:
                from apps.academics.models import StudentClassroom
                StudentClassroom.objects.get_or_create(
                    student=student,
                    classroom=classroom,
                    academic_year=classroom.academic_year,
                    defaults={'assignment_type': 'initial'}
                )

            logger.info(f"✅ Imported student: {student.full_name} ({admission_number})")

        return {'success': True}

    def _parse_date(self, date_str):
        """Parse date string in various formats."""
        if not date_str:
            raise ValueError('Empty date')

        # Common date formats
        formats = [
            '%Y-%m-%d',      # 2024-01-15
            '%d/%m/%Y',      # 15/01/2024
            '%m/%d/%Y',      # 01/15/2024
            '%d-%m-%Y',      # 15-01-2024
            '%d.%m.%Y',      # 15.01.2024
            '%Y/%m/%d',      # 2024/01/15
        ]

        for fmt in formats:
            try:
                return datetime.strptime(date_str, fmt).date()
            except ValueError:
                continue

        raise ValueError(f'Could not parse date: {date_str}')