import resend
from django.conf import settings
from django.utils import timezone
from datetime import timedelta
import random
import string


resend.api_key = settings.RESEND_API_KEY


class EmailService:
    """Handle all email sending via Resend."""
    
    @staticmethod
    def send_otp_email(user_email, code):
        """Send OTP code via email."""
        
        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #0F1932;">E-Skolhub Platform Login</h2>
            <p>Your verification code is:</p>
            <div style="background: #EFF6FF; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #24326B;">
                {code}
            </div>
            <p style="color: #666; margin-top: 20px;">This code expires in 5 minutes.</p>
            <p style="color: #666;">If you didn't request this code, please ignore this email.</p>
        </div>
        """
        
        try:
            params = {
                "from": settings.DEFAULT_FROM_EMAIL,
                "to": [user_email],
                "subject": "Your E-Skolhub Login Code",
                "html": html_content,
            }
            
            resend.Emails.send(params)
            return True
        except Exception as e:
            print(f"Error sending email: {e}")
            return False
    
    @staticmethod
    def generate_otp_code():
        """Generate 6-digit OTP code."""
        return ''.join(random.choices(string.digits, k=6))
    
    @staticmethod
    def create_email_otp(user):
        """Create and send email OTP."""
        from .models import OTPCode
        
        # Invalidate old codes
        OTPCode.objects.filter(user=user, used=False).update(used=True)
        
        # Generate new code
        code = EmailService.generate_otp_code()
        expires_at = timezone.now() + timedelta(minutes=5)
        
        otp = OTPCode.objects.create(
            user=user,
            code=code,
            expires_at=expires_at
        )
        
        # Send email
        EmailService.send_otp_email(user.email, code)

        return otp

    @staticmethod
    def send_password_reset_email(to_email, user_name, otp_code):
        """Send password reset OTP email."""

        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #0F1932;">Password Reset Request</h2>
            <p>Hello {user_name},</p>
            <p>You requested to reset your password. Use the code below to reset your password:</p>
            <div style="background: #EFF6FF; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #24326B; margin: 20px 0;">
                {otp_code}
            </div>
            <p style="color: #666;">This code expires in 10 minutes.</p>
            <p style="color: #666;">If you didn't request a password reset, please ignore this email and your password will remain unchanged.</p>
            <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
            <p style="color: #999; font-size: 12px;">E-Skolhub - School Management System</p>
        </div>
        """

        try:
            params = {
                "from": settings.DEFAULT_FROM_EMAIL,
                "to": [to_email],
                "subject": "Reset Your Password - E-Skolhub",
                "html": html_content,
            }

            resend.Emails.send(params)
            return True
        except Exception as e:
            print(f"Error sending password reset email: {e}")
            return False