from rest_framework import serializers
from .models import Permission, Role, BranchRoleOverride, StaffRole


class PermissionSerializer(serializers.ModelSerializer):
    """Serializer for permissions."""
    
    class Meta:
        model = Permission
        fields = ['id', 'codename', 'name', 'module', 'description']
        read_only_fields = ['id']


class RoleSerializer(serializers.ModelSerializer):
    """Serializer for roles."""
    permission_count = serializers.IntegerField(read_only=True)
    permission_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False
    )
    
    class Meta:
        model = Role
        fields = [
            'id', 'name', 'description', 'is_default', 'is_super_admin', 'is_editable',
            'permission_count', 'permission_ids', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'permission_count', 'created_at', 'updated_at']
    
    def create(self, validated_data):
        """Create role with permissions."""
        permission_ids = validated_data.pop('permission_ids', [])
        role = Role.objects.create(**validated_data)
        
        if permission_ids:
            permissions = Permission.objects.filter(id__in=permission_ids)
            role.permissions.set(permissions)
        
        return role
    
    def update(self, instance, validated_data):
        """Update role with permissions."""
        permission_ids = validated_data.pop('permission_ids', None)
        
        # Update basic fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        # Update permissions if provided
        if permission_ids is not None:
            permissions = Permission.objects.filter(id__in=permission_ids)
            instance.permissions.set(permissions)
        
        return instance


class RoleDetailSerializer(RoleSerializer):
    """Detailed role serializer with permissions."""
    permissions = PermissionSerializer(many=True, read_only=True)
    
    class Meta(RoleSerializer.Meta):
        fields = RoleSerializer.Meta.fields + ['permissions']


class BranchRoleOverrideSerializer(serializers.ModelSerializer):
    """Serializer for branch role overrides."""
    
    class Meta:
        model = BranchRoleOverride
        fields = ['id', 'branch', 'role', 'additional_permissions', 'created_at']
        read_only_fields = ['id', 'created_at']


class StaffRoleSerializer(serializers.ModelSerializer):
    """Serializer for staff role assignments."""
    role_name = serializers.CharField(source='role.name', read_only=True)
    branch_name = serializers.CharField(source='branch.name', read_only=True, allow_null=True)
    assigned_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = StaffRole
        fields = [
            'id', 'user', 'role', 'role_name', 'branch', 'branch_name',
            'assigned_by', 'assigned_by_name', 'assigned_at'
        ]
        read_only_fields = ['id', 'assigned_by', 'assigned_at']
    
    def get_assigned_by_name(self, obj):
        if obj.assigned_by:
            return f"{obj.assigned_by.first_name} {obj.assigned_by.last_name}"
        return None