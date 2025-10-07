from django.db import models


class ViolationType(models.Model):
    """Types of violations - branch-aware."""
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='violation_types')
    
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    severity = models.IntegerField(default=1)  # 1-5, 5 being most severe
    
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'violation_types'
        ordering = ['-severity', 'name']
        unique_together = ['branch', 'name']
    
    def __str__(self):
        return f"{self.name} (Severity: {self.severity})"


class RepercussionType(models.Model):
    """Types of repercussions/consequences - branch-aware."""
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='repercussion_types')
    
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'repercussion_types'
        ordering = ['name']
        unique_together = ['branch', 'name']
    
    def __str__(self):
        return self.name


class DisciplineIncident(models.Model):
    """Discipline incident record - branch-aware."""
    
    STATUS_CHOICES = [
        ('reported', 'Reported'),
        ('under_review', 'Under Review'),
        ('resolved', 'Resolved'),
        ('closed', 'Closed'),
    ]
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='discipline_incidents')
    student = models.ForeignKey('students.Student', on_delete=models.PROTECT, related_name='discipline_incidents')
    violation_type = models.ForeignKey(ViolationType, on_delete=models.PROTECT, related_name='incidents')
    
    incident_number = models.CharField(max_length=50, unique=True)
    incident_date = models.DateField()
    incident_time = models.TimeField(null=True, blank=True)
    location = models.CharField(max_length=200, blank=True)
    
    description = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='reported')
    
    # Who reported it
    reported_by = models.ForeignKey('employees.Employee', on_delete=models.SET_NULL, null=True, related_name='incidents_reported')
    
    # Who's handling it
    handled_by = models.ForeignKey('employees.Employee', on_delete=models.SET_NULL, null=True, blank=True, related_name='incidents_handled')
    
    # Resolution
    resolution_notes = models.TextField(blank=True)
    resolved_date = models.DateField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'discipline_incidents'
        ordering = ['-incident_date', '-created_at']
        indexes = [
            models.Index(fields=['branch', 'student', 'status']),
            models.Index(fields=['incident_number']),
        ]
    
    def __str__(self):
        return f"Incident {self.incident_number} - {self.student.full_name}"


class DisciplineCase(models.Model):
    """Discipline case (can involve multiple incidents) - branch-aware."""
    
    STATUS_CHOICES = [
        ('open', 'Open'),
        ('closed', 'Closed'),
    ]
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='discipline_cases')
    student = models.ForeignKey('students.Student', on_delete=models.PROTECT, related_name='discipline_cases')
    
    case_number = models.CharField(max_length=50, unique=True)
    title = models.CharField(max_length=200)
    description = models.TextField()
    
    # Related incidents
    incidents = models.ManyToManyField(DisciplineIncident, related_name='cases')
    
    # Repercussions
    repercussions = models.ManyToManyField(RepercussionType, through='AppliedRepercussion')
    
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open')
    
    opened_date = models.DateField()
    closed_date = models.DateField(null=True, blank=True)
    
    opened_by = models.ForeignKey('employees.Employee', on_delete=models.SET_NULL, null=True, related_name='cases_opened')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'discipline_cases'
        ordering = ['-opened_date']
        indexes = [
            models.Index(fields=['branch', 'student', 'status']),
        ]
    
    def __str__(self):
        return f"Case {self.case_number} - {self.student.full_name}"


class AppliedRepercussion(models.Model):
    """Repercussion applied to a case."""
    
    case = models.ForeignKey(DisciplineCase, on_delete=models.CASCADE, related_name='applied_repercussions')
    repercussion_type = models.ForeignKey(RepercussionType, on_delete=models.PROTECT)
    
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)
    
    applied_by = models.ForeignKey('employees.Employee', on_delete=models.SET_NULL, null=True)
    applied_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'applied_repercussions'
    
    def __str__(self):
        return f"{self.repercussion_type.name} - {self.case.case_number}"