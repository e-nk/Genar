from rest_framework import serializers
from .models import (
    AcademicYear, Class, Curriculum, CurriculumLevel, Subject, Grade, GradeTag,
    GradingPreset, GradingPresetSubject, GradingCriteria, GradingCriteriaSubject,
    AssessmentType, Term, SubjectGrading, Stream
)

class AcademicYearSerializer(serializers.ModelSerializer):
    """Serializer for academic years."""
    branch_name = serializers.CharField(source='branch.name', read_only=True, allow_null=True)
    curriculum_name = serializers.CharField(source='curriculum.name', read_only=True, allow_null=True)
    curriculum_code = serializers.CharField(source='curriculum.code', read_only=True, allow_null=True)

    class Meta:
        model = AcademicYear
        fields = [
            'id', 'branch', 'branch_name', 'curriculum', 'curriculum_name',
            'curriculum_code', 'name', 'start_date', 'end_date', 'is_current',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
        extra_kwargs = {
            'name': {'required': False, 'allow_blank': True, 'default': ''},
            'end_date': {'required': False, 'allow_null': True}
        }

    def create(self, validated_data):
        # Remove name and end_date if they're empty, let model's save() handle them
        validated_data.pop('name', None)
        validated_data.pop('end_date', None)
        return super().create(validated_data)
        
class TermSerializer(serializers.ModelSerializer):
    """Serializer for terms/sessions."""
    academic_year_name = serializers.CharField(source='academic_year.name', read_only=True)
    abbreviation = serializers.CharField(read_only=True)

    class Meta:
        model = Term
        fields = [
            'id', 'academic_year', 'academic_year_name', 'name', 'abbreviation',
            'term_number', 'start_date', 'end_date', 'is_current', 'is_active',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
        extra_kwargs = {
            'name': {'required': False, 'allow_blank': True},
            'abbreviation': {'required': False, 'allow_blank': True}
        }


class StreamSerializer(serializers.ModelSerializer):
    """Serializer for streams."""
    branch_name = serializers.CharField(source='branch.name', read_only=True)

    class Meta:
        model = Stream
        fields = [
            'id', 'branch', 'branch_name', 'name', 'abbreviation',
            'is_active', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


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
            'created_at', 'updated_at'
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
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    subject_code = serializers.CharField(source='subject.code', read_only=True)
    subject_abbreviation = serializers.CharField(source='subject.abbreviation', read_only=True)
    
    class Meta:
        model = GradingPresetSubject
        fields = [
            'id', 'subject', 'subject_name', 'subject_code',
            'subject_abbreviation', 'priority'
        ]


class GradingPresetSerializer(serializers.ModelSerializer):
    """Serializer for grading presets."""
    preset_subjects = GradingPresetSubjectSerializer(many=True, read_only=True)
    grading_criteria = serializers.SerializerMethodField()
    subject_count = serializers.SerializerMethodField()
    subjects_with_grading = serializers.SerializerMethodField()  # NEW

    class Meta:
        model = GradingPreset
        fields = [
            'id', 'curriculum', 'name', 'status', 'best_pick_count',
            'subject_count', 'subjects_with_grading', 'preset_subjects',
            'grading_criteria',  # Added grading_criteria
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_subject_count(self, obj):
        return obj.preset_subjects.count()

    def get_subjects_with_grading(self, obj):
        """Return count of subjects that have grading ranges defined."""
        from apps.academics.models import SubjectGrading
        count = 0
        for ps in obj.preset_subjects.all():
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
        """Custom representation to return considered_subjects as array of IDs."""
        data = super().to_representation(instance)
        # Get subject IDs from the considered_subjects_details
        subject_ids = [cs['subject'] for cs in data.get('considered_subjects_details', [])]
        # Replace considered_subjects with the IDs array
        data['considered_subjects'] = subject_ids
        # Remove the details field as we've merged it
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
    grade_name = serializers.CharField(source='grade.name', read_only=True, allow_null=True)
    grade_abbreviation = serializers.CharField(source='grade.abbreviation', read_only=True, allow_null=True)
    subject_name = serializers.CharField(source='subject.name', read_only=True)

    class Meta:
        model = SubjectGrading
        fields = [
            'id', 'grading_preset', 'subject', 'subject_name',
            'min_score', 'max_score', 'grade', 'grade_name', 'grade_abbreviation',
            'remarks', 'is_complete', 'created_at', 'updated_at'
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
        read_only_fields = ['id', 'created_at', 'updated_at']
    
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
        read_only_fields = ['id', 'created_at', 'updated_at']
        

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
            'created_at', 'updated_at'
        ]
        extra_kwargs = {
            'name': {'required': False, 'allow_blank': True},
            'code': {'required': False, 'allow_blank': True}
        }

    def get_teacher_name(self, obj):
        if obj.class_teacher:
            return f"{obj.class_teacher.first_name} {obj.class_teacher.last_name}"
        return None