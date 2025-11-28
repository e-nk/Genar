from rest_framework import serializers
from .models import (
    AcademicYear, Class, Curriculum, CurriculumLevel, Subject, Grade, GradeTag,
    GradingPreset, GradingPresetSubject, GradingCriteria, GradingCriteriaSubject,
    AssessmentType, Assessment, AssessmentPaper, AssessmentStudent, AssessmentResult,
    Term, SubjectGrading, OverallGrading, Stream
)

class AcademicYearSerializer(serializers.ModelSerializer):
    """Serializer for academic years."""
    branch_name = serializers.CharField(source='branch.name', read_only=True, allow_null=True)
    curriculum_name = serializers.CharField(source='curriculum.name', read_only=True, allow_null=True)
    curriculum_code = serializers.CharField(source='curriculum.code', read_only=True, allow_null=True)
    # Use computed property for is_current based on dates
    is_current = serializers.BooleanField(source='computed_is_current', read_only=True)
    status = serializers.CharField(read_only=True)

    class Meta:
        model = AcademicYear
        fields = [
            'id', 'branch', 'branch_name', 'curriculum', 'curriculum_name',
            'curriculum_code', 'name', 'start_date', 'end_date', 'is_current',
            'status', 'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'is_current', 'status', 'is_active', 'created_at', 'updated_at']
        extra_kwargs = {
            'name': {'required': False, 'allow_blank': True, 'default': ''},
            'end_date': {'required': False, 'allow_null': True}
        }

    def create(self, validated_data):
        # Remove name and end_date if they're empty, let model's save() handle them
        validated_data.pop('name', None)
        validated_data.pop('end_date', None)
        # Remove is_current if provided - it's now computed
        validated_data.pop('is_current', None)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        # Remove is_current if provided - it's now computed
        validated_data.pop('is_current', None)
        return super().update(instance, validated_data)


class TermSerializer(serializers.ModelSerializer):
    """Serializer for terms/sessions."""
    academic_year_name = serializers.CharField(source='academic_year.name', read_only=True)
    abbreviation = serializers.CharField(read_only=True)
    # Use computed property for is_current based on dates
    is_current = serializers.BooleanField(source='computed_is_current', read_only=True)
    status = serializers.CharField(read_only=True)

    class Meta:
        model = Term
        fields = [
            'id', 'academic_year', 'academic_year_name', 'name', 'abbreviation',
            'term_number', 'start_date', 'end_date', 'is_current', 'status',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'is_current', 'status', 'is_active', 'created_at', 'updated_at']
        extra_kwargs = {
            'name': {'required': False, 'allow_blank': True},
            'abbreviation': {'required': False, 'allow_blank': True}
        }

    def create(self, validated_data):
        # Remove is_current if provided - it's now computed
        validated_data.pop('is_current', None)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        # Remove is_current if provided - it's now computed
        validated_data.pop('is_current', None)
        return super().update(instance, validated_data)


class StreamSerializer(serializers.ModelSerializer):
    """Serializer for streams."""
    branch_name = serializers.CharField(source='branch.name', read_only=True)

    class Meta:
        model = Stream
        fields = [
            'id', 'branch', 'branch_name', 'name', 'abbreviation',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'is_active', 'created_at', 'updated_at']


class ClassSerializer(serializers.ModelSerializer):
    """Serializer for classes/classrooms."""
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    academic_year_name = serializers.CharField(source='academic_year.name', read_only=True, allow_null=True)
    curriculum_name = serializers.CharField(source='curriculum.name', read_only=True, allow_null=True)
    level_name = serializers.CharField(source='curriculum_level.abbreviation', read_only=True, allow_null=True)
    stream_name = serializers.CharField(source='stream.name', read_only=True, allow_null=True)
    stream_abbreviation = serializers.CharField(source='stream.abbreviation', read_only=True, allow_null=True)
    teacher_name = serializers.SerializerMethodField()
    student_count = serializers.IntegerField(read_only=True)
    active_students_count = serializers.IntegerField(read_only=True)
    total_students_count = serializers.IntegerField(read_only=True)
    subjects_count = serializers.SerializerMethodField()

    class Meta:
        model = Class
        fields = [
            'id', 'branch', 'branch_name', 'academic_year', 'academic_year_name',
            'curriculum', 'curriculum_name', 'curriculum_level', 'level_name',
            'stream', 'stream_name', 'stream_abbreviation',
            'name', 'code', 'class_teacher', 'teacher_name',
            'subjects', 'subjects_count',
            'student_count', 'active_students_count', 'total_students_count',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'student_count', 'active_students_count', 'total_students_count', 'subjects_count',
            'is_active', 'created_at', 'updated_at'
        ]

    def get_teacher_name(self, obj):
        if obj.class_teacher:
            return f"{obj.class_teacher.first_name} {obj.class_teacher.last_name}"
        return None

    def get_subjects_count(self, obj):
        return obj.subjects.count()


class CurriculumLevelSerializer(serializers.ModelSerializer):
    """Serializer for curriculum levels."""
    
    class Meta:
        model = CurriculumLevel
        fields = [
            'id', 'curriculum', 'level_number', 'abbreviation',
            'name', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class SubjectSerializer(serializers.ModelSerializer):
    """Serializer for subjects."""

    class Meta:
        model = Subject
        fields = [
            'id', 'curriculum', 'name', 'abbreviation', 'code',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class GradeTagSerializer(serializers.ModelSerializer):
    """Serializer for grade tags."""
    grade_count = serializers.SerializerMethodField()

    class Meta:
        model = GradeTag
        fields = [
            'id', 'curriculum', 'name', 'grade_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_grade_count(self, obj):
        """Return count of grades with this tag."""
        return obj.grades.count()


class GradeSerializer(serializers.ModelSerializer):
    """Serializer for grades."""
    tag_name = serializers.CharField(source='tag.name', read_only=True, allow_null=True)

    class Meta:
        model = Grade
        fields = [
            'id', 'curriculum', 'tag', 'tag_name', 'name', 'abbreviation', 'points',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'tag_name', 'created_at', 'updated_at']


class GradingPresetSubjectSerializer(serializers.ModelSerializer):
    """Serializer for grading preset subjects."""
    subject_name = serializers.SerializerMethodField()
    subject_code = serializers.SerializerMethodField()
    subject_abbreviation = serializers.SerializerMethodField()
    has_grading = serializers.SerializerMethodField()

    class Meta:
        model = GradingPresetSubject
        fields = [
            'id', 'subject', 'subject_name', 'subject_code',
            'subject_abbreviation', 'priority', 'status', 'is_overall', 'has_grading'
        ]

    def get_subject_name(self, obj):
        """Return subject name or 'Overall' for overall grading."""
        if obj.is_overall:
            return 'Overall'
        return obj.subject.name if obj.subject else None

    def get_subject_code(self, obj):
        """Return subject code or 'ALL' for overall grading."""
        if obj.is_overall:
            return 'ALL'
        return obj.subject.code if obj.subject else None

    def get_subject_abbreviation(self, obj):
        """Return subject abbreviation or 'ALL' for overall grading."""
        if obj.is_overall:
            return 'ALL'
        return obj.subject.abbreviation if obj.subject else None

    def get_has_grading(self, obj):
        """Check if subject/overall has ALL grades assigned (complete status)."""
        from apps.academics.models import SubjectGrading, OverallGrading, Grade

        # Get all grades defined in the curriculum
        curriculum = obj.grading_preset.curriculum
        total_grades = Grade.objects.filter(curriculum=curriculum).count()

        if total_grades == 0:
            return False

        # For overall grading, check if all grades have OverallGrading entries
        if obj.is_overall:
            overall_grades_count = OverallGrading.objects.filter(
                grading_preset=obj.grading_preset
            ).count()
            return overall_grades_count >= total_grades

        if not obj.subject:
            return False

        # Check if subject has grading for ALL grades in the curriculum
        subject_grades_count = SubjectGrading.objects.filter(
            grading_preset=obj.grading_preset,
            subject=obj.subject
        ).count()
        return subject_grades_count >= total_grades


class GradingPresetSerializer(serializers.ModelSerializer):
    """Serializer for grading presets."""
    preset_subjects = serializers.SerializerMethodField()
    grading_criteria = serializers.SerializerMethodField()
    subject_count = serializers.SerializerMethodField()
    subjects_with_grading = serializers.SerializerMethodField()
    grade_tag_name = serializers.CharField(source='grade_tag.name', read_only=True)

    class Meta:
        model = GradingPreset
        fields = [
            'id', 'curriculum', 'name', 'status', 'best_pick_count',
            'grade_tag', 'grade_tag_name',
            'subject_count', 'subjects_with_grading', 'preset_subjects',
            'grading_criteria',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_preset_subjects(self, obj):
        """Return all preset subjects including overall."""
        subjects = obj.preset_subjects.all()
        return GradingPresetSubjectSerializer(subjects, many=True).data

    def get_subject_count(self, obj):
        """Return count of actual subjects (excluding overall)."""
        return obj.preset_subjects.filter(is_overall=False).count()

    def get_subjects_with_grading(self, obj):
        """Return count of subjects that have grading ranges defined (excluding overall)."""
        from apps.academics.models import SubjectGrading
        count = 0
        for ps in obj.preset_subjects.filter(is_overall=False):
            has_grading = SubjectGrading.objects.filter(
                grading_preset=obj,
                subject=ps.subject
            ).exists()
            if has_grading:
                count += 1
        return count

    def get_grading_criteria(self, obj):
        """Return grading criteria with considered subjects."""
        from apps.academics.serializers import GradingCriteriaSerializer
        criteria = obj.grading_criteria.all()
        return GradingCriteriaSerializer(criteria, many=True).data


class GradingCriteriaSubjectSerializer(serializers.ModelSerializer):
    """Serializer for grading criteria subjects."""
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    subject_code = serializers.CharField(source='subject.code', read_only=True)
    subject_abbreviation = serializers.CharField(source='subject.abbreviation', read_only=True)

    class Meta:
        model = GradingCriteriaSubject
        fields = [
            'id', 'subject', 'subject_name', 'subject_code', 'subject_abbreviation'
        ]


class GradingCriteriaSerializer(serializers.ModelSerializer):
    """Serializer for grading criteria."""
    # For reading: return array of subject objects with details
    considered_subjects_details = GradingCriteriaSubjectSerializer(
        source='considered_subjects',
        many=True,
        read_only=True
    )
    # For writing: accept array of subject IDs
    considered_subjects = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False
    )

    class Meta:
        model = GradingCriteria
        fields = [
            'id', 'grading_preset', 'priority', 'best_pick',
            'considered_subjects', 'considered_subjects_details',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def to_representation(self, instance):
        """Custom representation to return considered_subjects as array of IDs and names."""
        data = super().to_representation(instance)
        details = data.get('considered_subjects_details', [])

        # Get subject IDs
        subject_ids = [cs['subject'] for cs in details]
        # Get subject names
        subject_names = [cs['subject_name'] for cs in details]

        # Replace considered_subjects with the IDs array
        data['considered_subjects'] = subject_ids
        # Add subject names array
        data['considered_subject_names'] = subject_names
        # Remove the details field as we've processed it
        data.pop('considered_subjects_details', None)
        return data

    def create(self, validated_data):
        considered_subject_ids = validated_data.pop('considered_subjects', [])
        criteria = GradingCriteria.objects.create(**validated_data)

        # Add considered subjects
        for subject_id in considered_subject_ids:
            GradingCriteriaSubject.objects.create(
                grading_criteria=criteria,
                subject_id=subject_id
            )

        return criteria

    def update(self, instance, validated_data):
        considered_subject_ids = validated_data.pop('considered_subjects', None)

        # Update basic fields
        instance.priority = validated_data.get('priority', instance.priority)
        instance.best_pick = validated_data.get('best_pick', instance.best_pick)
        instance.save()

        # Update considered subjects if provided
        if considered_subject_ids is not None:
            # Remove all existing subjects
            instance.considered_subjects.all().delete()

            # Add new subjects
            for subject_id in considered_subject_ids:
                GradingCriteriaSubject.objects.create(
                    grading_criteria=instance,
                    subject_id=subject_id
                )

        return instance


class SubjectGradingSerializer(serializers.ModelSerializer):
    """Serializer for subject grading ranges."""
    subject_name = serializers.CharField(source='subject.name', read_only=True)

    class Meta:
        model = SubjectGrading
        fields = [
            'id', 'grading_preset', 'subject', 'subject_name',
            'min_score', 'max_score', 'grade',
            'remarks', 'is_complete', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class OverallGradingSerializer(serializers.ModelSerializer):
    """Serializer for overall grading (mean score grading)."""

    class Meta:
        model = OverallGrading
        fields = [
            'id', 'grading_preset', 'min_score', 'max_score', 'grade',
            'remarks', 'class_teacher_remarks', 'head_teacher_remarks',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class AssessmentTypeSerializer(serializers.ModelSerializer):
    """Serializer for assessment types."""

    class Meta:
        model = AssessmentType
        fields = [
            'id', 'curriculum', 'name', 'abbreviation', 'is_featured',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class AssessmentSerializer(serializers.ModelSerializer):
    """Serializer for assessments."""
    academic_year_name = serializers.CharField(source='academic_year.name', read_only=True)
    term_name = serializers.CharField(source='term.name', read_only=True)
    level_name = serializers.CharField(source='curriculum_level.abbreviation', read_only=True)
    assessment_type_name = serializers.CharField(source='assessment_type.name', read_only=True)
    grading_preset_name = serializers.CharField(source='grading_preset.name', read_only=True)
    mean_grade = serializers.ReadOnlyField()

    class Meta:
        model = Assessment
        fields = [
            'id', 'academic_year', 'academic_year_name', 'term', 'term_name',
            'curriculum_level', 'level_name', 'assessment_type', 'assessment_type_name',
            'grading_preset', 'grading_preset_name', 'grading_option', 'decimal_points',
            'start_date', 'end_date', 'show_ranking', 'is_combined', 'category',
            'status', 'is_closed', 'close_at', 'open_at', 'mean_grade', 'created_at', 'updated_at',
            # Report configuration options
            'hide_parent_remarks', 'hide_paper_results', 'hide_previous_assessment'
        ]
        read_only_fields = ['id', 'mean_grade', 'created_at', 'updated_at']


class CurriculumSerializer(serializers.ModelSerializer):
    """Serializer for curricula."""
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    levels_count = serializers.SerializerMethodField()
    subjects_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Curriculum
        fields = [
            'id', 'branch', 'branch_name', 'name', 'code',
            'session_name', 'level_name', 'level_starts_from',
            'level_ends_at', 'is_active', 'levels_count',
            'subjects_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'is_active', 'created_at', 'updated_at']

    def get_levels_count(self, obj):
        return obj.levels.count()

    def get_subjects_count(self, obj):
        return obj.subjects.count()


class CurriculumDetailSerializer(serializers.ModelSerializer):
    """Detailed serializer for curriculum with all related data."""
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    levels = CurriculumLevelSerializer(many=True, read_only=True)
    subjects = SubjectSerializer(many=True, read_only=True)
    grades = GradeSerializer(many=True, read_only=True)
    grade_tags = GradeTagSerializer(many=True, read_only=True)
    grading_presets = GradingPresetSerializer(many=True, read_only=True)
    assessment_types = AssessmentTypeSerializer(many=True, read_only=True)

    class Meta:
        model = Curriculum
        fields = [
            'id', 'branch', 'branch_name', 'name', 'code',
            'session_name', 'level_name', 'level_starts_from',
            'level_ends_at', 'is_active', 'levels', 'subjects',
            'grades', 'grade_tags', 'grading_presets', 'assessment_types',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'is_active', 'created_at', 'updated_at']
        

class ClassroomSerializer(serializers.ModelSerializer):
    """Serializer for classrooms."""
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    academic_year_name = serializers.CharField(source='academic_year.name', read_only=True, allow_null=True)
    curriculum_name = serializers.CharField(source='curriculum.name', read_only=True, allow_null=True)
    curriculum_code = serializers.CharField(source='curriculum.code', read_only=True, allow_null=True)
    level_name = serializers.CharField(source='curriculum_level.name', read_only=True, allow_null=True)
    level_abbreviation = serializers.CharField(source='curriculum_level.abbreviation', read_only=True, allow_null=True)
    stream_name = serializers.CharField(source='stream.name', read_only=True, allow_null=True)
    stream_abbreviation = serializers.CharField(source='stream.abbreviation', read_only=True, allow_null=True)
    teacher_name = serializers.SerializerMethodField()
    active_students_count = serializers.IntegerField(read_only=True)
    total_students_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Class
        fields = [
            'id', 'branch', 'branch_name', 'academic_year', 'academic_year_name',
            'curriculum', 'curriculum_name', 'curriculum_code',
            'curriculum_level', 'level_name', 'level_abbreviation',
            'stream', 'stream_name', 'stream_abbreviation',
            'name', 'code', 'class_teacher', 'teacher_name',
            'active_students_count', 'total_students_count',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'name', 'code', 'active_students_count', 'total_students_count',
            'is_active', 'created_at', 'updated_at'
        ]
        extra_kwargs = {
            'name': {'required': False, 'allow_blank': True},
            'code': {'required': False, 'allow_blank': True}
        }

    def get_teacher_name(self, obj):
        if obj.class_teacher:
            return f"{obj.class_teacher.first_name} {obj.class_teacher.last_name}"
        return None
class AssessmentPaperSerializer(serializers.ModelSerializer):
    """Serializer for assessment papers."""
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    subject_code = serializers.CharField(source='subject.code', read_only=True)
    subject_abbreviation = serializers.CharField(source='subject.abbreviation', read_only=True)

    class Meta:
        model = AssessmentPaper
        fields = [
            'id', 'assessment', 'subject', 'subject_name', 'subject_code',
            'subject_abbreviation', 'paper_name', 'paper_number', 'code',
            'abbreviation', 'max_score', 'percentage_score', 'percentage_manual',
            'status', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'code', 'percentage_manual', 'created_at', 'updated_at']

    def create(self, validated_data):
        """Create a paper and set percentage_manual based on whether percentage_score was provided."""
        # If percentage_score is provided by user, mark it as manual
        # percentage_manual is read-only, so we set it directly
        if 'percentage_score' in validated_data and validated_data['percentage_score'] is not None:
            validated_data['percentage_manual'] = True
        else:
            validated_data['percentage_manual'] = False
        return super().create(validated_data)

    def update(self, instance, validated_data):
        """Update a paper and handle percentage_manual flag."""
        # If percentage_score is explicitly provided, mark as manual
        # percentage_manual is read-only in the API, but we set it internally
        if 'percentage_score' in validated_data:
            if validated_data['percentage_score'] is not None:
                validated_data['percentage_manual'] = True
            else:
                # If percentage_score is set to None, switch back to auto mode
                validated_data['percentage_manual'] = False
        return super().update(instance, validated_data)


class AssessmentStudentSerializer(serializers.ModelSerializer):
    """Serializer for assessment student enrollment."""
    student_name = serializers.SerializerMethodField()
    student_admission_number = serializers.CharField(source='student.admission_number', read_only=True)
    classroom_name = serializers.SerializerMethodField()
    subject_count = serializers.SerializerMethodField()
    
    class Meta:
        model = AssessmentStudent
        fields = [
            'id', 'assessment', 'student', 'student_name', 'student_admission_number',
            'classroom', 'classroom_name', 'subject_count', 'mean_score', 'mean_grade',
            'status', 'enrolled_at', 'updated_at'
        ]
        read_only_fields = ['id', 'enrolled_at', 'updated_at', 'mean_score', 'mean_grade']
    
    def get_student_name(self, obj):
        """Get full student name."""
        return f"{obj.student.first_name} {obj.student.last_name}"
    
    def get_classroom_name(self, obj):
        """Get classroom name."""
        if obj.classroom:
            return obj.classroom.name  # classroom.name already contains: year + curriculum_code + level + stream
        return "N/A"
    
    def get_subject_count(self, obj):
        """Get count of subjects student is enrolled in."""
        return obj.subject_count


class AssessmentResultSerializer(serializers.ModelSerializer):
    """Serializer for assessment results."""
    student_name = serializers.SerializerMethodField()
    student_admission_number = serializers.CharField(source='assessment_student.student.admission_number', read_only=True)
    paper_code = serializers.CharField(source='assessment_paper.code', read_only=True)
    paper_name = serializers.CharField(source='assessment_paper.paper_name', read_only=True)
    max_marks = serializers.DecimalField(source='assessment_paper.max_score', max_digits=5, decimal_places=2, read_only=True)
    subject_name = serializers.CharField(source='assessment_paper.subject.name', read_only=True)
    submitted_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = AssessmentResult
        fields = [
            'id', 'assessment_student', 'assessment_paper', 'score', 'grade', 'points',
            'status', 'remarks', 'submitted_by', 'submitted_by_name',
            'student_name', 'student_admission_number', 'paper_code', 'paper_name',
            'max_marks', 'subject_name', 'submitted_at', 'updated_at'
        ]
        read_only_fields = ['id', 'grade', 'points', 'submitted_at', 'updated_at']
    
    def get_student_name(self, obj):
        """Get full student name."""
        student = obj.assessment_student.student
        return f"{student.first_name} {student.last_name}"
    
    def get_submitted_by_name(self, obj):
        """Get teacher name who submitted."""
        if obj.submitted_by:
            return f"{obj.submitted_by.first_name} {obj.submitted_by.last_name}"
        return None
