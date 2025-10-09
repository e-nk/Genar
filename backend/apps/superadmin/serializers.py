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
    # Required fields
    name = serializers.CharField(max_length=200)
    code = serializers.CharField(max_length=50)
    subdomain = serializers.CharField(max_length=50)
    admin_email = serializers.EmailField()
    admin_password = serializers.CharField(min_length=8)
    
    # Optional fields
    admin_first_name = serializers.CharField(max_length=100, required=False, allow_blank=True)
    admin_last_name = serializers.CharField(max_length=100, required=False, allow_blank=True)
    is_group = serializers.BooleanField(default=False, required=False)
    is_multi_branch = serializers.BooleanField(default=False, required=False)
    plan = serializers.ChoiceField(
        choices=['trial', 'starter', 'professional', 'enterprise'],
        default='trial',
        required=False
    )
    max_students = serializers.IntegerField(default=500, required=False)
    max_staff = serializers.IntegerField(default=50, required=False)
    storage_limit_gb = serializers.IntegerField(default=10, required=False)
    
    def validate_code(self, value):
        """Ensure code is lowercase alphanumeric."""
        if not value.isalnum() or not value.islower():
            raise serializers.ValidationError("Code must be lowercase alphanumeric")
        return value
    
    def validate_subdomain(self, value):
        """Ensure subdomain is lowercase alphanumeric."""
        if not value.isalnum() or not value.islower():
            raise serializers.ValidationError("Subdomain must be lowercase alphanumeric")
        return value