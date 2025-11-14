from rest_framework import serializers
from .models import Branch


class BranchSerializer(serializers.ModelSerializer):
    """Serializer for Branch model with ALL fields."""
    logo = serializers.ImageField(required=False, allow_null=True)
    logo_url = serializers.SerializerMethodField()

    # Force serializer reload by changing class

    class Meta:
        model = Branch
        fields = [
            'id',
            'name',
            'code',
            'is_main',
            'is_active',
            'logo',
            'logo_url',
            'type',
            'level',
            'serialize_students_from',
            'student_number_prefix',
            'tax_id',
            'address',
            'city',
            'phone',
            'email',
            'website',
            'created_at',
        ]
        read_only_fields = ['id', 'is_main', 'created_at', 'logo_url']

    def get_logo_url(self, obj):
        """Return the full URL of the branch logo."""
        if obj.logo:
            try:
                return obj.logo.url
            except:
                return None
        return None

    def validate_code(self, value):
        """Ensure branch code is unique and lowercase."""
        value = value.lower().strip()

        # Check if code already exists (excluding current instance on update)
        instance = self.instance
        if Branch.objects.filter(code=value).exclude(pk=instance.pk if instance else None).exists():
            raise serializers.ValidationError('A branch with this code already exists.')

        return value