from rest_framework import serializers
from .models import Parent, StudentParent
from apps.students.models import Student


class ParentSerializer(serializers.ModelSerializer):
    """Serializer for parents."""
    full_name = serializers.CharField(read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True)
    children_count = serializers.SerializerMethodField()

    class Meta:
        model = Parent
        fields = [
            'id', 'branch', 'branch_name', 'first_name', 'middle_name', 'last_name',
            'full_name', 'gender', 'email', 'phone_number', 'alternative_phone',
            'address', 'country', 'document_type', 'document_number',
            'occupation', 'religion', 'status', 'profile_picture', 'children_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'full_name', 'children_count', 'created_at', 'updated_at']

    def get_children_count(self, obj):
        """Get number of linked children."""
        return obj.parent_students.count()


class StudentParentSerializer(serializers.ModelSerializer):
    """Serializer for student-parent relationships."""
    parent_name = serializers.CharField(source='parent.full_name', read_only=True)
    parent_phone = serializers.CharField(source='parent.phone_number', read_only=True)
    parent_email = serializers.CharField(source='parent.email', read_only=True)
    parent_status = serializers.CharField(source='parent.status', read_only=True)
    parent_gender = serializers.CharField(source='parent.gender', read_only=True)
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_admission = serializers.CharField(source='student.admission_number', read_only=True)

    class Meta:
        model = StudentParent
        fields = [
            'id', 'student', 'student_name', 'student_admission',
            'parent', 'parent_name', 'parent_phone', 'parent_email',
            'parent_status', 'parent_gender',
            'relationship', 'is_emergency_contact', 'is_notifiable', 'created_at'
        ]
        read_only_fields = ['id', 'created_at']


class ParentDetailSerializer(ParentSerializer):
    """Detailed parent serializer with linked children."""
    children = serializers.SerializerMethodField()
    total_children_balance = serializers.SerializerMethodField()
    
    class Meta(ParentSerializer.Meta):
        fields = ParentSerializer.Meta.fields + ['children', 'total_children_balance']
    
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
            'student_photo': rel.student.profile_picture,
            'student_gender': rel.student.gender,
            'admission_number': rel.student.admission_number,
            'classroom_name': rel.student.current_class.name if rel.student.current_class else None,
            'relationship': rel.relationship,
            'is_emergency_contact': rel.is_emergency_contact,
            'is_notifiable': rel.is_notifiable,
            'status': rel.student.status,
            'account_balance': float(rel.student.account_balance),
        } for rel in relationships]
    
    def get_total_children_balance(self, obj):
        """Calculate total balance of all children."""
        relationships = obj.parent_students.select_related('student').all()
        total = sum(rel.student.account_balance for rel in relationships)
        return float(total)