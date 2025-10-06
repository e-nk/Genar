from rest_framework import serializers
from .models import SuperAdminUser, Organization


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