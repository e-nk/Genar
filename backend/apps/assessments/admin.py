from django.contrib import admin
from .models import (
    Exam, ExamSubject,
    StudentExamResult, StudentExamSummary, SubjectPerformanceAnalytics
)


@admin.register(Exam)
class ExamAdmin(admin.ModelAdmin):
    list_display = ['name', 'classroom', 'assessment_type', 'grading_preset', 'status', 'start_date', 'end_date', 'created_by']
    list_filter = ['status', 'assessment_type', 'branch', 'created_at']
    search_fields = ['name', 'classroom__name']
    ordering = ['-start_date']
    raw_id_fields = ['classroom', 'curriculum', 'grading_preset', 'created_by', 'assessment_type']
    date_hierarchy = 'start_date'


@admin.register(ExamSubject)
class ExamSubjectAdmin(admin.ModelAdmin):
    list_display = ['exam', 'subject', 'teacher', 'max_marks', 'pass_mark', 'marks_submitted', 'marks_submitted_at']
    list_filter = ['marks_submitted', 'created_at']
    search_fields = ['exam__name', 'subject__name', 'teacher__full_name']
    raw_id_fields = ['exam', 'subject', 'teacher']


@admin.register(StudentExamResult)
class StudentExamResultAdmin(admin.ModelAdmin):
    list_display = ['student', 'exam', 'exam_subject', 'marks_obtained', 'grade', 'grade_points', 'is_absent', 'entered_by', 'created_at']
    list_filter = ['grade', 'is_absent', 'exam', 'created_at']
    search_fields = ['student__full_name', 'exam__name', 'exam_subject__subject__name']
    raw_id_fields = ['exam', 'exam_subject', 'student', 'entered_by', 'updated_by']
    readonly_fields = ['grade', 'grade_points', 'remarks', 'created_at', 'updated_at']


@admin.register(StudentExamSummary)
class StudentExamSummaryAdmin(admin.ModelAdmin):
    list_display = ['student', 'exam', 'average_percentage', 'average_grade', 'class_rank', 'total_students', 'created_at']
    list_filter = ['exam', 'created_at']
    search_fields = ['student__full_name', 'exam__name']
    raw_id_fields = ['exam', 'student']


@admin.register(SubjectPerformanceAnalytics)
class SubjectPerformanceAnalyticsAdmin(admin.ModelAdmin):
    list_display = ['exam', 'exam_subject', 'students_count', 'average_marks', 'pass_percentage', 'created_at']
    list_filter = ['exam', 'created_at']
    search_fields = ['exam__name', 'exam_subject__subject__name']
    raw_id_fields = ['exam', 'exam_subject']