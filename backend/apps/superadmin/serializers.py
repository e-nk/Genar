from rest_framework import serializers
from .models import SuperAdminUser, Organization
import re


class SuperAdminUserSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source='user.email', read_only=True)
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)
    
    class Meta:
        model = SuperAdminUser
        fields = [
            'id', 'email', 'first_name', 'last_name', 'phone',
            'otp_enabled', 'use_authenticator', 'last_login', 'created_at'
        ]


class OrganizationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = '__all__'


class CreateSchoolSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=200)
    code = serializers.CharField(max_length=50)
    subdomain = serializers.CharField(max_length=50)
    is_group = serializers.BooleanField(default=False)
    is_multi_branch = serializers.BooleanField(default=False)
    plan = serializers.ChoiceField(
        choices=['trial', 'starter', 'professional', 'enterprise'],
        default='trial'
    )
    max_students = serializers.IntegerField(default=500)
    max_staff = serializers.IntegerField(default=50)
    storage_limit_gb = serializers.IntegerField(default=10)
    
    # Admin user details
    admin_email = serializers.EmailField()
    admin_password = serializers.CharField(min_length=8)
    admin_first_name = serializers.CharField(max_length=50, required=False)
    admin_last_name = serializers.CharField(max_length=50, required=False)
    
    def validate_code(self, value):
        """Ensure code is lowercase alphanumeric."""
        if not re.match(r'^[a-z0-9]+$', value):
            raise serializers.ValidationError(
                "Code must be lowercase alphanumeric only"
            )
        
        # Check if code already exists
        if Organization.objects.filter(code=value).exists():
            raise serializers.ValidationError("School code already exists")
        
        return value
    
    def validate_subdomain(self, value):
        """Ensure subdomain is valid and unique."""
        if not re.match(r'^[a-z0-9]+$', value):
            raise serializers.ValidationError(
                "Subdomain must be lowercase alphanumeric only"
            )
        
        if Organization.objects.filter(subdomain=value).exists():
            raise serializers.ValidationError("Subdomain already taken")
        
        return value