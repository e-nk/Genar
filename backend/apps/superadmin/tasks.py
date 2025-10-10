from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings
import logging

logger = logging.getLogger(__name__)


@shared_task
def send_otp_email(email, code):
    """
    Send OTP code via email (for both platform and school users).
    """
    try:
        subject = 'Your Login Verification Code'
        message = f'''
Hello,

Your verification code is: {code}

This code will expire in 5 minutes.

If you didn't request this code, please ignore this email.

Best regards,
EskolHub Team
        '''
        
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[email],
            fail_silently=False,
        )
        
        logger.info(f"OTP email sent successfully to {email}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send OTP email to {email}: {str(e)}")
        return False


@shared_task
def send_school_welcome_email(school_id, admin_email, subdomain):
    """
    Send welcome email when a new school is created.
    """
    try:
        subject = f'Welcome to EskolHub - Your School Portal is Ready!'
        
        message = f'''
Hello,

Your school has been successfully created on EskolHub!

School Portal: https://{subdomain}.eskolhub.com
Admin Email: {admin_email}

You can now log in to your school portal and start managing your school.

Features available:
- Student Management
- Employee Management
- Academic Management (Classes, Subjects, Terms)
- Finance Management (Fees, Invoices, Receipts)
- Discipline Tracking
- Communication (SMS & Email)
- Reports & Analytics

If you have any questions, please contact our support team.

Best regards,
EskolHub Team
        '''
        
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[admin_email],
            fail_silently=False,
        )
        
        logger.info(f"Welcome email sent to school admin: {admin_email}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send welcome email: {str(e)}")
        return False