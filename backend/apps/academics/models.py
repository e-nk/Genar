from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone


class AcademicYear(models.Model):
    """
    Academic Year (e.g., 2025).
    Branch-aware for multi-branch schools.
    Linked to a specific curriculum.

    Note: is_current is now computed from dates, not manually set.
    """
    branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.PROTECT,
        related_name='academic_years'
    )
    curriculum = models.ForeignKey(
        'Curriculum',
        on_delete=models.PROTECT,
        related_name='academic_years',
        null=True,
        blank=True,
        help_text='Curriculum for this academic year'
    )

    # Year Info
    name = models.CharField(
        max_length=100,
        help_text='Auto-generated from start date (e.g., 2025)'
    )
    start_date = models.DateField()
    end_date = models.DateField(
        help_text='Auto-calculated as start_date + 1 year - 1 day'
    )

    # Status - DEPRECATED: is_current is now computed from dates
    # Kept for backwards compatibility but ignored in favor of computed property
    is_current = models.BooleanField(
        default=False,
        help_text='DEPRECATED: Now auto-computed from dates'
    )
    is_active = models.BooleanField(default=True)

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'academic_years'
        ordering = ['-start_date']
        unique_together = ['branch', 'curriculum', 'name']

    def __str__(self):
        return f"{self.name} - {self.curriculum.name}"

    @property
    def computed_is_current(self):
        """
        Determine if this is the current academic year based on today's date.
        Current = today falls between start_date and end_date (inclusive).
        """
        today = timezone.now().date()
        return self.start_date <= today <= self.end_date

    @property
    def status(self):
        """
        Return the status of this academic year: 'current', 'upcoming', or 'past'.
        """
        today = timezone.now().date()
        if self.start_date <= today <= self.end_date:
            return 'current'
        elif today < self.start_date:
            return 'upcoming'
        else:
            return 'past'

    def save(self, *args, **kwargs):
        # Auto-generate name from start_date year
        if self.start_date:
            self.name = str(self.start_date.year)

        # Auto-calculate end_date (start_date + 1 year - 1 day)
        if self.start_date:
            from datetime import timedelta
            # Add 1 year minus 1 day
            self.end_date = self.start_date.replace(year=self.start_date.year + 1) - timedelta(days=1)

        # No longer manage is_current manually - it's computed from dates
        super().save(*args, **kwargs)


class Term(models.Model):
    """
    Academic Term/Session (e.g., Term 1, Semester 1).
    Belongs to an Academic Year.
    Name is auto-generated from curriculum session_name + term_number.

    Note: is_current is now computed from dates, not manually set.
    """
    academic_year = models.ForeignKey(
        AcademicYear,
        on_delete=models.CASCADE,
        related_name='terms'
    )

    # Term Info
    name = models.CharField(
        max_length=100,
        help_text='Auto-generated (e.g., Term 1, Semester 1)'
    )
    term_number = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(3)],
        null=True,
        blank=True,
        help_text='1, 2, or 3'
    )
    start_date = models.DateField()
    end_date = models.DateField()

    # Status - DEPRECATED: is_current is now computed from dates
    # Kept for backwards compatibility but ignored in favor of computed property
    is_current = models.BooleanField(
        default=False,
        help_text='DEPRECATED: Now auto-computed from dates'
    )
    is_active = models.BooleanField(default=True)

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'terms'
        ordering = ['academic_year', 'term_number']
        unique_together = ['academic_year', 'term_number']

    def __str__(self):
        return f"{self.academic_year.name} - {self.name}"

    @property
    def computed_is_current(self):
        """
        Determine if this is the current term/session based on today's date.
        Current = today falls between start_date and end_date (inclusive).
        """
        today = timezone.now().date()
        return self.start_date <= today <= self.end_date

    @property
    def status(self):
        """
        Return the status of this term: 'current', 'upcoming', or 'past'.
        """
        today = timezone.now().date()
        if self.start_date <= today <= self.end_date:
            return 'current'
        elif today < self.start_date:
            return 'upcoming'
        else:
            return 'past'

    @property
    def abbreviation(self):
        """Generate abbreviation (e.g., T1, S1, Tri1)."""
        curriculum = self.academic_year.curriculum
        if curriculum:
            session_map = {
                'term': 'T',
                'semester': 'S',
                'trimester': 'Tri'
            }
            prefix = session_map.get(curriculum.session_name, 'T')
        else:
            prefix = 'T'  # Default to Term
        return f"{prefix}{self.term_number}"

    def save(self, *args, **kwargs):
        # Auto-generate name from curriculum session_name + term_number
        if self.academic_year and self.term_number:
            curriculum = self.academic_year.curriculum
            if curriculum:
                session_name = curriculum.session_name.capitalize()
                self.name = f"{session_name} {self.term_number}"
            else:
                # Fallback if no curriculum is linked
                self.name = f"Term {self.term_number}"

        # No longer manage is_current manually - it's computed from dates
        super().save(*args, **kwargs)


class Stream(models.Model):
    """
    Stream for grouping classes (e.g., A, B, C).
    Branch-specific streams to organize classes within the same level.
    """
    branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.PROTECT,
        related_name='streams'
    )

    # Stream Info
    name = models.CharField(
        max_length=100,
        help_text='Stream name (e.g., A, B, C, A2, B2)'
    )
    abbreviation = models.CharField(
        max_length=10,
        help_text='Short abbreviation (e.g., A, B, C)'
    )

    # Status
    is_active = models.BooleanField(default=True)

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'streams'
        ordering = ['name']
        unique_together = ['branch', 'name']

    def __str__(self):
        return f"{self.name} ({self.abbreviation})"


class Class(models.Model):
    """
    Classroom (e.g., 2025 8-4-4 Form 2 A).
    This is the actual class where students are enrolled.
    Links to Academic Year + Curriculum Level + Stream.
    Name format: {year} {curriculum} {level} {stream}
    """
    branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.PROTECT,
        related_name='classes'
    )
    academic_year = models.ForeignKey(
        'AcademicYear',
        on_delete=models.PROTECT,
        related_name='classes',
        null=True,
        blank=True,
        help_text='Academic year for this classroom'
    )
    curriculum = models.ForeignKey(
        'Curriculum',
        on_delete=models.PROTECT,
        related_name='classes',
        null=True,
        blank=True
    )
    curriculum_level = models.ForeignKey(
        'CurriculumLevel',
        on_delete=models.PROTECT,
        related_name='classes',
        null=True,
        blank=True,
        help_text='Academic level (e.g., Grade 1, Form 2)'
    )
    stream = models.ForeignKey(
        'Stream',
        on_delete=models.PROTECT,
        related_name='classes',
        null=True,
        blank=True,
        help_text='Stream (e.g., A, B, C)'
    )

    # Class Info
    name = models.CharField(
        max_length=200,
        help_text='Auto-generated: {year} {curriculum} {level} {stream}'
    )
    code = models.CharField(
        max_length=50,
        help_text='Short code for the class',
        blank=True,
        default=''
    )

    # Teacher Assignment
    class_teacher = models.ForeignKey(
        'employees.Employee',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='classes_taught',
        limit_choices_to={'is_active': True}
    )

    # Subjects offered in this classroom
    subjects = models.ManyToManyField(
        'Subject',
        blank=True,
        related_name='classes',
        help_text='Subjects offered in this classroom'
    )

    # Status
    is_active = models.BooleanField(default=True)

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'classes'
        ordering = ['academic_year', 'curriculum_level', 'stream']
        unique_together = ['branch', 'code']
        verbose_name = 'Class'
        verbose_name_plural = 'Classes'

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        # Auto-generate classroom name: 2025 8-4-4 Form 2 A
        if self.academic_year and self.curriculum_level and self.stream:
            year_name = self.academic_year.name
            curriculum_name = self.academic_year.curriculum.code if self.academic_year.curriculum else ''
            level_name = self.curriculum_level.name
            stream_name = self.stream.name

            self.name = f"{year_name} {curriculum_name} {level_name} {stream_name}"

            # Auto-generate 4-digit code if not provided (e.g., 3670, 2450)
            if not self.code:
                import random
                # Generate a unique 4-digit code
                max_attempts = 100
                for _ in range(max_attempts):
                    code = str(random.randint(1000, 9999))
                    if not Class.objects.filter(code=code, branch=self.branch).exists():
                        self.code = code
                        break

        super().save(*args, **kwargs)

    @property
    def active_students_count(self):
        """Get number of active students in this class."""
        from apps.students.models import Student
        from django.db.models import Q

        # Get students from both:
        # 1. StudentClassroom historical records (for allocated/promoted students)
        # 2. Students with current_class = this classroom (for initially assigned)
        historical_student_ids = self.student_history.values_list('student_id', flat=True).distinct()

        students = Student.objects.filter(
            Q(id__in=historical_student_ids) | Q(current_class=self)
        ).filter(status='active').distinct()

        return students.count()

    @property
    def total_students_count(self):
        """Get total number of students (active + inactive) in this class."""
        from apps.students.models import Student
        from django.db.models import Q

        # Get students from both:
        # 1. StudentClassroom historical records (for allocated/promoted students)
        # 2. Students with current_class = this classroom (for initially assigned)
        historical_student_ids = self.student_history.values_list('student_id', flat=True).distinct()

        students = Student.objects.filter(
            Q(id__in=historical_student_ids) | Q(current_class=self)
        ).distinct()

        return students.count()

    @property
    def student_count(self):
        """Backward compatibility - returns active students count."""
        return self.active_students_count

class Curriculum(models.Model):
    """
    Main curriculum (e.g., 8-4-4 PRIMARY, CBC, IGCSE).
    A school can have multiple curricula running simultaneously.
    """
    SESSION_CHOICES = [
        ('term', 'Term'),
        ('trimester', 'Trimester'),
        ('semester', 'Semester'),
    ]
    
    LEVEL_NAME_CHOICES = [
        ('standard', 'Standard'),
        ('grade', 'Grade'),
        ('form', 'Form'),
        ('level', 'Level'),
        ('year', 'Year'),
    ]
    
    branch = models.ForeignKey(
        'branches.Branch',
        on_delete=models.PROTECT,
        related_name='curricula'
    )
    
    # Basic Info
    name = models.CharField(max_length=200)
    code = models.CharField(
        max_length=50,
        blank=True,
        default=''  
    )
    
    # Session Configuration
    session_name = models.CharField(
        max_length=20,
        choices=SESSION_CHOICES,
        default='term',
        help_text='Term (3/year), Trimester (3/year), or Semester (2/year)'
    )
    
    # Level Configuration
    level_name = models.CharField(
        max_length=20,
        choices=LEVEL_NAME_CHOICES,
        default='grade',
        help_text='What to call each level (Grade, Standard, Form, etc.)'
    )
    level_starts_from = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(20)],
        default=1,
        help_text='Starting level number (e.g., 1 for Grade 1)'
    )
    level_ends_at = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(20)],
        default=8,
        help_text='Ending level number (e.g., 8 for Grade 8)'
    )
    
    # Metadata
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'curricula'
        ordering = ['name']
        unique_together = ['branch', 'code']
    
    def __str__(self):
        return f"{self.name} ({self.code})"
    
    @property
    def sessions_per_year(self):
        """Get number of sessions per year based on session_name."""
        if self.session_name in ['term', 'trimester']:
            return 3
        elif self.session_name == 'semester':
            return 2
        return 3  # 
    
        



class CurriculumLevel(models.Model):
    """
    Academic levels within a curriculum (e.g., STD 6, Grade 1, Form 2).
    These are the actual grade/standard levels.
    """
    curriculum = models.ForeignKey(
        Curriculum,
        on_delete=models.CASCADE,
        null=True,
    		blank=True,
        related_name='levels'
    )
    
    # Level Info
    level_number = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(20)],
        help_text='The level number (e.g., 6 for Standard 6)'
    )
    abbreviation = models.CharField(
        max_length=50,
        help_text='Short form (e.g., STD6, GR1)'
    )
    name = models.CharField(
        max_length=100,
        blank=True,
        help_text='Optional full name (e.g., Standard 6)'
    )
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'curriculum_levels'
        ordering = ['curriculum', 'level_number']
        unique_together = ['curriculum', 'level_number']
    
    def __str__(self):
        return f"{self.curriculum.name} - {self.abbreviation}"
    
    def save(self, *args, **kwargs):
        # Auto-generate name if not provided
        if not self.name:
            level_name = self.curriculum.level_name.capitalize()
            self.name = f"{level_name} {self.level_number}"
        super().save(*args, **kwargs)


class Subject(models.Model):
    """
    Subjects that can be taught (e.g., Mathematics, English, Science).
    Subjects belong to a curriculum.
    """
    curriculum = models.ForeignKey(
        Curriculum,
        on_delete=models.CASCADE,
        null=True,
    		blank=True,
        related_name='subjects'
    )
    
    # Subject Info
    name = models.CharField(max_length=200)
    abbreviation = models.CharField(
        max_length=50,
        blank=True,
        default=''
    )
    code = models.CharField(
        max_length=50,
        blank=True, 
        default=''  
    )
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'subjects'
        ordering = ['name']
        unique_together = ['curriculum', 'code']
    
    def __str__(self):
        return f"{self.name} ({self.code})"
    
    def save(self, *args, **kwargs):
        # Auto-generate code and abbreviation if not provided
        if not self.code:
            import re
            self.code = re.sub(r'[^a-zA-Z0-9]+', '', self.name)[:50].upper()
        if not self.abbreviation:
            # Take first letters of each word
            words = self.name.split()
            self.abbreviation = ''.join([w[0] for w in words if w]).upper()[:10]
        super().save(*args, **kwargs)


class GradeTag(models.Model):
    """
    Tags for organizing grades (e.g., "High Performers", "Pass Grades", etc.).
    """
    curriculum = models.ForeignKey(
        Curriculum,
        on_delete=models.CASCADE,
        related_name='grade_tags',
        null=True,
        blank=True
    )
    name = models.CharField(max_length=50, help_text='Tag name')

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'grade_tags'
        unique_together = ['curriculum', 'name']
        ordering = ['name']

    def __str__(self):
        return self.name


class Grade(models.Model):
    """
    Grading scale (e.g., A = 12 points, B+ = 10 points).
    Used for grading assessments.
    """
    curriculum = models.ForeignKey(
        Curriculum,
        on_delete=models.CASCADE,
        related_name='grades',
        null=True,
    		blank=True
    )

    tag = models.ForeignKey(
        GradeTag,
        on_delete=models.SET_NULL,
        related_name='grades',
        null=True,
        blank=True,
        help_text='Tag for organizing grades (default: untagged)'
    )

    # Grade Info
    name = models.CharField(max_length=20, help_text='Grade name (e.g., A, B+, C)')
    abbreviation = models.CharField(
        max_length=20,
        blank=True,
        default=''
    )
    points = models.IntegerField(
        validators=[MinValueValidator(0)],
        null=True,
    		blank=True,
        help_text='Points for this grade'
    )
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'grades'
        ordering = ['-points']  # Highest points first
        unique_together = ['curriculum', 'name']
    
    def __str__(self):
        return f"{self.name} ({self.points} points)"
    
    def save(self, *args, **kwargs):
        # Use name as abbreviation if not provided
        if not self.abbreviation:
            self.abbreviation = self.name
        super().save(*args, **kwargs)


class GradingPreset(models.Model):
    """
    Grading presets for specific subjects/levels.
    Example: "CLASS 8" preset with 5 subjects (English, Kiswahili, Math, Science, Social)
    """
    STATUS_CHOICES = [
        ('complete', 'Complete'),
        ('incomplete', 'Incomplete'),
    ]

    curriculum = models.ForeignKey(
        Curriculum,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='grading_presets'
    )

    grade_tag = models.ForeignKey(
        GradeTag,
        on_delete=models.SET_NULL,
        related_name='grading_presets',
        null=True,
        blank=True,
        help_text='Grade tag to use for this preset (filters available grades)'
    )

    # Preset Info
    name = models.CharField(max_length=200, help_text='Preset name (e.g., CLASS 8)')
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='incomplete'
    )
    
    # Mean Grade Configuration
    best_pick_count = models.IntegerField(
        default=5,
        validators=[MinValueValidator(1)],
        help_text='Number of best subjects to use for mean grade (e.g., best 5 of 5)'
    )
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'grading_presets'
        ordering = ['name']
    
    def __str__(self):
        return f"{self.curriculum.name} - {self.name}"


class GradingPresetSubject(models.Model):
    """
    Subjects included in a grading preset with priority.
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('in_progress', 'In Progress'),
        ('complete', 'Complete'),
    ]

    grading_preset = models.ForeignKey(
        GradingPreset,
        on_delete=models.CASCADE,
        related_name='preset_subjects'
    )
    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        help_text='Null for Overall grading entry'
    )
    priority = models.IntegerField(
        default=1,
        help_text='Priority for mean grade calculation'
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )
    is_overall = models.BooleanField(
        default=False,
        help_text='True for Overall grading entry (mean score grading)'
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'grading_preset_subjects'
        ordering = ['is_overall', 'priority']  # Overall always at the bottom

    def __str__(self):
        if self.is_overall:
            return f"{self.grading_preset.name} - Overall"
        return f"{self.grading_preset.name} - {self.subject.name if self.subject else 'Unknown'}"


class GradingCriteria(models.Model):
    """
    Mean grade criteria for grading presets.
    Defines which subjects are considered and how many best picks to use.
    Example: Best 3 of (English, Kiswahili, Math) with priority 1
    """
    PRIORITY_CHOICES = [
        (1, 'Priority 1'),
        (2, 'Priority 2'),
        (3, 'Priority 3'),
        (4, 'Priority 4'),
        (5, 'Priority 5'),
        (6, 'Priority 6'),
    ]

    grading_preset = models.ForeignKey(
        GradingPreset,
        on_delete=models.CASCADE,
        related_name='grading_criteria'
    )
    priority = models.IntegerField(
        choices=PRIORITY_CHOICES,
        default=1,
        help_text='Priority for mean grade calculation'
    )
    best_pick = models.IntegerField(
        default=1,
        validators=[MinValueValidator(1)],
        help_text='Number of best subjects to pick from considered subjects'
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'grading_criteria'
        ordering = ['grading_preset', 'priority']

    def __str__(self):
        return f"{self.grading_preset.name} - Priority {self.priority} (Best {self.best_pick})"


class GradingCriteriaSubject(models.Model):
    """
    Subjects considered in a grading criteria.
    """
    grading_criteria = models.ForeignKey(
        GradingCriteria,
        on_delete=models.CASCADE,
        related_name='considered_subjects'
    )
    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'grading_criteria_subjects'
        unique_together = ['grading_criteria', 'subject']

    def __str__(self):
        return f"{self.grading_criteria} - {self.subject.name}"


class AssessmentType(models.Model):
    """
    Types of assessments (e.g., Midterm Exam, End Term Exam, CAT 1).
    """
    curriculum = models.ForeignKey(
        Curriculum,
        on_delete=models.CASCADE,
        null=True,
    		blank=True,
        related_name='assessment_types'
    )
    
    # Assessment Type Info
    name = models.CharField(max_length=200)
    abbreviation = models.CharField(
        max_length=50,
        blank=True,
        default=''
    )
    is_featured = models.BooleanField(
        default=False,
        help_text='Show this assessment type prominently'
    )
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'assessment_types'
        ordering = ['name']
        unique_together = ['curriculum', 'abbreviation']
    
    def __str__(self):
        return f"{self.name} ({self.abbreviation})"
    
    def save(self, *args, **kwargs):
            # Auto-generate abbreviation if not provided
            if not self.abbreviation:
                # Take first letters or first 10 chars
                words = self.name.split()
                if len(words) > 1:
                    self.abbreviation = ''.join([w[0] for w in words if w]).upper()[:10]
                else:
                    self.abbreviation = self.name[:10].upper()
            super().save(*args, **kwargs)
            
class SubjectGrading(models.Model):
    """
    Grading ranges for a subject in a grading preset.
    Example: English in CLASS 8 preset has grades A (79.50-100), B+ (69.50-79.40), etc.
    """
    grading_preset = models.ForeignKey(
        GradingPreset,
        on_delete=models.CASCADE,
        related_name='subject_gradings'
    )
    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE,
        related_name='subject_gradings'
    )
    
    # Grading ranges
    min_score = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        help_text='Minimum score for this grade'
    )
    max_score = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        help_text='Maximum score for this grade'
    )
    grade = models.CharField(
        max_length=10,
        help_text='Grade letter (A, B+, C, etc.)'
    )
    remarks = models.CharField(
        max_length=100,
        help_text='Remarks for this grade (EXCELLENT, GOOD, etc.)'
    )
    
    # Status
    is_complete = models.BooleanField(default=False)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'subject_gradings'
        ordering = ['grading_preset', 'subject', '-min_score']
        unique_together = ['grading_preset', 'subject', 'grade']
    
    def __str__(self):
        return f"{self.subject.name} - {self.grade} ({self.min_score}-{self.max_score})"


class OverallGrading(models.Model):
    """
    Overall grading for mean scores in a grading preset.
    This determines the mean grade based on the calculated mean score.
    Also stores Class Teacher and Head Teacher remarks for each grade level.
    """
    grading_preset = models.ForeignKey(
        GradingPreset,
        on_delete=models.CASCADE,
        related_name='overall_gradings'
    )

    # Grading ranges (same as SubjectGrading)
    min_score = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        help_text='Minimum mean score for this grade'
    )
    max_score = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        help_text='Maximum mean score for this grade'
    )
    grade = models.CharField(
        max_length=10,
        help_text='Grade letter (A, B+, C, etc.)'
    )
    remarks = models.CharField(
        max_length=100,
        help_text='Remarks for this grade (EXCELLENT, GOOD, etc.)'
    )

    # Teacher Remarks - unique to OverallGrading
    class_teacher_remarks = models.TextField(
        blank=True,
        default='',
        help_text='Class teacher remarks for this grade level'
    )
    head_teacher_remarks = models.TextField(
        blank=True,
        default='',
        help_text='Head teacher/Principal remarks for this grade level'
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'overall_gradings'
        ordering = ['grading_preset', '-min_score']
        unique_together = ['grading_preset', 'grade']

    def __str__(self):
        return f"Overall - {self.grade} ({self.min_score}-{self.max_score})"


class StudentClassroom(models.Model):
    """
    Historical record of students' classroom assignments.
    This preserves academic year records - once a student is in a classroom,
    they remain in that classroom's records forever for that academic year.
    """
    student = models.ForeignKey(
        'students.Student',
        on_delete=models.CASCADE,
        related_name='classroom_history'
    )
    classroom = models.ForeignKey(
        'Class',
        on_delete=models.CASCADE,
        related_name='student_history'
    )
    academic_year = models.ForeignKey(
        'AcademicYear',
        on_delete=models.CASCADE,
        related_name='student_classrooms'
    )

    # When this assignment was made
    assigned_date = models.DateTimeField(auto_now_add=True)

    # Optional: track if this was a promotion, transfer, etc.
    assignment_type = models.CharField(
        max_length=20,
        choices=[
            ('initial', 'Initial Assignment'),
            ('promotion', 'Promotion'),
            ('transfer', 'Transfer'),
            ('cross_branch', 'Cross Branch Assignment'),
        ],
        default='initial'
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'student_classrooms'
        ordering = ['-assigned_date']
        # A student can be in multiple classrooms across years,
        # but typically only once per classroom per academic year
        unique_together = ['student', 'classroom', 'academic_year']

    def __str__(self):
        return f"{self.student.full_name} - {self.classroom.name} ({self.academic_year.name})"


class StudentSubject(models.Model):
    """
    Track which subjects each student is taking.
    Not all students in a classroom take the same subjects.
    """
    student = models.ForeignKey(
        'students.Student',
        on_delete=models.CASCADE,
        related_name='subjects'
    )
    subject = models.ForeignKey(
        'Subject',
        on_delete=models.CASCADE,
        related_name='students'
    )
    classroom = models.ForeignKey(
        'Class',
        on_delete=models.CASCADE,
        related_name='student_subjects',
        help_text='The classroom context for this subject assignment'
    )

    # When this subject was assigned
    assigned_date = models.DateTimeField(auto_now_add=True)

    # Optional: track if this is compulsory or elective
    is_compulsory = models.BooleanField(
        default=False,
        help_text='Is this subject compulsory for this student?'
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'student_subjects'
        ordering = ['student', 'subject']
        # A student can only have a subject once per classroom
        unique_together = ['student', 'subject', 'classroom']

    def __str__(self):
        return f"{self.student.full_name} - {self.subject.name} ({self.classroom.name})"


class Assessment(models.Model):
    """
    Main Assessment model for tracking student assessments/exams.
    """
    GRADING_OPTION_CHOICES = [
        ('mean_scores', 'Use Mean Scores'),
        ('mean_points', 'Use Mean Points'),
    ]

    CATEGORY_CHOICES = [
        ('submission', 'Submission'),
        ('combined', 'Combined'),
    ]

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('complete', 'Complete'),
    ]

    # Basic Info
    academic_year = models.ForeignKey(
        AcademicYear,
        on_delete=models.CASCADE,
        related_name='assessments'
    )
    term = models.ForeignKey(
        Term,
        on_delete=models.CASCADE,
        related_name='assessments'
    )
    curriculum_level = models.ForeignKey(
        CurriculumLevel,
        on_delete=models.CASCADE,
        related_name='assessments'
    )
    assessment_type = models.ForeignKey(
        AssessmentType,
        on_delete=models.CASCADE,
        related_name='assessments'
    )
    grading_preset = models.ForeignKey(
        GradingPreset,
        on_delete=models.CASCADE,
        related_name='assessments'
    )

    # Grading Configuration
    grading_option = models.CharField(
        max_length=20,
        choices=GRADING_OPTION_CHOICES,
        default='mean_scores'
    )
    decimal_points = models.IntegerField(
        default=2,
        validators=[MinValueValidator(0), MaxValueValidator(4)],
        help_text='Number of decimal points (0-4)'
    )

    # Assessment Period
    start_date = models.DateField()
    end_date = models.DateField()

    # Options
    show_ranking = models.BooleanField(default=False)
    is_combined = models.BooleanField(
        default=False,
        help_text='Is this a combined assessment?'
    )

    # Report Configuration Options
    hide_parent_remarks = models.BooleanField(
        default=False,
        help_text='Hide parent/guardian remarks section on student report'
    )
    hide_paper_results = models.BooleanField(
        default=False,
        help_text='Hide paper results column on student report'
    )
    hide_previous_assessment = models.BooleanField(
        default=False,
        help_text='Hide previous assessment row on student report'
    )

    # Status
    category = models.CharField(
        max_length=20,
        choices=CATEGORY_CHOICES,
        default='submission'
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )
    is_closed = models.BooleanField(default=False)
    close_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text='Scheduled date and time to automatically close the assessment'
    )
    open_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text='Scheduled date and time to automatically open the assessment'
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'assessments'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.assessment_type.name} - {self.term.name} {self.academic_year.name}"

    @property
    def mean_grade(self):
        """Calculate mean grade for the assessment."""
        # TODO: Implement mean grade calculation
        return "N/A"

    def check_and_process_scheduled_status(self):
        """
        Check if this assessment has a scheduled close/open time that has passed
        and process it accordingly. Returns True if status was changed.
        """
        from django.utils import timezone
        now = timezone.now()
        changed = False

        # Check for scheduled close
        if self.close_at and self.close_at <= now and not self.is_closed:
            self.is_closed = True
            self.close_at = None
            changed = True

        # Check for scheduled open
        if self.open_at and self.open_at <= now and self.is_closed:
            self.is_closed = False
            self.open_at = None
            changed = True

        if changed:
            self.save(update_fields=['is_closed', 'close_at', 'open_at', 'updated_at'])

        return changed

    @classmethod
    def process_all_scheduled(cls):
        """
        Process all assessments with scheduled close/open times that have passed.
        Returns the count of assessments that were updated.
        """
        from django.utils import timezone
        now = timezone.now()
        updated_count = 0

        # Process scheduled closes
        assessments_to_close = cls.objects.filter(
            close_at__lte=now,
            is_closed=False
        )
        for assessment in assessments_to_close:
            assessment.is_closed = True
            assessment.close_at = None
            assessment.save(update_fields=['is_closed', 'close_at', 'updated_at'])
            updated_count += 1

        # Process scheduled opens
        assessments_to_open = cls.objects.filter(
            open_at__lte=now,
            is_closed=True
        )
        for assessment in assessments_to_open:
            assessment.is_closed = False
            assessment.open_at = None
            assessment.save(update_fields=['is_closed', 'open_at', 'updated_at'])
            updated_count += 1

        return updated_count


class AssessmentPaper(models.Model):
    """
    Represents a paper/component for a subject in an assessment.
    e.g., Mathematics Paper 1, Mathematics Paper 2
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('complete', 'Complete'),
    ]

    assessment = models.ForeignKey(
        Assessment,
        on_delete=models.CASCADE,
        related_name='papers'
    )
    subject = models.ForeignKey(
        'Subject',
        on_delete=models.CASCADE,
        related_name='assessment_papers'
    )
    paper_name = models.CharField(
        max_length=100,
        help_text='e.g., English Paper 1'
    )
    paper_number = models.IntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(4)],
        help_text='Paper number (1-4)'
    )
    code = models.CharField(
        max_length=20,
        help_text='e.g., 101P1',
        blank=True
    )
    abbreviation = models.CharField(
        max_length=20,
        help_text='e.g., ENG1'
    )
    max_score = models.IntegerField(
        validators=[MinValueValidator(1)],
        help_text='Maximum score for this paper'
    )
    percentage_score = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        help_text='Percentage contribution (leave empty for auto-calculation)'
    )
    percentage_manual = models.BooleanField(
        default=False,
        help_text='True if percentage was manually set (not auto-calculated)'
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'assessment_papers'
        ordering = ['subject', 'paper_number']
        unique_together = ['assessment', 'subject', 'paper_number']

    def __str__(self):
        return f"{self.paper_name} - {self.assessment}"

    def save(self, *args, **kwargs):
        # Auto-generate code if not provided
        if not self.code:
            self.code = f"{self.subject.code}P{self.paper_number}"

        # Check if this is a new record
        is_new = self.pk is None

        # Auto-calculate percentage_score if not manually set
        if not self.percentage_manual:
            self._calculate_percentage_score()

        super().save(*args, **kwargs)

        # After saving, recalculate percentages for all AUTO papers of this subject
        # (in case this is a new paper or max_score changed)
        self._recalculate_subject_percentages()

    def _calculate_percentage_score(self):
        """
        Calculate percentage contribution for this paper based on max_score ratio.
        Example: PP1 (max: 30) + PP2 (max: 30) + PP3 (max: 40) = Total 100
                 PP1 -> (30/100) * 100 = 30%
                 PP2 -> (30/100) * 100 = 30%
                 PP3 -> (40/100) * 100 = 40%
        """
        # Get all papers for this subject in this assessment (excluding self if updating)
        other_papers = AssessmentPaper.objects.filter(
            assessment=self.assessment,
            subject=self.subject
        ).exclude(id=self.id)

        # Calculate total max_score (including this paper)
        total_max_score = sum(p.max_score for p in other_papers) + self.max_score

        if total_max_score > 0:
            # Calculate percentage based on max_score ratio
            self.percentage_score = (float(self.max_score) / float(total_max_score)) * 100
        else:
            self.percentage_score = 100

    def _recalculate_subject_percentages(self):
        """
        Recalculate percentages for all papers in this subject.

        Logic:
        1. If there are manual percentages set, subtract them from 100%
        2. Distribute the remaining percentage among non-manual papers based on max_score ratio
        3. This ensures total always adds up to 100%

        Example:
        - PP1 has manual 60%, PP2 is auto
        - PP2 gets remaining 40%

        Example with max_score ratio:
        - PP1 (max=30) manual 60%, PP2 (max=20) auto, PP3 (max=50) auto
        - Remaining = 100 - 60 = 40%
        - PP2: (20/(20+50)) * 40 = 11.43%
        - PP3: (50/(20+50)) * 40 = 28.57%
        """
        # Get ALL papers for this subject
        all_papers = list(AssessmentPaper.objects.filter(
            assessment=self.assessment,
            subject=self.subject
        ))

        if not all_papers:
            return

        # Separate manual and auto papers
        manual_papers = [p for p in all_papers if p.percentage_manual]
        auto_papers = [p for p in all_papers if not p.percentage_manual]

        # Calculate total manual percentage used
        manual_percentage_used = sum(float(p.percentage_score or 0) for p in manual_papers)

        # Calculate remaining percentage for auto papers
        remaining_percentage = 100 - manual_percentage_used

        # If remaining is negative or zero, no auto papers should have percentage
        if remaining_percentage <= 0:
            for paper in auto_papers:
                AssessmentPaper.objects.filter(id=paper.id).update(
                    percentage_score=0
                )
            return

        # If no auto papers, nothing to distribute
        if not auto_papers:
            return

        # Calculate total max_score from auto papers only
        auto_total_max_score = sum(float(p.max_score) for p in auto_papers)

        if auto_total_max_score == 0:
            # Distribute equally if no max_score
            equal_share = remaining_percentage / len(auto_papers)
            for paper in auto_papers:
                AssessmentPaper.objects.filter(id=paper.id).update(
                    percentage_score=round(equal_share, 2)
                )
            return

        # Distribute remaining percentage based on max_score ratio
        for paper in auto_papers:
            new_percentage = (float(paper.max_score) / auto_total_max_score) * remaining_percentage
            AssessmentPaper.objects.filter(id=paper.id).update(
                percentage_score=round(new_percentage, 2)
            )


class AssessmentStudent(models.Model):
    """
    Enrollment of students in assessments.
    Tracks which students are enrolled in which assessments.
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('complete', 'Complete'),
    ]

    assessment = models.ForeignKey(
        Assessment,
        on_delete=models.CASCADE,
        related_name='enrolled_students'
    )
    student = models.ForeignKey(
        'students.Student',
        on_delete=models.CASCADE,
        related_name='assessment_enrollments'
    )
    classroom = models.ForeignKey(
        'Class',
        on_delete=models.SET_NULL,
        null=True,
        related_name='assessment_enrollments',
        help_text='Classroom student was in when enrolled'
    )
    
    # Results tracking
    mean_score = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        help_text='Calculated mean score'
    )
    mean_grade = models.CharField(
        max_length=10,
        blank=True,
        default='',
        help_text='Calculated mean grade'
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending',
        help_text='Complete when all subjects graded'
    )

    # Ranking
    overall_rank = models.IntegerField(
        null=True,
        blank=True,
        help_text='Rank among all students in the assessment'
    )
    stream_rank = models.IntegerField(
        null=True,
        blank=True,
        help_text='Rank among students in same stream/classroom'
    )

    # Metadata
    enrolled_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'assessment_students'
        ordering = ['student__first_name', 'student__last_name']
        unique_together = ['assessment', 'student']
    
    def __str__(self):
        return f"{self.student} - {self.assessment}"
    
    @property
    def subject_count(self):
        """Get count of subjects student is enrolled in."""
        # Get student's actual subject selections
        return StudentSubject.objects.filter(
            student=self.student,
            classroom=self.classroom
        ).count() if self.classroom else 0


class AssessmentClassroom(models.Model):
    """
    Track which classrooms are enrolled in an assessment.
    Created automatically when students from a classroom are enrolled.
    Deleted automatically when the last student from that classroom is removed.
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('partial', 'Partial'),
        ('complete', 'Complete'),
    ]

    assessment = models.ForeignKey(
        Assessment,
        on_delete=models.CASCADE,
        related_name='enrolled_classrooms'
    )
    classroom = models.ForeignKey(
        'Class',
        on_delete=models.CASCADE,
        related_name='assessment_classroom_records'
    )

    # Statistics (calculated from enrolled students)
    total_enrolled = models.IntegerField(
        default=0,
        help_text='Total students enrolled from this classroom'
    )
    completed_count = models.IntegerField(
        default=0,
        help_text='Students with complete results'
    )
    pending_count = models.IntegerField(
        default=0,
        help_text='Students with pending results'
    )
    mean_score = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        help_text='Classroom mean score'
    )
    mean_grade = models.CharField(
        max_length=10,
        blank=True,
        default='',
        help_text='Classroom mean grade'
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending',
        help_text='Overall status based on student results'
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'assessment_classrooms'
        ordering = ['classroom__name']
        unique_together = ['assessment', 'classroom']

    def __str__(self):
        return f"{self.classroom.name} - {self.assessment}"

    def update_statistics(self):
        """Recalculate statistics based on enrolled students."""
        from django.db.models import Avg, Count, Q

        students = AssessmentStudent.objects.filter(
            assessment=self.assessment,
            classroom=self.classroom
        )

        self.total_enrolled = students.count()
        self.completed_count = students.filter(status='complete').count()
        self.pending_count = students.filter(status='pending').count()

        # Calculate mean score from completed students
        completed_students = students.filter(status='complete', mean_score__isnull=False)
        if completed_students.exists():
            avg_score = completed_students.aggregate(avg=Avg('mean_score'))['avg']
            self.mean_score = avg_score
            # Get grade from OverallGrading using the grading preset
            self.mean_grade = self._calculate_grade_from_overall(float(avg_score))
        else:
            self.mean_score = None
            self.mean_grade = ''

        # Determine status
        if self.completed_count == self.total_enrolled and self.total_enrolled > 0:
            self.status = 'complete'
        elif self.completed_count > 0:
            self.status = 'partial'
        else:
            self.status = 'pending'

        self.save()

    def _calculate_grade_from_overall(self, score):
        """Calculate grade from score using OverallGrading."""
        # Use OverallGrading from the assessment's grading preset
        if self.assessment and self.assessment.grading_preset:
            overall_grading = OverallGrading.objects.filter(
                grading_preset=self.assessment.grading_preset,
                min_score__lte=score,
                max_score__gte=score
            ).first()
            if overall_grading:
                return overall_grading.grade
        return '-'


class AssessmentResult(models.Model):
    """
    Individual student subject results for an assessment.
    Tracks grades entered by teachers for each student-subject combination.
    One result per paper per student.
    """
    STATUS_CHOICES = [
        ('present', 'Present'),
        ('absent', 'Absent'),
        ('irregularity', 'Irregularity'),
        ('retake', 'Retake'),
    ]

    assessment_student = models.ForeignKey(
        AssessmentStudent,
        on_delete=models.CASCADE,
        related_name='results'
    )
    assessment_paper = models.ForeignKey(
        AssessmentPaper,
        on_delete=models.CASCADE,
        related_name='results',
        help_text='The specific paper this result is for'
    )

    # Score/Grade
    score = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        help_text='Score achieved out of paper max_marks'
    )
    grade = models.CharField(
        max_length=10,
        blank=True,
        default='',
        help_text='Calculated grade from grading preset'
    )
    points = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
        help_text='Grade points from grading preset'
    )

    # Student status
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='present',
        help_text='Student attendance/exam status'
    )

    # Teacher who submitted
    submitted_by = models.ForeignKey(
        'employees.Employee',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='submitted_results',
        help_text='Teacher who entered this result'
    )

    # Remarks
    remarks = models.TextField(
        blank=True,
        default='',
        help_text='Teacher remarks/comments'
    )

    # Metadata
    submitted_at = models.DateTimeField(
        auto_now_add=True
    )
    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        db_table = 'assessment_results'
        ordering = ['assessment_student', 'assessment_paper']
        unique_together = ['assessment_student', 'assessment_paper']

    def __str__(self):
        paper_code = self.assessment_paper.paper_code if self.assessment_paper else 'N/A'
        return f"{self.assessment_student.student} - {paper_code}: {self.score}"

    def save(self, *args, **kwargs):
        # Calculate grade, points, and remarks from score using grading preset
        if self.score is not None and self.status in ['present', 'retake']:
            # Present and Retake: Calculate grade normally based on score
            self.grade, self.points, calculated_remarks = self._calculate_grade_and_points()
            # Only override remarks if they're empty (preserve teacher's manual remarks)
            if not self.remarks:
                self.remarks = calculated_remarks
        elif self.status in ['absent', 'irregularity']:
            # Absent/Irregularity: Use the lowest grade range (0-0.4%) which should be XY
            self.grade, self.points, calculated_remarks = self._get_absent_irregularity_grade()
            if not self.remarks:
                self.remarks = calculated_remarks
        super().save(*args, **kwargs)

    def _calculate_grade_and_points(self):
        """
        Calculate grade and points using SubjectGrading configuration.

        Process:
        1. Get all papers for this subject in this assessment
        2. Sum total score and max scores across all papers
        3. Calculate percentage: (total_score / total_max) * 100
        4. Match percentage against SubjectGrading ranges
        5. Get points from Grade model matching the grade name

        Returns tuple of (grade, points, remarks).
        """
        try:
            # Get the assessment and grading preset
            assessment = self.assessment_student.assessment
            grading_preset = assessment.grading_preset
            subject = self.assessment_paper.subject

            # Calculate grade based ONLY on this specific paper (not combined with other papers)
            # The combination will happen later when generating final reports

            # Calculate percentage for THIS paper only
            total_score = float(self.score)
            total_max = self.assessment_paper.max_score

            if total_max == 0:
                return ('-', None, '')

            percentage = (total_score / total_max) * 100

            # Get ALL SubjectGrading records for this subject, ordered by min_score descending
            subject_gradings = SubjectGrading.objects.filter(
                grading_preset=grading_preset,
                subject=subject
            ).order_by('-min_score')

            if not subject_gradings.exists():
                # No grading configuration
                return ('-', None, '')

            # Find matching grade based on percentage
            matched_grading = None
            for sg in subject_gradings:
                min_score = float(sg.min_score)
                max_score = float(sg.max_score)
                if min_score <= percentage <= max_score:
                    matched_grading = sg
                    break

            if not matched_grading:
                # No match found
                return ('-', None, '')

            # Get points from Grade model
            grade_obj = Grade.objects.filter(
                curriculum=grading_preset.curriculum,
                name=matched_grading.grade
            ).first()

            points = float(grade_obj.points) if grade_obj and grade_obj.points else None

            return (matched_grading.grade, points, matched_grading.remarks)

        except Exception as e:
            # Log error and return defaults
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error calculating grade for result {self.id}: {e}")
            return ('-', None, '')

    def _get_absent_irregularity_grade(self):
        """
        Get grade for Absent/Irregularity statuses.

        - Absent: Grade is 'X' with 0 points
        - Irregularity: Grade is 'Y' with 0 points

        Returns tuple of (grade, points, remarks).
        """
        try:
            # Determine grade based on status
            if self.status == 'absent':
                grade = 'X'
            elif self.status == 'irregularity':
                grade = 'Y'
            else:
                grade = 'XY'  # fallback

            # Return the grade, 0 points, and status as remarks
            return (grade, 0, self.status.title())

        except Exception as e:
            # Log error and return defaults
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error getting absent/irregularity grade for result {self.id}: {e}")
            return ('XY', 0, self.status.title())


class AssessmentCombination(models.Model):
    """
    Links source assessments to a combined assessment with percentage contributions.
    Used to combine multiple assessments (e.g., CAT1, CAT2, CAT3) into one combined result.
    """
    combined_assessment = models.ForeignKey(
        Assessment,
        on_delete=models.CASCADE,
        related_name='combination_items',
        help_text='The combined assessment this belongs to'
    )
    source_assessment = models.ForeignKey(
        Assessment,
        on_delete=models.CASCADE,
        related_name='used_in_combinations',
        help_text='The source assessment being combined'
    )
    percentage_contribution = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
        help_text='Percentage contribution of this assessment to the combined result'
    )
    order = models.IntegerField(
        default=0,
        help_text='Display order of the assessment in the combination'
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'assessment_combinations'
        ordering = ['order', 'created_at']
        unique_together = ['combined_assessment', 'source_assessment']

    def __str__(self):
        return f"{self.source_assessment} -> {self.combined_assessment} ({self.percentage_contribution}%)"

    @classmethod
    def get_total_percentage(cls, combined_assessment):
        """Get total percentage contribution for a combined assessment."""
        from django.db.models import Sum
        result = cls.objects.filter(
            combined_assessment=combined_assessment
        ).aggregate(total=Sum('percentage_contribution'))
        return result['total'] or 0

    @classmethod
    def auto_adjust_percentages(cls, combined_assessment, new_percentage):
        """
        Auto-adjust existing percentages to accommodate a new assessment.
        Proportionally reduces existing percentages to make room for the new one.
        """
        existing_items = cls.objects.filter(combined_assessment=combined_assessment)
        current_total = cls.get_total_percentage(combined_assessment)

        if current_total + new_percentage > 100:
            # Need to reduce existing percentages proportionally
            reduction_needed = (current_total + new_percentage) - 100

            for item in existing_items:
                # Proportionally reduce each item's percentage
                proportion = float(item.percentage_contribution) / float(current_total)
                reduction = reduction_needed * proportion
                item.percentage_contribution = max(0, float(item.percentage_contribution) - reduction)
                item.save()

        return new_percentage