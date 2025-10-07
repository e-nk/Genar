from django.db import models


class AcademicYear(models.Model):
    """Academic year - branch-aware."""
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='academic_years')
    
    name = models.CharField(max_length=100)  # e.g., "2024/2025"
    start_date = models.DateField()
    end_date = models.DateField()
    is_current = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'academic_years'
        ordering = ['-start_date']
        unique_together = ['branch', 'name']
    
    def __str__(self):
        return f"{self.name} ({self.branch.name})"


class Term(models.Model):
    """School term - branch-aware."""
    
    academic_year = models.ForeignKey(AcademicYear, on_delete=models.CASCADE, related_name='terms')
    
    name = models.CharField(max_length=50)  # Term 1, Term 2, Term 3
    start_date = models.DateField()
    end_date = models.DateField()
    is_current = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'terms'
        ordering = ['start_date']
    
    def __str__(self):
        return f"{self.name} - {self.academic_year.name}"


class Grade(models.Model):
    """Grade/Form levels - branch-aware."""
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='grades')
    
    name = models.CharField(max_length=50)  # Grade 1, Form 4, etc.
    level = models.IntegerField()  # Numeric level for ordering
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'grades'
        ordering = ['level']
        unique_together = ['branch', 'name']
    
    def __str__(self):
        return f"{self.name} ({self.branch.name})"


class Class(models.Model):
    """Class/Classroom - branch-aware."""
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='classes')
    grade = models.ForeignKey(Grade, on_delete=models.PROTECT, related_name='classes')
    
    name = models.CharField(max_length=100)  # e.g., "Grade 5 Blue"
    room_number = models.CharField(max_length=20, blank=True)
    capacity = models.IntegerField(default=40)
    
    # Class teacher
    class_teacher = models.ForeignKey('employees.Employee', on_delete=models.SET_NULL, null=True, blank=True, related_name='classes_teaching')
    
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'classes'
        verbose_name_plural = 'Classes'
        ordering = ['grade__level', 'name']
        unique_together = ['branch', 'name']
    
    def __str__(self):
        return f"{self.name} ({self.branch.name})"


class Subject(models.Model):
    """Subject/Course - branch-aware."""
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='subjects')
    
    name = models.CharField(max_length=100)
    code = models.CharField(max_length=20)
    description = models.TextField(blank=True)
    
    # Which grades is this subject for?
    grades = models.ManyToManyField(Grade, related_name='subjects')
    
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'subjects'
        ordering = ['name']
        unique_together = ['branch', 'code']
    
    def __str__(self):
        return f"{self.name} ({self.code})"


class ClassSubject(models.Model):
    """Assignment of subjects to classes with teachers."""
    
    class_instance = models.ForeignKey(Class, on_delete=models.CASCADE, related_name='class_subjects')
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name='class_assignments')
    teacher = models.ForeignKey('employees.Employee', on_delete=models.SET_NULL, null=True, related_name='teaching_assignments')
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'class_subjects'
        unique_together = ['class_instance', 'subject']
    
    def __str__(self):
        return f"{self.subject.name} - {self.class_instance.name}"