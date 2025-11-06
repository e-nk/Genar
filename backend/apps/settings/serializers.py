from rest_framework import serializers
from .models import SchoolSettings


class SchoolSettingsSerializer(serializers.ModelSerializer):
    """Serializer for school settings with expanded branding."""
    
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
            # Original brand colors
            'primary_color',
            'secondary_color',
            'accent_color',
            # Expanded branding
            'button_primary_bg',
            'button_primary_text',
            'button_secondary_bg',
            'button_secondary_text',
            'heading_color',
            'subheading_color',
            'body_text_color',
            'card_header_bg',
            'card_header_text',
            'sidebar_bg',
            'sidebar_active_bg',
            'sidebar_active_text',
            # School Info (keep all existing)
            'school_motto',
            'school_vision',
            'school_mission',
            'school_website',
            'school_email',
            'school_phone',
            'school_address',
            # Academic (keep all existing)
            'term_system',
            'grading_system',
            'academic_year_start_month',
            # Fees (keep all existing)
            'late_payment_penalty',
            'early_payment_discount',
            # Communication (keep all existing)
            'sms_sender_name',
            'email_from_address',
            # Notifications (keep all existing)
            'notify_fee_due',
            'notify_attendance',
            'notify_discipline',
            # Security (keep all existing)
            'require_2fa',
            'allow_authenticator',
            'updated_at',
        ]
        read_only_fields = ['id', 'branch', 'school_logo_url', 'school_favicon_url', 'updated_at']
    
    def get_school_logo_url(self, obj):
        if obj.school_logo:
            return obj.school_logo.url
        return None
    
    def get_school_favicon_url(self, obj):
        if obj.school_favicon:
            return obj.school_favicon.url
        return None


class SchoolBrandingSerializer(serializers.Serializer):
    """Serializer for public branding (for login page)."""
    
    school_logo_url = serializers.URLField(allow_null=True)
    school_favicon_url = serializers.URLField(allow_null=True)
    school_name = serializers.CharField()
    
		# All color fields
    primary_color = serializers.CharField(max_length=7)
    secondary_color = serializers.CharField(max_length=7)
    accent_color = serializers.CharField(max_length=7)
    button_primary_bg = serializers.CharField(max_length=7)
    button_primary_text = serializers.CharField(max_length=7)
    button_secondary_bg = serializers.CharField(max_length=7)
    button_secondary_text = serializers.CharField(max_length=7)
    heading_color = serializers.CharField(max_length=7)
    subheading_color = serializers.CharField(max_length=7)
    body_text_color = serializers.CharField(max_length=7)
    card_header_bg = serializers.CharField(max_length=7)
    card_header_text = serializers.CharField(max_length=7)
    sidebar_bg = serializers.CharField(max_length=7)
    sidebar_active_bg = serializers.CharField(max_length=7)
    sidebar_active_text = serializers.CharField(max_length=7)
    sidebar_inactive_text = serializers.CharField(max_length=7) 
    sidebar_hover_bg = serializers.CharField(max_length=7)       
