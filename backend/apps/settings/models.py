from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
import pyotp
import random
import string

from config.storage_backends import CloudflareR2Storage


class SchoolUserOTP(models.Model):
    """OTP settings for school users."""
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='school_otp_settings')
    
    otp_enabled = models.BooleanField(default=True)
    use_authenticator = models.BooleanField(default=False)
    authenticator_secret = models.CharField(max_length=32, blank=True)
    
    failed_login_attempts = models.IntegerField(default=0)
    locked_until = models.DateTimeField(null=True, blank=True)
    last_login = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'school_user_otp'
    
    def __str__(self):
        return f"OTP Settings for {self.user.email}"
    
    def generate_authenticator_secret(self):
        self.authenticator_secret = pyotp.random_base32()
        self.save()
        return self.authenticator_secret
    
    def get_authenticator_uri(self):
        if not self.authenticator_secret:
            self.generate_authenticator_secret()
        
        totp = pyotp.TOTP(self.authenticator_secret)
        return totp.provisioning_uri(
            name=self.user.email,
            issuer_name="EskolHub School"
        )
    
    def verify_otp(self, code):
        if not self.authenticator_secret:
            return False
        
        totp = pyotp.TOTP(self.authenticator_secret)
        return totp.verify(code, valid_window=1)
    
    def is_locked(self):
        if self.locked_until and self.locked_until > timezone.now():
            return True
        return False


class SchoolOTPCode(models.Model):
    """Email OTP codes for school users."""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='school_otp_codes')
    code = models.CharField(max_length=6)
    used = models.BooleanField(default=False)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'school_otp_codes'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"OTP {self.code} for {self.user.email}"
    
    @staticmethod
    def generate_code():
        return ''.join(random.choices(string.digits, k=6))


class SchoolSettings(models.Model):
    branch = models.OneToOneField('branches.Branch', on_delete=models.CASCADE, related_name='settings')
    
    # === BRAND IDENTITY ===
    school_logo = models.ImageField(storage=CloudflareR2Storage(), upload_to='school/branding/', null=True, blank=True)
    school_favicon = models.ImageField(storage=CloudflareR2Storage(), upload_to='school/branding/', null=True, blank=True)
    
    # === CORE BRAND COLORS ===
    primary_color = models.CharField(max_length=7, default='#623CA7', help_text='Primary Purple - Main brand color')
    secondary_color = models.CharField(max_length=7, default='#1E293B', help_text='Deep Navy - Headers and professional text')
    accent_color = models.CharField(max_length=7, default='#D0E76A', help_text='Lime Green - Accents and highlights')
    
    # === BUTTON COLORS ===
    button_primary_bg = models.CharField(max_length=7, default='#623CA7', help_text='Primary button background')
    button_primary_text = models.CharField(max_length=7, default='#FFFFFF', help_text='Primary button text')
    button_secondary_bg = models.CharField(max_length=7, default='#F1F5F9', help_text='Secondary button background')
    button_secondary_text = models.CharField(max_length=7, default='#623CA7', help_text='Secondary button text')
    
    # === TYPOGRAPHY COLORS ===
    heading_color = models.CharField(max_length=7, default='#1E293B', help_text='Main headings (H1, H2)')
    subheading_color = models.CharField(max_length=7, default='#475569', help_text='Subheadings (H3, H4)')
    body_text_color = models.CharField(max_length=7, default='#64748B', help_text='Body text and paragraphs')
    
    # === UI ELEMENT COLORS ===
    card_header_bg = models.CharField(max_length=7, default='#D0E76A', help_text='Card header background - Green accent')
    card_header_text = models.CharField(max_length=7, default='#1E293B', help_text='Card header text')
    
    # === SIDEBAR COLORS (Complete Control) ===
    sidebar_bg = models.CharField(max_length=7, default='#FFFFFF', help_text='Sidebar background')
    sidebar_border = models.CharField(max_length=7, default='#E2E8F0', help_text='Sidebar borders and dividers')
    
    # Active state (current page)
    sidebar_active_bg = models.CharField(max_length=7, default='#623CA7', help_text='Active menu item background')
    sidebar_active_text = models.CharField(max_length=7, default='#FFFFFF', help_text='Active menu item text')
    
    # Inactive state (other pages)
    sidebar_inactive_text = models.CharField(max_length=7, default='#475569', help_text='Inactive menu item text')
    
    # Hover state
    sidebar_hover_bg = models.CharField(max_length=7, default='#F8FAFC', help_text='Hover background')
    
    # School Information
    school_motto = models.CharField(max_length=200, blank=True)
    school_vision = models.TextField(blank=True)
    school_mission = models.TextField(blank=True)
    school_website = models.URLField(blank=True)
    school_email = models.EmailField(blank=True)
    school_phone = models.CharField(max_length=20, blank=True)
    school_address = models.TextField(blank=True)
    
    # Academic Settings
    term_system = models.CharField(max_length=20, default='3_terms')
    grading_system = models.CharField(max_length=20, default='percentage')
    academic_year_start_month = models.IntegerField(default=1)
    
    # Fee Settings
    late_payment_penalty = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    early_payment_discount = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    
    # Communication Settings
    sms_sender_name = models.CharField(max_length=11, blank=True)
    email_from_address = models.EmailField(blank=True)
    
    # Notification Settings
    notify_fee_due = models.BooleanField(default=True)
    notify_attendance = models.BooleanField(default=True)
    notify_discipline = models.BooleanField(default=True)
    
    # Security Settings
    require_2fa = models.BooleanField(default=False)
    allow_authenticator = models.BooleanField(default=True)
    
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'school_settings'
        verbose_name = 'School Settings'
        verbose_name_plural = 'School Settings'
    
    def __str__(self):
        return f"Settings for {self.branch.name}"

class UserRole(models.Model):
    """Custom user roles and permissions - branch-aware."""
    
    branch = models.ForeignKey('branches.Branch', on_delete=models.PROTECT, related_name='user_roles')
    
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    
    can_manage_students = models.BooleanField(default=False)
    can_manage_employees = models.BooleanField(default=False)
    can_manage_finance = models.BooleanField(default=False)
    can_view_reports = models.BooleanField(default=False)
    can_manage_settings = models.BooleanField(default=False)
    
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'user_roles'
        ordering = ['name']
        unique_together = ['branch', 'name']
    
    def __str__(self):
        return f"{self.name} ({self.branch.name})"