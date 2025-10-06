from celery import shared_task
from .services import EmailService


@shared_task(bind=True, retry_kwargs={'max_retries': 3})
def send_school_welcome_email(self, org_id, admin_email, subdomain):
    """Send welcome email to new school admin."""
    try:
        import resend
        from django.conf import settings
        
        resend.api_key = settings.RESEND_API_KEY
        
        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #0F1932;">Welcome to E-Skolhub!</h2>
            <p>Your school has been successfully set up on our platform.</p>
            
            <div style="background: #EFF6FF; padding: 20px; margin: 20px 0; border-radius: 8px;">
                <h3 style="margin-top: 0;">Access Your School Portal</h3>
                <p><strong>URL:</strong> https://{subdomain}.eskolhub.com</p>
                <p><strong>Email:</strong> {admin_email}</p>
                <p><strong>Password:</strong> (Set during registration)</p>
            </div>
            
            <p>You can now login and start managing your school.</p>
            
            <p style="color: #666; margin-top: 30px;">
                Need help? Contact support at support@eskolhub.com
            </p>
        </div>
        """
        
        params = {
            "from": settings.DEFAULT_FROM_EMAIL,
            "to": [admin_email],
            "subject": "Welcome to E-Skolhub - Your School Portal is Ready",
            "html": html_content,
        }
        
        resend.Emails.send(params)
        return f"Welcome email sent to {admin_email}"
        
    except Exception as exc:
        raise self.retry(exc=exc, countdown=60)