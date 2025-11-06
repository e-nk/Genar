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
            # Logos
            'school_logo',
            'school_logo_url',
            'school_favicon',
            'school_favicon_url',
            # Core brand colors
            'primary_color',
            'secondary_color',
            'accent_color',
            # Button colors
            'button_primary_bg',
            'button_primary_text',
            'button_secondary_bg',
            'button_secondary_text',
            # Typography colors
            'heading_color',
            'subheading_color',
            'body_text_color',
            # UI element colors
            'card_header_bg',
            'card_header_text',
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
        """Get full URL for school logo."""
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
    school_name = serializers.CharField()
    
    # Core brand colors (simplified - no sidebar fields)
    primary_color = serializers.CharField(max_length=7)
    secondary_color = serializers.CharField(max_length=7)
    accent_color = serializers.CharField(max_length=7)
    
    # Button colors
    button_primary_bg = serializers.CharField(max_length=7)
    button_primary_text = serializers.CharField(max_length=7)
    button_secondary_bg = serializers.CharField(max_length=7)
    button_secondary_text = serializers.CharField(max_length=7)
    
    # Typography colors
    heading_color = serializers.CharField(max_length=7)
    subheading_color = serializers.CharField(max_length=7)
    body_text_color = serializers.CharField(max_length=7)
    
    # UI element colors
    card_header_bg = serializers.CharField(max_length=7)
    card_header_text = serializers.CharField(max_length=7)      
