from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.core.cache import cache
from django.utils import timezone
from datetime import timedelta
from rest_framework.authtoken.models import Token
import uuid
import logging

from apps.settings.models import SchoolUserOTP, SchoolOTPCode
from apps.superadmin.services import EmailService

logger = logging.getLogger(__name__)


class SchoolAuthenticationService:
    """
    Shared authentication service for all school users:
    - School Admins
    - Teachers
    - Parents
    - Students
    """
    
    def __init__(self):
        self.email_service = EmailService()
    
    def login_step1(self, email, password, force_email=False):
        """
        Step 1: Verify credentials and send OTP.
        Returns temp_token for step 2.
        """
        # Authenticate
        user = authenticate(username=email, password=password)
        if not user:
            return {'error': 'Invalid credentials', 'status': 401}
        
        # Get OTP settings
        otp_settings, _ = SchoolUserOTP.objects.get_or_create(
            user=user,
            defaults={'otp_enabled': True}
        )
        
        # Check if locked
        if otp_settings.is_locked():
            minutes = int((otp_settings.locked_until - timezone.now()).total_seconds() / 60)
            return {'error': f'Account locked. Try again in {minutes} minutes.', 'status': 403}
        
        # Generate temp token
        temp_token = str(uuid.uuid4())
        cache.set(temp_token, user.id, timeout=300)
        
        # Authenticator users (unless force_email is True)
        if otp_settings.use_authenticator and otp_settings.authenticator_secret and not force_email:
            return {
                'success': True,
                'message': 'Choose verification method',
                'temp_token': temp_token,
                'method': 'choose',
                'has_authenticator': True,
                'has_email': True,
                'status': 200
            }
        
        # Email OTP - Generate and send
        otp_code = SchoolOTPCode.generate_code()
        SchoolOTPCode.objects.create(
            user=user,
            code=otp_code,
            expires_at=timezone.now() + timedelta(minutes=10)
        )
        
        # Send email using the SAME service as platform admin
        try:
            self.email_service.send_otp_email(user.email, otp_code)
            logger.info(f"📧 Email OTP sent to {user.email}")
        except Exception as e:
            logger.error(f"Failed to send OTP email: {e}")
            return {'error': 'Failed to send OTP. Please try again.', 'status': 500}
        
        return {
            'success': True,
            'message': 'OTP sent to your email',
            'temp_token': temp_token,
            'method': 'email',
            'has_authenticator': otp_settings.use_authenticator,
            'status': 200
        }
    
    def login_step2(self, temp_token, otp_code):
        """
        Step 2: Verify OTP and return auth token.
        """
        # Verify temp token
        user_id = cache.get(temp_token)
        if not user_id:
            return {'error': 'Session expired. Please login again.', 'status': 401}
        
        try:
            user = User.objects.get(id=user_id)
            otp_settings = SchoolUserOTP.objects.get(user=user)
        except (User.DoesNotExist, SchoolUserOTP.DoesNotExist):
            return {'error': 'Invalid session', 'status': 401}
        
        # Verify OTP - TRY BOTH METHODS
        otp_valid = False
        used_method = None
        
        # FIRST: Try email OTP (most common for employees)
        try:
            otp = SchoolOTPCode.objects.get(
                user=user,
                code=otp_code,
                used=False,
                expires_at__gt=timezone.now()
            )
            # Mark as used
            otp.used = True
            otp.save()
            otp_valid = True
            used_method = 'email'
            logger.info(f"✅ Email OTP verified for {user.email}")
        except SchoolOTPCode.DoesNotExist:
            # Email OTP not found, try authenticator
            logger.info(f"Email OTP not found for {user.email}, trying authenticator...")
            pass
        
        # SECOND: If email OTP failed, try authenticator (if enabled)
        if not otp_valid and otp_settings.use_authenticator and otp_settings.authenticator_secret:
            if otp_settings.verify_otp(otp_code):
                otp_valid = True
                used_method = 'authenticator'
                logger.info(f"✅ Authenticator OTP verified for {user.email}")
            else:
                logger.warning(f"❌ Authenticator verification failed for {user.email}")
        
        if not otp_valid:
            # Increment failed attempts
            otp_settings.failed_login_attempts += 1
            if otp_settings.failed_login_attempts >= 5:
                otp_settings.locked_until = timezone.now() + timedelta(minutes=15)
            otp_settings.save()
            
            logger.error(f"❌ All OTP verification failed for {user.email}")
            return {'error': 'Invalid OTP code', 'status': 401}
        
        logger.info(f"🎉 Login successful for {user.email} using {used_method}")
        
        # Success - reset attempts
        otp_settings.failed_login_attempts = 0
        otp_settings.last_login = timezone.now()
        otp_settings.save()
        
        # Delete temp token
        cache.delete(temp_token)
        
        # Create auth token
        token, _ = Token.objects.get_or_create(user=user)
        
        # Get role and branch
        role = self.get_user_role(user)
        branch_info = self.get_user_branch(user, role)
        
        # SET ACTIVE BRANCH IN CACHE
        if branch_info:
            cache.set(f'user_branch_{user.id}', branch_info['id'], timeout=None)
            logger.info(f"Set active branch for user {user.email}: {branch_info['name']}")
        else:
            # Try to get main branch as fallback
            from apps.branches.models import Branch
            try:
                main_branch = Branch.objects.filter(is_main=True, is_active=True).first()
                if main_branch:
                    cache.set(f'user_branch_{user.id}', main_branch.id, timeout=None)
                    branch_info = {
                        'id': main_branch.id,
                        'name': main_branch.name,
                        'code': main_branch.code,
                        'is_main': main_branch.is_main
                    }
                    logger.info(f"Set main branch as fallback for user {user.email}: {main_branch.name}")
                else:
                    logger.error(f"NO MAIN BRANCH FOUND for user {user.email}")
            except Exception as e:
                logger.error(f"Error setting main branch: {e}")
        
        return {
            'success': True,
            'token': token.key,
            'user': {
                'id': user.id,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'role': role,
            },
            'branch': branch_info,
            'status': 200
        }
    
    def get_user_role(self, user):
        """Determine user role."""
        from apps.employees.models import Employee
        from apps.parents.models import Parent
        
        # Check if user is staff (school admin)
        if user.is_staff:
            return 'admin'
        
        # Try employee profile
        try:
            employee = user.employee_profile
            # Return job title or default to 'staff'
            return employee.job_title.lower() if employee.job_title else 'staff'
        except Employee.DoesNotExist:
            pass
        except AttributeError:
            pass
        
        # Try parent profile
        try:
            parent = user.parent_profile
            return 'parent'
        except Parent.DoesNotExist:
            pass
        except AttributeError:
            pass
        
        # Default to student
        return 'student'
    
    def get_user_branch(self, user, role):
        """Get user's branch."""
        from apps.employees.models import Employee
        from apps.parents.models import Parent
        from apps.branches.models import Branch
        
        try:
            # Check employee profile (for staff/teachers/admin)
            if hasattr(user, 'employee_profile'):
                employee = user.employee_profile
                if employee.branch:
                    return {
                        'id': employee.branch.id,
                        'name': employee.branch.name,
                        'code': employee.branch.code,
                        'is_main': employee.branch.is_main
                    }
            
            # Check parent profile
            if role == 'parent' and hasattr(user, 'parent_profile'):
                parent = user.parent_profile
                if parent.branch:
                    return {
                        'id': parent.branch.id,
                        'name': parent.branch.name,
                        'code': parent.branch.code,
                        'is_main': parent.branch.is_main
                    }
        except Exception as e:
            logger.warning(f"Error getting user branch: {e}")
        
        # Fallback to main branch
        try:
            main_branch = Branch.objects.filter(is_main=True, is_active=True).first()
            if main_branch:
                return {
                    'id': main_branch.id,
                    'name': main_branch.name,
                    'code': main_branch.code,
                    'is_main': main_branch.is_main
                }
        except Exception as e:
            logger.error(f"Error getting main branch: {e}")
        
        return None