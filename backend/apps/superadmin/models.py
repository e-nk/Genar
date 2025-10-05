from django.db import models
from django.contrib.auth.models import User
import pyotp



class Organization(models.Model):
    """
    Schools/Organizations you manage.
    Each gets their own tenant schema.
    """
    
    PLAN_CHOICES = [
        ('trial', 'Trial'),
        ('starter', 'Starter'),
        ('professional', 'Professional'),
        ('enterprise', 'Enterprise'),
    ]
    
    STATUS_CHOICES = [
        ('trial', 'Trial'),
        ('active', 'Active'),
        ('suspended', 'Suspended'),
        ('cancelled', 'Cancelled'),
    ]
    
    # Basic Info
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=50, unique=True)
    subdomain = models.CharField(max_length=50, unique=True)
    
    # Organization Type
    is_group = models.BooleanField(default=False)
    
    # Subscription
    plan = models.CharField(max_length=20, choices=PLAN_CHOICES, default='trial')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='trial')
    trial_end_date = models.DateField(null=True, blank=True)
    billing_cycle = models.CharField(max_length=20, default='monthly')
    next_billing_date = models.DateField(null=True, blank=True)
    
    # Limits
    max_students = models.IntegerField(default=500)
    max_staff = models.IntegerField(default=50)
    storage_limit_gb = models.IntegerField(default=10)
    
    # Payment Integration
    sasa_pay_merchant_id = models.CharField(max_length=100, blank=True)
    
    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)
    
    class Meta:
        db_table = 'organizations'
        ordering = ['-created_at']
    
    def __str__(self):
        return self.name


class PlatformRevenue(models.Model):
    """Track your commission earnings (2.5%)."""
    
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE)
    school_payment_id = models.CharField(max_length=100)
    
    # Amounts
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    commission_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=2.5)
    commission_amount = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Settlement
    settlement_status = models.CharField(max_length=20, default='pending')
    settlement_date = models.DateField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'platform_revenue'
        ordering = ['-created_at']


class BillingTransaction(models.Model):
    """Track subscription payments from schools."""
    
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE)
    
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, default='KES')
    transaction_type = models.CharField(max_length=50)
    payment_method = models.CharField(max_length=50)
    reference_number = models.CharField(max_length=100)
    status = models.CharField(max_length=20)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'billing_transactions'
        ordering = ['-created_at']


class SuperAdminUser(models.Model):
    """Your super admin users with 2FA support."""
    
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    is_super_admin = models.BooleanField(default=True)
    phone = models.CharField(max_length=20, blank=True)
    
    # 2FA fields
    otp_secret = models.CharField(max_length=32, blank=True)
    otp_enabled = models.BooleanField(default=False)
    use_authenticator = models.BooleanField(default=False)
    
    # Session tracking
    last_login = models.DateTimeField(null=True, blank=True)
    failed_login_attempts = models.IntegerField(default=0)
    locked_until = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'superadmin_users'
    
    def __str__(self):
        return self.user.email
    
    def generate_otp_secret(self):
        """Generate new OTP secret for authenticator app."""
        self.otp_secret = pyotp.random_base32()
        self.save()
        return self.otp_secret
    
    def get_totp_uri(self):
        """Get provisioning URI for QR code."""
        if not self.otp_secret:
            self.generate_otp_secret()
        
        return pyotp.totp.TOTP(self.otp_secret).provisioning_uri(
            name=self.user.email,
            issuer_name='E-Skolhub Platform'
        )
    
    def verify_otp(self, code):
        """Verify OTP code."""
        if not self.otp_secret:
            return False
        
        totp = pyotp.TOTP(self.otp_secret)
        return totp.verify(code, valid_window=1)


class OTPCode(models.Model):
    """Temporary OTP codes sent via email."""
    
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    code = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    used = models.BooleanField(default=False)
    
    class Meta:
        db_table = 'otp_codes'
        ordering = ['-created_at']