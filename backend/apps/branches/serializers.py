from rest_framework import serializers
from .models import Branch


class BranchSerializer(serializers.ModelSerializer):
    """Serializer for Branch model."""
    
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
            'address',
            'phone',
            'email',
            'created_at',
        ]
        read_only_fields = ['id', 'is_main', 'created_at']
    
    def validate_code(self, value):
        """Ensure branch code is unique and lowercase."""
        value = value.lower().strip()
        
        # Check if code already exists (excluding current instance on update)
        instance = self.instance
        if Branch.objects.filter(code=value).exclude(pk=instance.pk if instance else None).exists():
            raise serializers.ValidationError('A branch with this code already exists.')
        
        return value