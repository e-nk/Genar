from rest_framework import serializers
from .models import AttendanceSession, AttendanceRecord
from apps.students.serializers import StudentSerializer


class AttendanceRecordSerializer(serializers.ModelSerializer):
    """Serializer for attendance records."""
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    admission_number = serializers.CharField(source='student.admission_number', read_only=True)
    
    class Meta:
        model = AttendanceRecord
        fields = [
            'id', 'session', 'student', 'student_name', 'admission_number',
            'status', 'remarks', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class AttendanceSessionSerializer(serializers.ModelSerializer):
    """Serializer for attendance sessions."""
    classroom_name = serializers.CharField(source='classroom.name', read_only=True)
    marked_by_name = serializers.SerializerMethodField()
    attendance_percentage = serializers.SerializerMethodField()
    
    class Meta:
        model = AttendanceSession
        fields = [
            'id', 'branch', 'classroom', 'classroom_name', 'date', 'status',
            'marked_by', 'marked_by_name', 'total_students', 'present_count',
            'absent_count', 'late_count', 'excused_count', 'attendance_percentage',
            'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'total_students', 'present_count', 'absent_count',
            'late_count', 'excused_count', 'created_at', 'updated_at'
        ]
    
    def get_marked_by_name(self, obj):
        if obj.marked_by:
            return f"{obj.marked_by.first_name} {obj.marked_by.last_name}"
        return None
    
    def get_attendance_percentage(self, obj):
        if obj.total_students > 0:
            present_total = obj.present_count + obj.late_count
            return round((present_total / obj.total_students) * 100, 1)
        return 0


class AttendanceSessionDetailSerializer(AttendanceSessionSerializer):
    """Detailed session serializer with records."""
    records = AttendanceRecordSerializer(source='attendance_records', many=True, read_only=True)
    
    class Meta(AttendanceSessionSerializer.Meta):
        fields = AttendanceSessionSerializer.Meta.fields + ['records']


class BulkAttendanceSerializer(serializers.Serializer):
    """Serializer for bulk attendance marking."""
    student_id = serializers.IntegerField()
    status = serializers.ChoiceField(choices=['present', 'absent', 'late', 'excused'])
    remarks = serializers.CharField(required=False, allow_blank=True)