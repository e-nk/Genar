from django.forms import CharField
from rest_framework.views import APIView
from rest_framework.response import Response
from django.template.loader import render_to_string
from django.http import HttpResponse
from xhtml2pdf import pisa
from django.template.loader import render_to_string
from django.http import HttpResponse
from io import BytesIO
import tempfile
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.core.cache import cache
from django.utils import timezone
from django.db.models import Avg, Max, Min, Count, Q, F, Value, Prefetch
from django.db.models.functions import Concat
from django.db.models.functions import Coalesce
import logging

from .models import (
    Exam, ExamSubject, StudentExamResult, 
    StudentExamSummary, SubjectPerformanceAnalytics
)
from .serializers import (
    ExamSerializer, ExamDetailSerializer,
    ExamSubjectSerializer, StudentExamResultSerializer, BulkResultsSerializer,
    StudentExamSummarySerializer, SubjectPerformanceAnalyticsSerializer
)
from apps.students.models import Student
from apps.academics.models import Subject, Curriculum, AssessmentType, GradingPreset, SubjectGrading
from apps.employees.models import Employee

from django.db import connection
from apps.tenants.models import School # Assuming School is a tenant model
from apps.settings.models import SchoolSettings # The model you shared
from apps.assessments.models import Exam, StudentExamSummary, ExamSubject, StudentExamResult

try:
    from xhtml2pdf import pisa
except ImportError:
    pisa = None
    logging.warning("xhtml2pdf (pisa) is not installed. PDF generation will fail.")

logger = logging.getLogger(__name__)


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
            'classroom', 'assessment_type', 'curriculum', 'grading_preset', 'created_by'
        )
        
        # Apply filters
        classroom_id = request.query_params.get('classroom')
        if classroom_id:
            exams = exams.filter(classroom_id=classroom_id)
        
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
                'error': 'Only school admins can create exams'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Get employee
            employee = Employee.objects.get(email=request.user.email, branch=branch)
            
            # Validate grading preset
            grading_preset = GradingPreset.objects.get(
                id=request.data.get('grading_preset'),
                curriculum_id=request.data.get('curriculum'),
                curriculum__branch=branch
            )
            
            # Create exam
            exam = Exam.objects.create(
                branch=branch,
                classroom_id=request.data.get('classroom'),
                assessment_type_id=request.data.get('assessment_type'),
                grading_preset=grading_preset,
                curriculum_id=request.data.get('curriculum'),
                name=request.data.get('name'),
                description=request.data.get('description', ''),
                start_date=request.data.get('start_date'),
                end_date=request.data.get('end_date'),
                created_by=employee,
                status='draft'
            )
            
            # Create exam subjects
            subjects_data = request.data.get('subjects', [])
            
            for subject_data in subjects_data:
                ExamSubject.objects.create(
                    exam=exam,
                    subject_id=subject_data['subject_id'],
                    teacher_id=subject_data['teacher_id'],
                    max_marks=subject_data['max_marks'],
                    pass_mark=subject_data['pass_mark']
                )
            
            # Invalidate cache
            cache_pattern = f'exams_list_{branch.id}_*'
            cache.delete_pattern(cache_pattern)
            
            return Response({
                'success': True,
                'message': 'Exam created successfully',
                'exam': ExamSerializer(exam).data
            }, status=status.HTTP_201_CREATED)
            
        except GradingPreset.DoesNotExist:
            return Response({
                'error': 'Grading preset not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"Error creating exam: {str(e)}")
            return Response({
                'error': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)


class ExamDetailView(APIView):
    """Get, update, or delete exam."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, exam_id):
        """Get exam details with caching."""
        # Try cache first
        cache_key = f'exam_detail_{exam_id}'
        cached_data = cache.get(cache_key)
        
        if cached_data:
            logger.info(f"✅ Cache HIT for exam {exam_id}")
            return Response(cached_data)
        
        logger.info(f"❌ Cache MISS for exam {exam_id}")
        
        try:
            exam = Exam.objects.select_related(
                'classroom', 'assessment_type', 'curriculum', 'grading_preset', 'created_by'
            ).prefetch_related(
                Prefetch(
                    'exam_subjects',
                    queryset=ExamSubject.objects.select_related('subject', 'teacher')
                )
            ).get(
                id=exam_id,
                branch=request.active_branch
            )
            
            serializer = ExamDetailSerializer(exam)
            response_data = serializer.data
            
            # Cache for 5 minutes
            cache.set(cache_key, response_data, timeout=300)
            
            return Response(response_data)
            
        except Exam.DoesNotExist:
            return Response({
                'error': 'Exam not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    @transaction.atomic
    def patch(self, request, exam_id):
        """Update exam."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update exams'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            exam = Exam.objects.get(
                id=exam_id,
                branch=request.active_branch
            )
            
            # Update fields
            allowed_fields = ['name', 'description', 'start_date', 'end_date', 'status']
            for field in allowed_fields:
                if field in request.data:
                    setattr(exam, field, request.data[field])
            
            exam.save()
            
            # Invalidate caches
            cache.delete(f'exam_detail_{exam_id}')
            cache_pattern = f'exams_list_{request.active_branch.id}_*'
            cache.delete_pattern(cache_pattern)
            
            return Response({
                'success': True,
                'message': 'Exam updated successfully',
                'exam': ExamSerializer(exam).data
            })
            
        except Exam.DoesNotExist:
            return Response({
                'error': 'Exam not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ExamSubjectResultsView(APIView):
    """Get or submit results for an exam subject."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, exam_subject_id):
        """Get results for exam subject with caching."""
        # Try cache first
        cache_key = f'exam_subject_results_{exam_subject_id}'
        cached_data = cache.get(cache_key)
        
        if cached_data:
            logger.info(f"✅ Cache HIT for exam subject {exam_subject_id}")
            return Response(cached_data)
        
        logger.info(f"❌ Cache MISS for exam subject {exam_subject_id}")
        
        try:
            exam_subject = ExamSubject.objects.select_related(
                'exam__classroom',
                'exam__grading_preset',
                'subject',
                'teacher'
            ).get(
                id=exam_subject_id,
                exam__branch=request.active_branch
            )
            
            # Get all students - optimized query
            students = Student.objects.filter(
                current_class=exam_subject.exam.classroom,
                status='active'
            ).only(
                'id', 'first_name', 'middle_name', 'last_name', 'admission_number'
            ).order_by('first_name', 'last_name')
            
            # Get existing results in one query
            results_dict = {}
            existing_results = StudentExamResult.objects.filter(
                exam_subject=exam_subject
            ).select_related('student').only(
                'student_id', 'marks_obtained', 'is_absent', 'teacher_comment'
            )
            
            for result in existing_results:
                results_dict[result.student_id] = {
                    'marks_obtained': float(result.marks_obtained) if result.marks_obtained else None,
                    'is_absent': result.is_absent,
                    'teacher_comment': result.teacher_comment or '',
                }
            
            # Build response
            results = []
            for student in students:
                result_data = results_dict.get(student.id, {
                    'marks_obtained': None,
                    'is_absent': False,
                    'teacher_comment': '',
                })
                
                # Build full name
                name_parts = [student.first_name]
                if student.middle_name:
                    name_parts.append(student.middle_name)
                name_parts.append(student.last_name)
                full_name = ' '.join(name_parts)
                
                results.append({
                    'id': student.id,
                    'student_name': full_name,
                    'admission_number': student.admission_number,
                    'marks_obtained': result_data['marks_obtained'],
                    'is_absent': result_data['is_absent'],
                    'teacher_comment': result_data['teacher_comment'],
                })
            
            response_data = {
                'exam_subject': ExamSubjectSerializer(exam_subject).data,
                'results': results
            }
            
            # Cache for 2 minutes
            cache.set(cache_key, response_data, timeout=120)
            
            return Response(response_data)
            
        except ExamSubject.DoesNotExist:
            return Response({
                'error': 'Exam subject not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    @transaction.atomic
    def post(self, request, exam_subject_id):
        """Submit results for exam subject."""
        try:
            exam_subject = ExamSubject.objects.select_related(
                'exam__grading_preset'
            ).get(
                id=exam_subject_id,
                exam__branch=request.active_branch
            )
            
            employee = Employee.objects.get(
                email=request.user.email,
                branch=request.active_branch
            )
            
            results_data = request.data.get('results', [])
            
            for result_data in results_data:
                student_id = result_data['student_id']
                marks_obtained = result_data.get('marks_obtained')
                is_absent = result_data.get('is_absent', False)
                
                # Calculate grade if marks provided
                grade = None
                grade_points = None
                remarks = None
                
                if marks_obtained is not None and not is_absent:
                    # Get grading from preset
                    grading = SubjectGrading.objects.filter(
                        grading_preset=exam_subject.exam.grading_preset,
                        subject=exam_subject.subject,
                        min_score__lte=marks_obtained,
                        max_score__gte=marks_obtained
                    ).first()
                    
                    if grading:
                        grade = grading.grade
                        remarks = grading.remarks
                        
                        # Get grade points from curriculum grades
                        from apps.academics.models import Grade
                        grade_obj = Grade.objects.filter(
                            curriculum=exam_subject.exam.curriculum,
                            name=grade
                        ).first()
                        
                        if grade_obj:
                            grade_points = grade_obj.points
                
                # Create or update result
                StudentExamResult.objects.update_or_create(
                    exam=exam_subject.exam,
                    exam_subject=exam_subject,
                    student_id=student_id,
                    defaults={
                        'marks_obtained': marks_obtained if not is_absent else None,
                        'grade': grade,
                        'grade_points': grade_points,
                        'remarks': remarks,
                        'is_absent': is_absent,
                        'absence_reason': result_data.get('absence_reason', ''),
                        'teacher_comment': result_data.get('teacher_comment', ''),
                        'entered_by': employee,
                        'updated_by': employee,
                    }
                )
            
            # Mark as submitted
            exam_subject.marks_submitted = True
            exam_subject.marks_submitted_at = timezone.now()
            exam_subject.save()
            # Invalidate caches
            cache.delete(f'exam_subject_results_{exam_subject_id}')            
            cache.delete(f'exam_detail_{exam_subject.exam.id}')
            
            return Response({
                'success': True,
                'message': 'Results saved successfully'
            })
            
        except ExamSubject.DoesNotExist:
            return Response({
                'error': 'Exam subject not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
class ExamPublishView(APIView):
    """Publish exam - generate summaries and change status."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request, exam_id):
        """Publish exam and generate student summaries."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can publish exams'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            exam = Exam.objects.select_related(
                'classroom', 'grading_preset'
            ).prefetch_related(
                'exam_subjects__results'
            ).get(
                id=exam_id,
                branch=request.active_branch
            )
            
            # Check if all subjects have marks submitted
            exam_subjects = exam.exam_subjects.all()
            
            if exam_subjects.count() == 0:
                return Response({
                    'error': 'Cannot publish exam with no subjects'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Check submission status
            pending_subjects = []
            for exam_subject in exam_subjects:
                if not exam_subject.marks_submitted:
                    pending_subjects.append(exam_subject.subject.name)
            
            if pending_subjects:
                return Response({
                    'error': f'Cannot publish. Marks not submitted for: {", ".join(pending_subjects)}',
                    'pending_subjects': pending_subjects
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Get all students in the classroom
            students = Student.objects.filter(
                current_class=exam.classroom,
                status='active'
            )
            
            # Generate summaries for each student
            for student in students:
                # Get all results for this student in this exam
                results = StudentExamResult.objects.filter(
                    exam=exam,
                    student=student
                ).exclude(is_absent=True)
                
                if results.count() == 0:
                    continue
                
                # Calculate totals
                total_marks_obtained = sum([float(r.marks_obtained) for r in results])
                total_max_marks = sum([r.exam_subject.max_marks for r in results])
                
                # Calculate average percentage
                average_percentage = (total_marks_obtained / total_max_marks * 100) if total_max_marks > 0 else 0
                
                # Calculate average grade points
                total_points = sum([r.grade_points for r in results if r.grade_points])
                subject_count = results.count()
                average_points = (total_points / subject_count) if subject_count > 0 else 0
                
                # Determine average grade from average points
                from apps.academics.models import Grade
                average_grade_obj = Grade.objects.filter(
                    curriculum=exam.curriculum,
                    points__lte=average_points
                ).order_by('-points').first()
                
                average_grade = average_grade_obj.name if average_grade_obj else 'E'
                
                # Get attendance data (you can expand this)
                # For now, using placeholder values
                days_present = 0
                days_absent = 0
                total_days = 0
                attendance_percentage = 0
                
                # Create or update summary
                StudentExamSummary.objects.update_or_create(
                    exam=exam,
                    student=student,
                    defaults={
                        'total_marks_obtained': total_marks_obtained,
                        'total_max_marks': total_max_marks,
                        'average_percentage': average_percentage,
                        'average_grade': average_grade,
                        'average_points': average_points,
                        # 'days_present': days_present,
                        # 'days_absent': days_absent,
                        # 'total_days': total_days,
                        # 'attendance_percentage': attendance_percentage,
                    }
                )
            
            # Calculate class ranks
            summaries = StudentExamSummary.objects.filter(exam=exam).order_by('-average_percentage')
            total_students = summaries.count()
            
            for rank, summary in enumerate(summaries, start=1):
                summary.class_rank = rank
                summary.total_students = total_students
                summary.save(update_fields=['class_rank', 'total_students'])
            
            # Generate subject analytics
            for exam_subject in exam_subjects:
                results = StudentExamResult.objects.filter(exam_subject=exam_subject)
                
                students_count = results.count()
                students_absent = results.filter(is_absent=True).count()
                students_with_marks = results.exclude(is_absent=True)
                
                if students_with_marks.count() > 0:
                    highest_marks = students_with_marks.aggregate(Max('marks_obtained'))['marks_obtained__max']
                    lowest_marks = students_with_marks.aggregate(Min('marks_obtained'))['marks_obtained__min']
                    average_marks = students_with_marks.aggregate(Avg('marks_obtained'))['marks_obtained__avg']
                    
                    pass_count = students_with_marks.filter(marks_obtained__gte=exam_subject.pass_mark).count()
                    fail_count = students_with_marks.filter(marks_obtained__lt=exam_subject.pass_mark).count()
                    pass_percentage = (pass_count / students_with_marks.count() * 100) if students_with_marks.count() > 0 else 0
                    
                    # Grade distribution
                    grade_distribution = {}
                    for result in students_with_marks:
                        if result.grade:
                            grade_distribution[result.grade] = grade_distribution.get(result.grade, 0) + 1
                    
                    # Create or update analytics
                    SubjectPerformanceAnalytics.objects.update_or_create(
                        exam=exam,
                        exam_subject=exam_subject,
                        defaults={
                            'students_count': students_count,
                            'students_absent': students_absent,
                            'highest_marks': highest_marks or 0,
                            'lowest_marks': lowest_marks or 0,
                            'average_marks': average_marks or 0,
                            'pass_count': pass_count,
                            'fail_count': fail_count,
                            'pass_percentage': pass_percentage,
                            'grade_distribution': grade_distribution,
                        }
                    )
            
            # Update exam status
            exam.status = 'published'
            exam.published_at = timezone.now()
            exam.save()
            
            # Invalidate caches
            cache.delete(f'exam_detail_{exam_id}')
            cache_pattern = f'exams_list_{request.active_branch.id}_*'
            cache.delete_pattern(cache_pattern)
            
            logger.info(f"✅ Published exam: {exam.name}")
            
            return Response({
                'success': True,
                'message': 'Exam published successfully',
                'exam': ExamSerializer(exam).data
            })
            
        except Exam.DoesNotExist:
            return Response({
                'error': 'Exam not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ExamSummariesView(APIView):
    """Get student summaries for an exam."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, exam_id):
        """Get all student summaries for exam."""
        try:
            exam = Exam.objects.get(
                id=exam_id,
                branch=request.active_branch
            )
            
            # Get summaries ordered by rank
            summaries = StudentExamSummary.objects.filter(
                exam=exam
            ).select_related('student').order_by('class_rank')
            
            serializer = StudentExamSummarySerializer(summaries, many=True)
            
            return Response({
                'summaries': serializer.data
            })
            
        except Exam.DoesNotExist:
            return Response({
                'error': 'Exam not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ExamAnalyticsView(APIView):
    """Get subject analytics for an exam."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, exam_id):
        """Get subject performance analytics."""
        try:
            exam = Exam.objects.get(
                id=exam_id,
                branch=request.active_branch
            )
            
            # Get analytics for all subjects
            analytics = SubjectPerformanceAnalytics.objects.filter(
                exam=exam
            ).select_related('exam_subject__subject')
            
            serializer = SubjectPerformanceAnalyticsSerializer(analytics, many=True)
            
            return Response({
                'analytics': serializer.data
            })
            
        except Exam.DoesNotExist:
            return Response({
                'error': 'Exam not found'
            }, status=status.HTTP_404_NOT_FOUND)


class StudentSummaryUpdateView(APIView):
    """Update student summary comments."""
    permission_classes = [IsAuthenticated]
    
    def patch(self, request, summary_id):
        """Update teacher/principal comments."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only staff can update comments'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            summary = StudentExamSummary.objects.get(
                id=summary_id,
                exam__branch=request.active_branch
            )
            
            # Update comments
            if 'class_teacher_comment' in request.data:
                summary.class_teacher_comment = request.data['class_teacher_comment']
            
            if 'principal_comment' in request.data:
                summary.principal_comment = request.data['principal_comment']
            
            summary.save()
            
            return Response({
                'success': True,
                'message': 'Comments updated successfully',
                'summary': StudentExamSummarySerializer(summary).data
            })
            
        except StudentExamSummary.DoesNotExist:
            return Response({
                'error': 'Summary not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
class StudentReportCardView(APIView):
    """Get individual student report card."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, summary_id):
        """Get full report card for a student."""
        try:
            summary = StudentExamSummary.objects.select_related(
                'student', 
                'exam__classroom', 
                'exam__assessment_type'
            ).get(id=summary_id)
            
            # Get all subject results
            subject_results = StudentExamResult.objects.filter(
                exam=summary.exam,
                student=summary.student
            ).select_related('exam_subject__subject').order_by('exam_subject__subject__name')
            
            # Build subject scores
            scores = []
            for result in subject_results:
                scores.append({
                    'subject_name': result.exam_subject.subject.name,
                    'subject_code': result.exam_subject.subject.code,
                    'max_marks': result.exam_subject.max_marks,
                    'marks_obtained': float(result.marks_obtained) if result.marks_obtained else None,
                    'grade': result.grade,
                    'grade_points': float(result.grade_points) if result.grade_points else None,
                    'remarks': result.remarks,
                    'is_absent': result.is_absent,
                })
            
            # Get exam info - fetch term_name from the exam serializer data or construct it
            from .serializers import ExamSerializer
            exam_data = ExamSerializer(summary.exam).data
            
            report_data = {
                'student': {
                    'id': summary.student.id,
                    'admission_number': summary.student.admission_number,
                    'full_name': summary.student.full_name,
                },
                'exam': {
                    'id': summary.exam.id,
                    'name': summary.exam.name,
                    'classroom': summary.exam.classroom.name,
                    'term': exam_data.get('term_name', 'N/A'),
                    'start_date': summary.exam.start_date,
                    'end_date': summary.exam.end_date,
                },
                'summary': {
                    'total_marks_obtained': float(summary.total_marks_obtained),
                    'total_max_marks': float(summary.total_max_marks),
                    'average_percentage': float(summary.average_percentage),
                    'average_grade': summary.average_grade,
                    'average_points': float(summary.average_points) if summary.average_points else 0,
                    'class_rank': summary.class_rank,
                    'total_students': summary.total_students,
                    'class_teacher_comment': summary.class_teacher_comment,
                    'principal_comment': summary.principal_comment,
                },
                'subject_results': scores,
            }
            
            return Response(report_data)
            
        except StudentExamSummary.DoesNotExist:
            return Response({
                'error': 'Student report not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ExamExportView(APIView):
    """Export exam reports."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, exam_id):
        """Export exam reports as PDF or Excel."""
        export_format = request.query_params.get('format', 'pdf')
        
        try:
            exam = Exam.objects.get(
                id=exam_id,
                branch=request.active_branch
            )
            
            if export_format == 'pdf':
                # TODO: Generate PDF report
                return Response({
                    'error': 'PDF export coming soon'
                }, status=status.HTTP_501_NOT_IMPLEMENTED)
            
            elif export_format == 'excel':
                # TODO: Generate Excel report
                return Response({
                    'error': 'Excel export coming soon'
                }, status=status.HTTP_501_NOT_IMPLEMENTED)
            
            else:
                return Response({
                    'error': 'Invalid format. Use pdf or excel'
                }, status=status.HTTP_400_BAD_REQUEST)
                
        except Exam.DoesNotExist:
            return Response({
                'error': 'Exam not found'
            }, status=status.HTTP_404_NOT_FOUND)
        

class ExamClassReportView(APIView):
    """Get comprehensive class report for an exam."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, exam_id):
        """Get full class report with all students and subject breakdowns."""
        try:
            exam = Exam.objects.select_related(
                'classroom', 'curriculum', 'assessment_type', 'grading_preset'
            ).get(id=exam_id)
            
            # Get all students with their summaries
            summaries = StudentExamSummary.objects.filter(exam=exam).select_related(
                'student'
            ).order_by('class_rank')
            
            # Get all exam subjects
            exam_subjects = ExamSubject.objects.filter(exam=exam).select_related(
                'subject', 'teacher'
            ).order_by('subject__name')
            
            students_data = []
            
            for summary in summaries:
                # Get all subject results for this student
                subject_results = StudentExamResult.objects.filter(
                    exam=exam,
                    student=summary.student
                ).select_related('exam_subject__subject').order_by('exam_subject__subject__name')
                
                # Build subject scores
                scores = []
                for result in subject_results:
                    scores.append({
                        'subject_id': result.exam_subject.subject.id,
                        'subject_name': result.exam_subject.subject.name,
                        'subject_code': result.exam_subject.subject.code,
                        'max_marks': result.exam_subject.max_marks,
                        'marks_obtained': float(result.marks_obtained) if result.marks_obtained else None,
                        'grade': result.grade,
                        'grade_points': float(result.grade_points) if result.grade_points else None,
                        'remarks': result.remarks,
                        'is_absent': result.is_absent,
                    })
                
                students_data.append({
                    'rank': summary.class_rank,
                    'student_id': summary.student.id,
                    'admission_number': summary.student.admission_number,
                    'student_name': summary.student.full_name,
                    'total_marks': float(summary.total_marks_obtained),
                    'max_marks': float(summary.total_max_marks),
                    'average_percentage': float(summary.average_percentage),
                    'average_grade': summary.average_grade,
                    'average_points': float(summary.average_points) if summary.average_points else None,
                    'subject_scores': scores,
                    'class_teacher_comment': summary.class_teacher_comment,
                    'principal_comment': summary.principal_comment,
                })
            
            # Class statistics
            total_students = summaries.count()
            if total_students > 0:
                avg_percentage = sum([s.average_percentage for s in summaries]) / total_students
                highest_percentage = max([s.average_percentage for s in summaries])
                lowest_percentage = min([s.average_percentage for s in summaries])
            else:
                avg_percentage = 0
                highest_percentage = 0
                lowest_percentage = 0
            
            return Response({
                'exam': {
                    'id': exam.id,
                    'name': exam.name,
                    'classroom': exam.classroom.name,
                    'curriculum': exam.curriculum.name,
                    'assessment_type': exam.assessment_type.name if exam.assessment_type else None,
                    'start_date': exam.start_date,
                    'end_date': exam.end_date,
                },
                'subjects': [
                    {
                        'id': es.subject.id,
                        'name': es.subject.name,
                        'code': es.subject.code,
                        'max_marks': es.max_marks,
                    }
                    for es in exam_subjects
                ],
                'students': students_data,
                'statistics': {
                    'total_students': total_students,
                    'average_percentage': round(avg_percentage, 2),
                    'highest_percentage': round(highest_percentage, 2),
                    'lowest_percentage': round(lowest_percentage, 2),
                },
            })
            
        except Exam.DoesNotExist:
            return Response({
                'error': 'Exam not found'
            }, status=status.HTTP_404_NOT_FOUND)
        

class ExamExportPDFView(APIView):
    """Export exam class report as PDF."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, exam_id):
        """Generate and return PDF."""
        
        # Check if PDF library is available
        if pisa is None:
             return Response({
                'error': 'PDF generation library (xhtml2pdf) is not configured.'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        try:
            # Get the same data as class report
            exam = Exam.objects.select_related(
                'classroom', 'curriculum', 'assessment_type', 'grading_preset'
            ).get(id=exam_id)
            
            # --- START DATA GATHERING ---
            
            summaries = StudentExamSummary.objects.filter(exam=exam).select_related(
                'student'
            ).order_by('class_rank')
            
            exam_subjects = ExamSubject.objects.filter(exam=exam).select_related(
                'subject', 'teacher'
            ).order_by('subject__name')
            
            students_data = []
            
            for summary in summaries:
                subject_results = StudentExamResult.objects.filter(
                    exam=exam,
                    student=summary.student
                ).select_related('exam_subject__subject').order_by('exam_subject__subject__name')
                
                scores = []
                for result in subject_results:
                    scores.append({
                        'subject_name': result.exam_subject.subject.name,
                        'subject_code': result.exam_subject.subject.code,
                        'max_marks': result.exam_subject.max_marks,
                        'marks_obtained': float(result.marks_obtained) if result.marks_obtained else None,
                        'grade': result.grade,
                        'is_absent': result.is_absent,
                    })
                
                students_data.append({
                    'rank': summary.class_rank,
                    'admission_number': summary.student.admission_number,
                    'student_name': summary.student.full_name,
                    'total_marks': float(summary.total_marks_obtained),
                    'max_marks': float(summary.total_max_marks),
                    'average_percentage': float(summary.average_percentage),
                    'average_grade': summary.average_grade,
                    'average_points': float(summary.average_points) if summary.average_points else None,
                    'subject_scores': scores,
                })
            
            # --- SCHOOL/SETTINGS INFO FIX ---
            
            # 1. Get the current tenant School object
            schema_name = connection.schema_name
            # The name is used for the main title, so we still fetch the School/Tenant object
            school = School.objects.get(schema_name=schema_name) 
            
            # 2. Get the SchoolSettings object via the exam's classroom/branch relationship.
            # Assuming Exam -> Classroom -> Branch, or Exam is directly linked to a Branch.
            # Based on standard multi-tenancy, the Exam must belong to a Branch.
            # Assuming Exam -> Classroom -> Branch relationship for context.
            # If Exam is directly linked to Branch, use exam.branch.settings
            branch = exam.classroom.branch if hasattr(exam.classroom, 'branch') else None

            if branch:
                try:
                    # Access settings via the OneToOneField related name 'settings'
                    school_settings = branch.settings 
                    
                    logo_url = None
                    if school_settings.school_logo:
                        # Ensure we get the absolute URL for external resources in the PDF
                        logo_url = request.build_absolute_uri(school_settings.school_logo.url)
                        
                    # Map the correct field names from your SchoolSettings model
                    school_info = {
                        'name': school.name,
                        'logo_url': logo_url,
                        # Corrected field names: school_email, school_phone, school_address, school_motto
                        'email': school_settings.school_email,
                        'phone': school_settings.school_phone,
                        'address': school_settings.school_address,
                        'motto': school_settings.school_motto,
                        'primary_color': school_settings.primary_color,
                    }
                    
                except SchoolSettings.DoesNotExist:
                    # This happens if a Branch exists but has no SchoolSettings object yet
                    school_info = self._default_school_info(school.name)
                except Exception as e:
                    # Catch other potential errors
                    logger.error(f"Error getting school settings for branch {branch.name}: {e}")
                    school_info = self._default_school_info(school.name)
            else:
                # Fallback if branch cannot be determined
                school_info = self._default_school_info(school.name)
            
            # --- END SCHOOL/SETTINGS INFO FIX ---

            # Context for template
            context = {
                'exam': exam,
                'subjects': exam_subjects,
                'students': students_data,
                'school': school_info,
                'total_students': len(students_data),
                'average_percentage': sum([s['average_percentage'] for s in students_data]) / len(students_data) if students_data else 0,
                'highest_percentage': max([s['average_percentage'] for s in students_data]) if students_data else 0,
                'lowest_percentage': min([s['average_percentage'] for s in students_data]) if students_data else 0,
            }
            
            # Render HTML
            html_string = render_to_string('assessments/class_report_pdf.html', context)
            
            # Generate PDF
            result = BytesIO()
            # Use the existing pisa logic
            pdf = pisa.pisaDocument(BytesIO(html_string.encode("UTF-8")), result)
            
            if pdf.err:
                return Response({
                    'error': 'Error generating PDF'
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
            # Return PDF response
            response = HttpResponse(result.getvalue(), content_type='application/pdf')
            response['Content-Disposition'] = f'attachment; filename="{exam.name}_Class_Report.pdf"'
            
            return response
            
        except Exam.DoesNotExist:
            return Response({
                'error': 'Exam not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
        except School.DoesNotExist:
            return Response({
                'error': 'Tenant school not found'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
    def _default_school_info(self, school_name):
        """Helper to return default info on error."""
        return {
            'name': school_name,
            'logo_url': None,
            'email': '',
            'phone': '',
            'address': '',
            'motto': '',
            'primary_color': '#0F1932',
        }