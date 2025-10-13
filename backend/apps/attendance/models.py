from django.db import models
from apps.branches.models import Branch
from apps.students.models import Student
from apps.academics.models import Class
from django.contrib.auth import get_user_model

User = get_user_model()


class AttendanceSession(models.Model):
    """Daily attendance session for a classroom."""
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
    ]
    
    branch = models.ForeignKey(
        Branch,
        on_delete=models.CASCADE,
        related_name='attendance_sessions'
    )
    classroom = models.ForeignKey(
        Class,
        on_delete=models.CASCADE,
        related_name='attendance_sessions'
    )
    date = models.DateField()
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )
    marked_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='marked_attendance_sessions'
    )
    
    # Statistics
    total_students = models.IntegerField(default=0)
    present_count = models.IntegerField(default=0)
    absent_count = models.IntegerField(default=0)
    late_count = models.IntegerField(default=0)
    excused_count = models.IntegerField(default=0)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'attendance_sessions'
        unique_together = ['classroom', 'date']
        ordering = ['-date']
        indexes = [
            models.Index(fields=['branch', 'date']),
            models.Index(fields=['classroom', 'date']),
        ]
    
    def __str__(self):
        return f"{self.classroom.name} - {self.date}"
    
    def update_statistics(self):
        """Update attendance statistics."""
        records = self.attendance_records.all()
        self.total_students = records.count()
        self.present_count = records.filter(status='present').count()
        self.absent_count = records.filter(status='absent').count()
        self.late_count = records.filter(status='late').count()
        self.excused_count = records.filter(status='excused').count()
        self.save()


class AttendanceRecord(models.Model):
    """Individual student attendance record."""
    
    STATUS_CHOICES = [
        ('present', 'Present'),
        ('absent', 'Absent'),
        ('late', 'Late'),
        ('excused', 'Excused'),
    ]
    
    session = models.ForeignKey(
        AttendanceSession,
        on_delete=models.CASCADE,
        related_name='attendance_records'
    )
    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name='attendance_records'
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='present'
    )
    remarks = models.TextField(blank=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'attendance_records'
        unique_together = ['session', 'student']
        ordering = ['student__admission_number']
        indexes = [
            models.Index(fields=['session', 'status']),
            models.Index(fields=['student', 'session']),
        ]
    
    def __str__(self):
        return f"{self.student.full_name} - {self.status} - {self.session.date}"