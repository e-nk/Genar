from rest_framework import serializers
from .models import (
    ExamType, Exam, ExamSubject,
    StudentExamResult, StudentExamSummary, SubjectPerformanceAnalytics
)


class ExamTypeSerializer(serializers.ModelSerializer):
    """Serializer for exam types."""
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    
    class Meta:
        model = ExamType
        fields = ['id', 'branch', 'branch_name', 'name', 'code', 'description', 'weight', 'is_active', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']


class ExamSubjectSerializer(serializers.ModelSerializer):
    """Serializer for exam subjects."""
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    subject_code = serializers.CharField(source='subject.code', read_only=True)
    teacher_name = serializers.CharField(source='teacher.full_name', read_only=True)
    results_count = serializers.SerializerMethodField()
    submission_status = serializers.SerializerMethodField()
    
    class Meta:
        model = ExamSubject
        fields = [
            'id', 'exam', 'subject', 'subject_name', 'subject_code', 
            'teacher', 'teacher_name', 'max_marks', 'pass_mark', 
            'marks_entry_deadline', 'marks_submitted', 'marks_submitted_at',
            'results_count', 'submission_status', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'marks_submitted', 'marks_submitted_at', 'created_at', 'updated_at']
    
    def get_results_count(self, obj):
        """Count of results entered."""
        return obj.results.exclude(marks_obtained__isnull=True).count()
    
    def get_submission_status(self, obj):
        """Get submission status percentage."""
        total = obj.results.count()
        if total == 0:
            return 0
        entered = obj.results.exclude(marks_obtained__isnull=True).count()
        return round((entered / total) * 100, 1)


class ExamSerializer(serializers.ModelSerializer):
    """Serializer for exams."""
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    classroom_name = serializers.CharField(source='classroom.name', read_only=True)
    classroom_code = serializers.CharField(source='classroom.code', read_only=True)
    term_name = serializers.CharField(source='term.name', read_only=True)
    exam_type_name = serializers.CharField(source='assessment_type.name', read_only=True)  # CHANGED
    curriculum_name = serializers.CharField(source='curriculum.name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True)
    subjects_count = serializers.SerializerMethodField()
    students_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Exam
        fields = [
            'id', 'branch', 'branch_name', 'classroom', 'classroom_name', 'classroom_code',
            'term', 'term_name', 'assessment_type', 'exam_type_name', 'name', 'description',
            'start_date', 'end_date', 'curriculum', 'curriculum_name', 'total_marks', 
            'pass_mark', 'status', 'created_by', 'created_by_name', 'published_at',
            'subjects_count', 'students_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_by', 'published_at', 'created_at', 'updated_at']
    
    def get_subjects_count(self, obj):
        return obj.exam_subjects.count()
    
    def get_students_count(self, obj):
        """Count students in the classroom."""
        return obj.classroom.students.filter(status='active').count()


class ExamDetailSerializer(ExamSerializer):
    """Detailed exam serializer with subjects."""
    exam_subjects = ExamSubjectSerializer(many=True, read_only=True)
    
    class Meta(ExamSerializer.Meta):
        fields = ExamSerializer.Meta.fields + ['exam_subjects']


class StudentExamResultSerializer(serializers.ModelSerializer):
    """Serializer for student exam results."""
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_admission = serializers.CharField(source='student.admission_number', read_only=True)
    subject_name = serializers.CharField(source='exam_subject.subject.name', read_only=True)
    entered_by_name = serializers.CharField(source='entered_by.full_name', read_only=True)
    
    class Meta:
        model = StudentExamResult
        fields = [
            'id', 'exam', 'exam_subject', 'subject_name', 'student', 'student_name', 'student_admission',
            'marks_obtained', 'grade', 'grade_points', 'remarks', 'is_absent',
            'absence_reason', 'teacher_comment', 'entered_by', 'entered_by_name',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'grade', 'grade_points', 'remarks', 'created_at', 'updated_at']


class BulkResultsSerializer(serializers.Serializer):
    """Serializer for bulk result entry."""
    student_id = serializers.IntegerField()
    marks_obtained = serializers.DecimalField(max_digits=6, decimal_places=2, allow_null=True, required=False)
    is_absent = serializers.BooleanField(default=False)
    absence_reason = serializers.CharField(required=False, allow_blank=True)
    teacher_comment = serializers.CharField(required=False, allow_blank=True)


class StudentExamSummarySerializer(serializers.ModelSerializer):
    """Serializer for student exam summaries."""
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_admission_number = serializers.CharField(source='student.admission_number', read_only=True)
    exam_name = serializers.CharField(source='exam.name', read_only=True)
    attendance_percentage = serializers.SerializerMethodField()
    
    class Meta:
        model = StudentExamSummary
        fields = [
            'id', 'exam', 'exam_name', 'student', 'student_name', 'student_admission_number',
            'total_marks_obtained', 'total_max_marks', 'average_percentage',
            'average_grade', 'average_points', 'class_rank', 'total_students',
            'class_teacher_comment', 'principal_comment', 'days_present',
            'days_absent', 'total_days', 'attendance_percentage', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def get_attendance_percentage(self, obj):
        """Calculate attendance percentage."""
        if obj.total_days > 0:
            return round((obj.days_present / obj.total_days) * 100, 1)
        return 0


class SubjectPerformanceAnalyticsSerializer(serializers.ModelSerializer):
    """Serializer for subject performance analytics."""
    subject_name = serializers.CharField(source='exam_subject.subject.name', read_only=True)
    exam_name = serializers.CharField(source='exam.name', read_only=True)
    
    class Meta:
        model = SubjectPerformanceAnalytics
        fields = [
            'id', 'exam', 'exam_name', 'exam_subject', 'subject_name', 
            'students_count', 'students_absent', 'highest_marks', 'lowest_marks', 
            'average_marks', 'median_marks', 'pass_count', 'fail_count', 
            'pass_percentage', 'grade_distribution', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']