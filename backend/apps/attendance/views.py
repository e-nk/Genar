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


class ClassroomsAttendanceView(APIView):
    """Get all classrooms with their attendance status for a specific date."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Get all classrooms with today's attendance status."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Get date from query params or default to today
        date_str = request.query_params.get('date')
        if date_str:
            try:
                target_date = datetime.strptime(date_str, '%Y-%m-%d').date()
            except ValueError:
                target_date = timezone.now().date()
        else:
            target_date = timezone.now().date()

        # Get all active classrooms
        classrooms = Class.objects.filter(
            branch=branch,
            is_active=True
        ).select_related(
            'academic_year', 'curriculum_level', 'stream', 'class_teacher'
        ).prefetch_related('students')

        # Get attendance sessions for the target date
        sessions = AttendanceSession.objects.filter(
            branch=branch,
            date=target_date
        ).select_related('marked_by')

        # Create a dict for quick lookup
        session_map = {s.classroom_id: s for s in sessions}

        # Build classroom data
        classroom_data = []
        total_students = 0
        total_present = 0
        total_absent = 0
        total_late = 0
        total_excused = 0
        marked_count = 0

        for classroom in classrooms:
            student_count = classroom.students.filter(status='active').count()
            total_students += student_count

            session = session_map.get(classroom.id)

            if session:
                marked_count += 1
                total_present += session.present_count
                total_absent += session.absent_count
                total_late += session.late_count
                total_excused += session.excused_count

                attendance_rate = 0
                if session.total_students > 0:
                    attendance_rate = round(
                        ((session.present_count + session.late_count) / session.total_students) * 100, 1
                    )

                classroom_data.append({
                    'id': classroom.id,
                    'name': classroom.name,
                    'code': classroom.code,
                    'level_name': classroom.curriculum_level.abbreviation if classroom.curriculum_level else None,
                    'stream_name': classroom.stream.abbreviation if classroom.stream else None,
                    'class_teacher': f"{classroom.class_teacher.first_name} {classroom.class_teacher.last_name}" if classroom.class_teacher else None,
                    'student_count': student_count,
                    'attendance_status': 'marked',
                    'session_id': session.id,
                    'session_status': session.status,
                    'present_count': session.present_count,
                    'absent_count': session.absent_count,
                    'late_count': session.late_count,
                    'excused_count': session.excused_count,
                    'attendance_rate': attendance_rate,
                    'marked_by': f"{session.marked_by.first_name} {session.marked_by.last_name}" if session.marked_by else None,
                    'marked_at': session.updated_at,
                })
            else:
                classroom_data.append({
                    'id': classroom.id,
                    'name': classroom.name,
                    'code': classroom.code,
                    'level_name': classroom.curriculum_level.abbreviation if classroom.curriculum_level else None,
                    'stream_name': classroom.stream.abbreviation if classroom.stream else None,
                    'class_teacher': f"{classroom.class_teacher.first_name} {classroom.class_teacher.last_name}" if classroom.class_teacher else None,
                    'student_count': student_count,
                    'attendance_status': 'not_marked',
                    'session_id': None,
                    'session_status': None,
                    'present_count': 0,
                    'absent_count': 0,
                    'late_count': 0,
                    'excused_count': 0,
                    'attendance_rate': 0,
                    'marked_by': None,
                    'marked_at': None,
                })

        # Calculate overall attendance rate
        overall_rate = 0
        if total_present + total_absent + total_late + total_excused > 0:
            overall_rate = round(
                ((total_present + total_late) / (total_present + total_absent + total_late + total_excused)) * 100, 1
            )

        return Response({
            'date': target_date,
            'summary': {
                'total_classrooms': len(classrooms),
                'marked_classrooms': marked_count,
                'pending_classrooms': len(classrooms) - marked_count,
                'total_students': total_students,
                'present_count': total_present,
                'absent_count': total_absent,
                'late_count': total_late,
                'excused_count': total_excused,
                'overall_rate': overall_rate,
            },
            'classrooms': classroom_data
        })


class AttendanceReportView(APIView):
    """Generate attendance reports."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Get attendance report for a date range."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Date range (default to last 30 days)
        date_to_str = request.query_params.get('date_to')
        date_from_str = request.query_params.get('date_from')

        if date_to_str:
            try:
                date_to = datetime.strptime(date_to_str, '%Y-%m-%d').date()
            except ValueError:
                date_to = timezone.now().date()
        else:
            date_to = timezone.now().date()

        if date_from_str:
            try:
                date_from = datetime.strptime(date_from_str, '%Y-%m-%d').date()
            except ValueError:
                date_from = date_to - timedelta(days=30)
        else:
            date_from = date_to - timedelta(days=30)

        classroom_id = request.query_params.get('classroom')

        # Get sessions in date range
        sessions = AttendanceSession.objects.filter(
            branch=branch,
            date__gte=date_from,
            date__lte=date_to,
            status='completed'
        ).select_related('classroom')

        if classroom_id:
            sessions = sessions.filter(classroom_id=classroom_id)

        # Daily breakdown
        daily_data = []
        current_date = date_from
        while current_date <= date_to:
            day_sessions = [s for s in sessions if s.date == current_date]
            total = sum(s.total_students for s in day_sessions)
            present = sum(s.present_count for s in day_sessions)
            absent = sum(s.absent_count for s in day_sessions)
            late = sum(s.late_count for s in day_sessions)
            excused = sum(s.excused_count for s in day_sessions)

            rate = 0
            if total > 0:
                rate = round(((present + late) / total) * 100, 1)

            daily_data.append({
                'date': current_date,
                'total_students': total,
                'present_count': present,
                'absent_count': absent,
                'late_count': late,
                'excused_count': excused,
                'attendance_rate': rate,
                'sessions_count': len(day_sessions)
            })
            current_date += timedelta(days=1)

        # Overall statistics
        total_records = sum(d['total_students'] for d in daily_data)
        total_present = sum(d['present_count'] for d in daily_data)
        total_late = sum(d['late_count'] for d in daily_data)
        total_absent = sum(d['absent_count'] for d in daily_data)
        total_excused = sum(d['excused_count'] for d in daily_data)

        overall_rate = 0
        if total_records > 0:
            overall_rate = round(((total_present + total_late) / total_records) * 100, 1)

        return Response({
            'date_from': date_from,
            'date_to': date_to,
            'summary': {
                'total_days': len(daily_data),
                'total_records': total_records,
                'present_count': total_present,
                'absent_count': total_absent,
                'late_count': total_late,
                'excused_count': total_excused,
                'overall_rate': overall_rate
            },
            'daily_breakdown': daily_data
        })