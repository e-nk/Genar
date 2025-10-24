from rest_framework import serializers
from .models import Student
# Import ParentStudent from parents app, not students app
from apps.parents.models import ParentStudent


class StudentSerializer(serializers.ModelSerializer):
    """Serializer for students."""
    full_name = serializers.CharField(read_only=True)
    classroom_name = serializers.CharField(source='current_class.name', read_only=True, allow_null=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    
    class Meta:
        model = Student
        fields = [
            'id', 'branch', 'branch_name', 'first_name', 'middle_name', 'last_name',
            'full_name', 'gender', 'religion', 'date_of_birth', 'birth_certificate_number',
            'country', 'admission_number', 'current_class', 'classroom_name',
            'admission_date', 'mode_of_learning', 'unique_personal_id', 'status',
            'health_concerns', 'note', 'profile_picture', 'account_balance',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'full_name', 'account_balance', 'created_at', 'updated_at']
    
    def validate_admission_number(self, value):
        """Ensure admission number is unique."""
        instance = self.instance
        if Student.objects.filter(admission_number=value).exclude(
            pk=instance.pk if instance else None
        ).exists():
            raise serializers.ValidationError('A student with this admission number already exists.')
        return value
    
    def validate_unique_personal_id(self, value):
        """Convert empty string to None for unique constraint."""
        if value == '':
            return None
        return value


class StudentDetailSerializer(StudentSerializer):
    """Detailed serializer with related data."""
    parents = serializers.SerializerMethodField()
    
    class Meta(StudentSerializer.Meta):
        fields = StudentSerializer.Meta.fields + ['parents']
    
    def get_parents(self, obj):
        """Get linked parents."""
        # Will implement when Parents module is ready
        return []


class ParentStudentSerializer(serializers.ModelSerializer):
    """Serializer for parent-student links."""
    parent_name = serializers.CharField(source='parent.full_name', read_only=True)
    parent_email = serializers.CharField(source='parent.email', read_only=True)
    parent_phone = serializers.CharField(source='parent.phone_number', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    
    class Meta:
        model = ParentStudent
        fields = [
            'id', 'parent', 'student', 'parent_name', 'parent_email', 
            'parent_phone', 'student_name', 'relationship', 'linked_at'
        ]
        read_only_fields = ['id', 'linked_at']