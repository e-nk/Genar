from rest_framework import serializers
from .models import Branch


class BranchSerializer(serializers.ModelSerializer):
    """
    Serializer for Branch model.
    Version: 2.0 - Includes all fields
    """

    logo_url = serializers.SerializerMethodField()

    class Meta:
        model = Branch
        fields = [
            'id',
            'name',
            'code',
            'is_main',
            'is_active',
            'type',
            'level',
            'student_number_prefix',
            'serialize_students_from',
            'tax_id',
            'address',
            'phone',
            'email',
            'website',
            'logo',
            'logo_url',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'is_main', 'is_active', 'created_at', 'updated_at', 'logo_url']

    def get_logo_url(self, obj):
        """Return logo URL if logo exists."""
        if obj.logo:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.logo.url)
            return obj.logo.url
        return None
    
    def validate_code(self, value):
        """Ensure branch code is unique and lowercase."""
        value = value.lower().strip()
        
        # Check if code already exists (excluding current instance on update)
        instance = self.instance
        if Branch.objects.filter(code=value).exclude(pk=instance.pk if instance else None).exists():
            raise serializers.ValidationError('A branch with this code already exists.')
        
        return value