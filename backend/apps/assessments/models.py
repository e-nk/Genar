from django.db import models
from django.contrib.auth import get_user_model
from apps.branches.models import Branch
from apps.students.models import Student
from apps.academics.models import Class, Subject, Curriculum, AcademicYear, Term, AssessmentType
from apps.employees.models import Employee
import logging

User = get_user_model()
logger = logging.getLogger(__name__)


class ExamType(models.Model):
    """Types of exams: Mid-term, End-term, CAT, Quiz."""
    
    branch = models.ForeignKey(
        Branch,
        on_delete=models.CASCADE,
        related_name='exam_types'
    )
    
    name = models.CharField(max_length=100)  # Mid-term, End-term, CAT 1, etc.
    code = models.CharField(max_length=20)
    description = models.TextField(blank=True)
    weight = models.DecimalField(max_digits=5, decimal_places=2, default=100.00)  # Percentage weight
    is_active = models.BooleanField(default=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'exam_types'
        unique_together = ['branch', 'code']
        ordering = ['name']
    
    def __str__(self):
        return f"{self.name} ({self.code})"


class Exam(models.Model):
    """Exam/Assessment instance."""
    
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('scheduled', 'Scheduled'),
        ('ongoing', 'Ongoing'),
        ('completed', 'Completed'),
        ('published', 'Published'),
    ]
    
    branch = models.ForeignKey(
        Branch,
        on_delete=models.CASCADE,
        related_name='exams'
    )
    classroom = models.ForeignKey(
        Class,
        on_delete=models.CASCADE,
        related_name='exams'
    )
    
    assessment_type = models.ForeignKey(
        AssessmentType,
        on_delete=models.PROTECT,
        related_name='exams',
        null=True,
				blank=True,
    )
    grading_preset = models.ForeignKey( 
        'academics.GradingPreset',
        on_delete=models.PROTECT,
        related_name='exams',
        null=True,
				blank=True,
        help_text='Grading preset to use for this exam'
        
    )
    
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    
    start_date = models.DateField()
    end_date = models.DateField()
    
    # Grading configuration - now comes from preset
    curriculum = models.ForeignKey(
        Curriculum,
        on_delete=models.PROTECT,
        related_name='exams'
    )
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    
    # Tracking
    created_by = models.ForeignKey(
        Employee,
        on_delete=models.SET_NULL,
        null=True,
        related_name='created_exams'
    )
    published_at = models.DateTimeField(null=True, blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'exams'
        ordering = ['-start_date']
        indexes = [
            models.Index(fields=['branch', 'classroom']),
            models.Index(fields=['status', 'start_date']),
        ]
    
    def __str__(self):
        return f"{self.name} - {self.classroom.name}"


class ExamSubject(models.Model):
    """Subjects included in an exam."""
    exam = models.ForeignKey(
        Exam,
        on_delete=models.CASCADE,
        related_name='exam_subjects'
    )
    exam = models.ForeignKey(
        Exam,
        on_delete=models.CASCADE,
        related_name='exam_subjects'
    )
    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE,
        related_name='exam_subjects'
    )
    teacher = models.ForeignKey(
        Employee,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='teaching_exam_subjects'
    )
    
    max_marks = models.IntegerField(default=100)
    pass_mark = models.IntegerField(default=40)
    
    # Mark entry deadline
    marks_entry_deadline = models.DateTimeField(null=True, blank=True)
    marks_submitted = models.BooleanField(default=False)
    marks_submitted_at = models.DateTimeField(null=True, blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'exam_subjects'
        unique_together = ['exam', 'subject']
        ordering = ['subject__name']
    
    def __str__(self):
        return f"{self.exam.name} - {self.subject.name}"


class StudentExamResult(models.Model):
    """Individual student results for a subject in an exam."""
    
    exam = models.ForeignKey(
        Exam,
        on_delete=models.CASCADE,
        related_name='student_results'
    )
    exam_subject = models.ForeignKey(
        ExamSubject,
        on_delete=models.CASCADE,
        related_name='results'
    )
    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name='exam_results'
    )
    
    # Marks
    marks_obtained = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    
    # Grade (computed based on SubjectGrading from academics app)
    grade = models.CharField(max_length=5, blank=True)  # A, B+, C, etc.
    grade_points = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    remarks = models.CharField(max_length=50, blank=True)  # Excellent, Good, etc.
    
    # Absence tracking
    is_absent = models.BooleanField(default=False)
    absence_reason = models.CharField(max_length=200, blank=True)
    
    # Teacher comments
    teacher_comment = models.TextField(blank=True)
    
    # Tracking
    entered_by = models.ForeignKey(
        Employee,
        on_delete=models.SET_NULL,
        null=True,
        related_name='entered_results'
    )
    updated_by = models.ForeignKey(
        Employee,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='updated_results'
    )
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'student_exam_results'
        unique_together = ['exam', 'exam_subject', 'student']
        indexes = [
            models.Index(fields=['student', 'exam']),
            models.Index(fields=['exam_subject', 'grade']),
        ]
    
    def save(self, *args, **kwargs):
        """Auto-calculate grade based on marks and SubjectGrading."""
        if self.marks_obtained is not None and not self.is_absent:
            try:
                # Get subject grading for this exam's curriculum and subject
                from apps.academics.models import SubjectGrading
                
                subject_grading = SubjectGrading.objects.filter(
                    curriculum=self.exam.curriculum,
                    subject=self.exam_subject.subject
                ).first()
                
                if subject_grading and subject_grading.grading_preset:
                    # Calculate percentage
                    percentage = (float(self.marks_obtained) / self.exam_subject.max_marks) * 100
                    
                    # Find matching grade scale
                    grade_scales = subject_grading.grading_preset.grade_scales.filter(
                        min_score__lte=percentage,
                        max_score__gte=percentage
                    )
                    
                    if grade_scales.exists():
                        grade_scale = grade_scales.first()
                        self.grade = grade_scale.grade
                        self.grade_points = grade_scale.points
                        self.remarks = grade_scale.description
            except Exception as e:
                logger.error(f"Error calculating grade: {e}")
        
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"{self.student.full_name} - {self.exam_subject.subject.name}"


class StudentExamSummary(models.Model):
    """Overall exam summary for a student (aggregated results)."""
    
    exam = models.ForeignKey(
        Exam,
        on_delete=models.CASCADE,
        related_name='student_summaries'
    )
    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name='exam_summaries'
    )
    
    # Aggregated data
    total_marks_obtained = models.DecimalField(max_digits=8, decimal_places=2)
    total_max_marks = models.DecimalField(max_digits=8, decimal_places=2)
    average_percentage = models.DecimalField(max_digits=5, decimal_places=2)
    average_grade = models.CharField(max_length=5, blank=True)
    average_points = models.DecimalField(max_digits=4, decimal_places=2, null=True, blank=True)
    
    # Ranking
    class_rank = models.IntegerField(null=True, blank=True)
    total_students = models.IntegerField(null=True, blank=True)
    
    # Teacher/Principal comments
    class_teacher_comment = models.TextField(blank=True)
    principal_comment = models.TextField(blank=True)
    
    # Attendance summary for the term
    days_present = models.IntegerField(default=0)
    days_absent = models.IntegerField(default=0)
    total_days = models.IntegerField(default=0)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'student_exam_summaries'
        unique_together = ['exam', 'student']
        indexes = [
            models.Index(fields=['student', 'exam']),
            models.Index(fields=['exam', 'class_rank']),
        ]
    
    def __str__(self):
        return f"{self.student.full_name} - {self.exam.name} Summary"


class SubjectPerformanceAnalytics(models.Model):
    """Analytics for subject performance in an exam."""
    
    exam = models.ForeignKey(
        Exam,
        on_delete=models.CASCADE,
        related_name='subject_analytics'
    )
    exam_subject = models.ForeignKey(
        ExamSubject,
        on_delete=models.CASCADE,
        related_name='analytics'
    )
    
    # Statistics
    students_count = models.IntegerField(default=0)
    students_absent = models.IntegerField(default=0)
    
    highest_marks = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    lowest_marks = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    average_marks = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    median_marks = models.DecimalField(max_digits=6, decimal_places=2, null=True, blank=True)
    
    pass_count = models.IntegerField(default=0)
    fail_count = models.IntegerField(default=0)
    pass_percentage = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    
    # Grade distribution
    grade_distribution = models.JSONField(default=dict)  # {"A": 5, "B": 10, "C": 15, ...}
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'subject_performance_analytics'
        unique_together = ['exam', 'exam_subject']
    
    def __str__(self):
        return f"{self.exam.name} - {self.exam_subject.subject.name} Analytics"