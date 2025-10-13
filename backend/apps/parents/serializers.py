from rest_framework import serializers
from .models import Parent, StudentParent
from apps.students.models import Student
from apps.students.serializers import StudentSerializer
from apps.parents.serializers import ParentSerializer

class ParentDetailSerializer(ParentSerializer):
    """Detailed parent serializer with linked children."""
    children = serializers.SerializerMethodField()
    
    class Meta(ParentSerializer.Meta):
        fields = ParentSerializer.Meta.fields + ['children']
    
    def get_children(self, obj):
        """Get all linked children."""
        relationships = obj.parent_students.select_related(
            'student',
            'student__current_class',
            'student__branch'
        ).all()
        
        return [{
            'id': rel.id,
            'student_id': rel.student.id,
            'student_name': rel.student.full_name,
            'admission_number': rel.student.admission_number,
            'classroom_name': rel.student.current_class.name if rel.student.current_class else None,
            'relationship': rel.relationship,
            'status': rel.student.status,
        } for rel in relationships]


class StudentParentSerializer(serializers.ModelSerializer):
    """Serializer for student-parent relationships."""
    parent_name = serializers.CharField(source='parent.full_name', read_only=True)
    parent_phone = serializers.CharField(source='parent.phone_number', read_only=True)
    parent_email = serializers.CharField(source='parent.email', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_admission = serializers.CharField(source='student.admission_number', read_only=True)
    
    class Meta:
        model = StudentParent
        fields = [
            'id', 'student', 'student_name', 'student_admission',
            'parent', 'parent_name', 'parent_phone', 'parent_email',
            'relationship', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class ParentDetailSerializer(ParentSerializer):
    """Detailed parent serializer with linked children."""
    children = serializers.SerializerMethodField()
    
    class Meta(ParentSerializer.Meta):
        fields = ParentSerializer.Meta.fields + ['children']
    
    def get_children(self, obj):
        """Get all linked children."""
        relationships = obj.parent_students.select_related('student').all()
        return [{
            'id': rel.id,
            'student_id': rel.student.id,
            'student_name': rel.student.full_name,
            'admission_number': rel.student.admission_number,
            'classroom_name': rel.student.classroom_name,
            'relationship': rel.relationship,
            'status': rel.student.status,
        } for rel in relationships]