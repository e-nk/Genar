from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.core.cache import cache
from django.utils import timezone
from datetime import datetime, timedelta
import logging

from .models import AttendanceSession, AttendanceRecord
from apps.academics.models import Class
from apps.students.models import Student
from .serializers import (
    AttendanceSessionSerializer, AttendanceSessionDetailSerializer,
    AttendanceRecordSerializer, BulkAttendanceSerializer
)

logger = logging.getLogger(__name__)


class AttendanceDashboardView(APIView):
    """Get attendance dashboard statistics."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get today's attendance summary."""
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        today = timezone.now().date()
        cache_key = f'attendance_dashboard_{branch.id}_{today}'
        
        # Try cache first
        cached_data = cache.get(cache_key)
        if cached_data:
            logger.info("✅ Cache HIT for attendance dashboard")
            return Response(cached_data)
        
        logger.info("❌ Cache MISS for attendance dashboard")
        
        # Get today's sessions
        sessions = AttendanceSession.objects.filter(
            branch=branch,
            date=today
        ).select_related('classroom')
        
        total_classrooms = Class.objects.filter(branch=branch, is_active=True).count()
        marked_classrooms = sessions.filter(status='completed').count()
        
        # Overall statistics
        total_students = sum(s.total_students for s in sessions)
        total_present = sum(s.present_count for s in sessions)
        total_absent = sum(s.absent_count for s in sessions)
        total_late = sum(s.late_count for s in sessions)
        total_excused = sum(s.excused_count for s in sessions)
        
        attendance_rate = 0
        if total_students > 0:
            attendance_rate = round(((total_present + total_late) / total_students) * 100, 1)
        
        response_data = {
            'date': today,
            'total_classrooms': total_classrooms,
            'marked_classrooms': marked_classrooms,
            'pending_classrooms': total_classrooms - marked_classrooms,
            'total_students': total_students,
            'present_count': total_present,
            'absent_count': total_absent,
            'late_count': total_late,
            'excused_count': total_excused,
            'attendance_rate': attendance_rate,
            'sessions': AttendanceSessionSerializer(sessions, many=True).data
        }
        
        # Cache for 5 minutes
        cache.set(cache_key, response_data, timeout=300)
        
        return Response(response_data)


class AttendanceSessionListView(APIView):
    """List all attendance sessions."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get attendance sessions with filters."""
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        sessions = AttendanceSession.objects.filter(
            branch=branch
        ).select_related('classroom', 'marked_by')
        
        # Apply filters
        classroom_id = request.query_params.get('classroom')
        if classroom_id:
            sessions = sessions.filter(classroom_id=classroom_id)
        
        date_from = request.query_params.get('date_from')
        if date_from:
            sessions = sessions.filter(date__gte=date_from)
        
        date_to = request.query_params.get('date_to')
        if date_to:
            sessions = sessions.filter(date__lte=date_to)
        
        session_status = request.query_params.get('status')
        if session_status:
            sessions = sessions.filter(status=session_status)
        
        serializer = AttendanceSessionSerializer(sessions, many=True)
        
        return Response({
            'sessions': serializer.data,
            'count': sessions.count()
        })


class AttendanceSessionCreateView(APIView):
    """Create or get attendance session for a classroom."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request):
        """Create attendance session."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only staff can create attendance sessions'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        classroom_id = request.data.get('classroom_id')
        date_str = request.data.get('date', timezone.now().date())
        
        if not classroom_id:
            return Response({
                'error': 'classroom_id is required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            classroom = Class.objects.get(id=classroom_id, branch=branch)
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # Parse date
        if isinstance(date_str, str):
            attendance_date = datetime.strptime(date_str, '%Y-%m-%d').date()
        else:
            attendance_date = date_str
        
        # Check if session already exists
        session, created = AttendanceSession.objects.get_or_create(
            branch=branch,
            classroom=classroom,
            date=attendance_date,
            defaults={'marked_by': request.user}
        )
        
        if created:
            # Create attendance records for all students in classroom
            students = Student.objects.filter(
                current_class=classroom,
                status='active'
            )
            
            records = []
            for student in students:
                records.append(AttendanceRecord(
                    session=session,
                    student=student,
                    status='present'  # Default to present
                ))
            
            AttendanceRecord.objects.bulk_create(records)
            session.update_statistics()
            
            # Invalidate cache
            cache.delete(f'attendance_dashboard_{branch.id}_{attendance_date}')
            
            return Response({
                'success': True,
                'message': 'Attendance session created',
                'session': AttendanceSessionDetailSerializer(session).data
            }, status=status.HTTP_201_CREATED)
        else:
            # Session already exists, return it
            return Response({
                'success': True,
                'message': 'Attendance session already exists',
                'session': AttendanceSessionDetailSerializer(session).data
            })


class AttendanceSessionDetailView(APIView):
    """Get attendance session details."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, session_id):
        """Get session with all records."""
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        cache_key = f'attendance_session_{branch.id}_{session_id}'
        
        # Try cache
        cached_data = cache.get(cache_key)
        if cached_data:
            logger.info("✅ Cache HIT for attendance session")
            return Response(cached_data)
        
        logger.info("❌ Cache MISS for attendance session")
        
        try:
            session = AttendanceSession.objects.prefetch_related(
                'attendance_records__student'
            ).select_related('classroom', 'marked_by').get(
                id=session_id,
                branch=branch
            )
            
            serializer = AttendanceSessionDetailSerializer(session)
            
            # Cache for 5 minutes
            cache.set(cache_key, serializer.data, timeout=300)
            
            return Response(serializer.data)
            
        except AttendanceSession.DoesNotExist:
            return Response({
                'error': 'Attendance session not found'
            }, status=status.HTTP_404_NOT_FOUND)


class BulkAttendanceMarkView(APIView):
    """Mark attendance for multiple students."""
    permission_classes = [IsAuthenticated]
    
    @transaction.atomic
    def post(self, request, session_id):
        """Bulk update attendance records."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only staff can mark attendance'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            session = AttendanceSession.objects.get(
                id=session_id,
                branch=branch
            )
        except AttendanceSession.DoesNotExist:
            return Response({
                'error': 'Attendance session not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
        records_data = request.data.get('records', [])
        
        if not records_data:
            return Response({
                'error': 'records array is required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Update records
        updated_count = 0
        for record_data in records_data:
            try:
                record = AttendanceRecord.objects.get(
                    session=session,
                    student_id=record_data.get('student_id')
                )
                record.status = record_data.get('status', record.status)
                record.remarks = record_data.get('remarks', '')
                record.save()
                updated_count += 1
            except AttendanceRecord.DoesNotExist:
                continue
        
        # Update session statistics
        session.update_statistics()
        session.status = 'completed'
        session.marked_by = request.user
        session.save()
        
        # Invalidate caches
        cache.delete(f'attendance_session_{branch.id}_{session_id}')
        cache.delete(f'attendance_dashboard_{branch.id}_{session.date}')
        
        return Response({
            'success': True,
            'message': f'Attendance marked for {updated_count} students',
            'session': AttendanceSessionSerializer(session).data
        })


class StudentAttendanceHistoryView(APIView):
    """Get attendance history for a student."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, student_id):
        """Get student's attendance records."""
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            student = Student.objects.get(id=student_id, branch=branch)
        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # Get records
        records = AttendanceRecord.objects.filter(
            student=student
        ).select_related('session', 'session__classroom').order_by('-session__date')
        
        # Apply date filters
        date_from = request.query_params.get('date_from')
        if date_from:
            records = records.filter(session__date__gte=date_from)
        
        date_to = request.query_params.get('date_to')
        if date_to:
            records = records.filter(session__date__lte=date_to)
        
        # Calculate statistics
        total_days = records.count()
        present_days = records.filter(status='present').count()
        late_days = records.filter(status='late').count()
        absent_days = records.filter(status='absent').count()
        excused_days = records.filter(status='excused').count()
        
        attendance_rate = 0
        if total_days > 0:
            attendance_rate = round(((present_days + late_days) / total_days) * 100, 1)
        
        return Response({
            'student': {
                'id': student.id,
                'name': student.full_name,
                'admission_number': student.admission_number
            },
            'statistics': {
                'total_days': total_days,
                'present_days': present_days,
                'late_days': late_days,
                'absent_days': absent_days,
                'excused_days': excused_days,
                'attendance_rate': attendance_rate
            },
            'records': AttendanceRecordSerializer(records[:30], many=True).data  # Last 30 records
        })