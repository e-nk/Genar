from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.core.cache import cache
from django.utils import timezone
from django.db.models import Avg, Max, Min, Count, Q
import logging

from .models import (
    ExamType, Exam, ExamSubject, StudentExamResult, 
    StudentExamSummary, SubjectPerformanceAnalytics
)
from .serializers import (
    ExamTypeSerializer, ExamSerializer, ExamDetailSerializer,
    ExamSubjectSerializer, StudentExamResultSerializer, BulkResultsSerializer,
    StudentExamSummarySerializer, SubjectPerformanceAnalyticsSerializer
)
from apps.students.models import Student
from apps.academics.models import Term, Subject, Curriculum, AssessmentType
from apps.employees.models import Employee

logger = logging.getLogger(__name__)


class ExamTypeListView(APIView):
    """List all exam types."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all exam types for the active branch."""
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        exam_types = ExamType.objects.filter(
            branch=branch,
            is_active=True
        )
        
        serializer = ExamTypeSerializer(exam_types, many=True)
        
        return Response({
            'exam_types': serializer.data,
            'count': exam_types.count()
        })
    
    def post(self, request):
        """Create new exam type."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only staff can create exam types'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        data = request.data.copy()
        data['branch'] = branch.id
        
        serializer = ExamTypeSerializer(data=data)
        
        if serializer.is_valid():
            exam_type = serializer.save()
            
            return Response({
                'success': True,
                'message': 'Exam type created successfully',
                'exam_type': ExamTypeSerializer(exam_type).data
            }, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ExamListView(APIView):
    """List all exams with filtering."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get exams with filters."""
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Build cache key
        filters_str = request.GET.urlencode()
        cache_key = f'exams_list_{branch.id}_{filters_str}'
        
        # Try cache
        cached_data = cache.get(cache_key)
        if cached_data:
            logger.info("✅ Cache HIT for exams list")
            return Response(cached_data)
        
        logger.info("❌ Cache MISS for exams list")
        
        exams = Exam.objects.filter(branch=branch).select_related(
            'classroom', 'term', 'assessment_type', 'curriculum', 'created_by'
        )
        
        # Apply filters
        classroom_id = request.query_params.get('classroom')
        if classroom_id:
            exams = exams.filter(classroom_id=classroom_id)
        
        term_id = request.query_params.get('term')
        if term_id:
            exams = exams.filter(term_id=term_id)
        
        exam_status = request.query_params.get('status')
        if exam_status:
            exams = exams.filter(status=exam_status)
        
        assessment_type_id = request.query_params.get('assessment_type')
        if assessment_type_id:
            exams = exams.filter(assessment_type_id=assessment_type_id)
        
        serializer = ExamSerializer(exams, many=True)
        
        response_data = {
            'exams': serializer.data,
            'count': exams.count()
        }
        
        # Cache for 2 minutes
        cache.set(cache_key, response_data, timeout=120)
        
        return Response(response_data)


class ExamCreateView(APIView):
    """Create new exam."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request):
        """Create exam with subjects."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only staff can create exams'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        data = request.data.copy()
        data['branch'] = branch.id
        
        # Get employee
        try:
            employee = Employee.objects.get(user=request.user, branch=branch)
            data['created_by'] = employee.id
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee profile not found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        serializer = ExamSerializer(data=data)
        
        if serializer.is_valid():
            exam = serializer.save()
            
            # Create exam subjects from provided list
            subjects_data = request.data.get('subjects', [])
            
            for subject_data in subjects_data:
                ExamSubject.objects.create(
                    exam=exam,
                    subject_id=subject_data.get('subject_id'),
                    teacher_id=subject_data.get('teacher_id'),
                    max_marks=subject_data.get('max_marks', 100),
                    pass_mark=subject_data.get('pass_mark', 40)
                )
            
            # Invalidate cache
            cache.delete(f'exams_list_{branch.id}_')
            
            return Response({
                'success': True,
                'message': 'Exam created successfully',
                'exam': ExamDetailSerializer(exam).data
            }, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ExamDetailView(APIView):
    """Get, update, or delete exam."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, exam_id):
        """Get exam details."""
        branch = getattr(request, 'active_branch', None)
        
        try:
            exam = Exam.objects.select_related(
                'classroom', 'term', 'exam_type', 'curriculum', 'created_by'
            ).prefetch_related('exam_subjects__subject', 'exam_subjects__teacher').get(
                id=exam_id,
                branch=branch
            )
            
            serializer = ExamDetailSerializer(exam)
            
            return Response(serializer.data)
            
        except Exam.DoesNotExist:
            return Response({
                'error': 'Exam not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def patch(self, request, exam_id):
        """Update exam."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only staff can update exams'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        try:
            exam = Exam.objects.get(id=exam_id, branch=branch)
            
            serializer = ExamSerializer(exam, data=request.data, partial=True)
            
            if serializer.is_valid():
                exam = serializer.save()
                
                # Invalidate cache
                cache.delete(f'exams_list_{branch.id}_')
                cache.delete(f'exam_detail_{exam_id}')
                
                return Response({
                    'success': True,
                    'message': 'Exam updated successfully',
                    'exam': ExamDetailSerializer(exam).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Exam.DoesNotExist:
            return Response({
                'error': 'Exam not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, exam_id):
        """Delete exam (soft delete by changing status)."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only staff can delete exams'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        try:
            exam = Exam.objects.get(id=exam_id, branch=branch)
            
            # Only allow deletion if no results entered
            if exam.student_results.exists():
                return Response({
                    'error': 'Cannot delete exam with entered results'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            exam.delete()
            
            # Invalidate cache
            cache.delete(f'exams_list_{branch.id}_')
            
            return Response({
                'success': True,
                'message': 'Exam deleted successfully'
            })
            
        except Exam.DoesNotExist:
            return Response({
                'error': 'Exam not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ExamSubjectResultsView(APIView):
    """Get or enter results for a subject in an exam."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, exam_subject_id):
        """Get all student results for this exam subject."""
        branch = getattr(request, 'active_branch', None)
        
        try:
            exam_subject = ExamSubject.objects.select_related(
                'exam', 'subject', 'teacher'
            ).get(id=exam_subject_id, exam__branch=branch)
            
            # Get all results
            results = StudentExamResult.objects.filter(
                exam_subject=exam_subject
            ).select_related('student').order_by('student__admission_number')
            
            serializer = StudentExamResultSerializer(results, many=True)
            
            return Response({
                'exam_subject': ExamSubjectSerializer(exam_subject).data,
                'results': serializer.data,
                'count': results.count()
            })
            
        except ExamSubject.DoesNotExist:
            return Response({
                'error': 'Exam subject not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    @transaction.atomic
    def post(self, request, exam_subject_id):
        """Bulk enter/update results for students."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only staff can enter results'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        try:
            exam_subject = ExamSubject.objects.get(
                id=exam_subject_id,
                exam__branch=branch
            )
            
            # Get employee
            employee = Employee.objects.get(user=request.user, branch=branch)
            
            # Validate bulk data
            bulk_serializer = BulkResultsSerializer(data=request.data.get('results', []), many=True)
            
            if not bulk_serializer.is_valid():
                return Response(bulk_serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
            updated_count = 0
            
            for result_data in bulk_serializer.validated_data:
                student_id = result_data.get('student_id')
                
                try:
                    student = Student.objects.get(id=student_id, branch=branch)
                    
                    # Update or create result
                    result, created = StudentExamResult.objects.update_or_create(
                        exam=exam_subject.exam,
                        exam_subject=exam_subject,
                        student=student,
                        defaults={
                            'marks_obtained': result_data.get('marks_obtained'),
                            'is_absent': result_data.get('is_absent', False),
                            'absence_reason': result_data.get('absence_reason', ''),
                            'teacher_comment': result_data.get('teacher_comment', ''),
                            'entered_by': employee,
                            'updated_by': employee
                        }
                    )
                    
                    updated_count += 1
                    
                except Student.DoesNotExist:
                    continue
            
            # Mark as submitted
            exam_subject.marks_submitted = True
            exam_subject.marks_submitted_at = timezone.now()
            exam_subject.save()
            
            # Invalidate caches
            cache.delete(f'exam_detail_{exam_subject.exam.id}')
            
            return Response({
                'success': True,
                'message': f'Results saved for {updated_count} students',
                'updated_count': updated_count
            })
            
        except ExamSubject.DoesNotExist:
            return Response({
                'error': 'Exam subject not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee profile not found'
            }, status=status.HTTP_400_BAD_REQUEST)