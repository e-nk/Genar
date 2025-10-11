from rest_framework import serializers
from .models import SchoolSettings


class SchoolSettingsSerializer(serializers.ModelSerializer):
    """Serializer for school settings with branding."""
    
    school_logo_url = serializers.SerializerMethodField()
    school_favicon_url = serializers.SerializerMethodField()
    
    class Meta:
        model = SchoolSettings
        fields = [
            'id',
            'branch',
            # Branding
            'school_logo',
            'school_logo_url',
            'school_favicon',
            'school_favicon_url',
            'primary_color',
            'secondary_color',
            'accent_color',
            # School Info
            'school_motto',
            'school_vision',
            'school_mission',
            'school_website',
            'school_email',
            'school_phone',
            'school_address',
            # Academic
            'term_system',
            'grading_system',
            'academic_year_start_month',
            # Fees
            'late_payment_penalty',
            'early_payment_discount',
            # Communication
            'sms_sender_name',
            'email_from_address',
            # Notifications
            'notify_fee_due',
            'notify_attendance',
            'notify_discipline',
            # Security
            'require_2fa',
            'allow_authenticator',
            'updated_at',
        ]
        read_only_fields = ['id', 'branch', 'school_logo_url', 'school_favicon_url', 'updated_at']
    
    def get_school_logo_url(self, obj):
        """Get full URL for school logo with pre-signed URL if needed."""
        if obj.school_logo:
            return obj.school_logo.url
        return None
    
    def get_school_favicon_url(self, obj):
        """Get full URL for school favicon."""
        if obj.school_favicon:
            return obj.school_favicon.url
        return None


class SchoolBrandingSerializer(serializers.Serializer):
    """Serializer for public branding (for login page)."""
    
    school_logo_url = serializers.URLField(allow_null=True)
    school_favicon_url = serializers.URLField(allow_null=True)
    primary_color = serializers.CharField(max_length=7)
    secondary_color = serializers.CharField(max_length=7)
    accent_color = serializers.CharField(max_length=7)
    school_name = serializers.CharField()