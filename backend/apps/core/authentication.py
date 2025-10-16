import uuid
import logging
from datetime import timedelta
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.core.cache import cache
from django.utils import timezone
from rest_framework.authtoken.models import Token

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
        user = authenticate(username=email, password=password)
        if not user:
            return {'error': 'Invalid credentials', 'status': 401}

        otp_settings, _ = SchoolUserOTP.objects.get_or_create(
            user=user,
            defaults={'otp_enabled': True}
        )

        if otp_settings.is_locked():
            minutes = int((otp_settings.locked_until - timezone.now()).total_seconds() / 60)
            return {'error': f'Account locked. Try again in {minutes} minutes.', 'status': 403}

        temp_token = str(uuid.uuid4())
        cache.set(temp_token, user.id, timeout=300)

        # Use authenticator if enabled and not forcing email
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

        # Otherwise, send email OTP
        otp_code = SchoolOTPCode.generate_code()
        SchoolOTPCode.objects.create(
            user=user,
            code=otp_code,
            expires_at=timezone.now() + timedelta(minutes=10)
        )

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
        from apps.branches.models import Branch

        user_id = cache.get(temp_token)
        if not user_id:
            return {'error': 'Session expired. Please login again.', 'status': 401}

        try:
            user = User.objects.get(id=user_id)
            otp_settings = SchoolUserOTP.objects.get(user=user)
        except (User.DoesNotExist, SchoolUserOTP.DoesNotExist):
            return {'error': 'Invalid session', 'status': 401}

        otp_valid = False
        used_method = None

        # Try Email OTP first
        try:
            otp = SchoolOTPCode.objects.get(
                user=user,
                code=otp_code,
                used=False,
                expires_at__gt=timezone.now()
            )
            otp.used = True
            otp.save()
            otp_valid = True
            used_method = 'email'
            logger.info(f"✅ Email OTP verified for {user.email}")
        except SchoolOTPCode.DoesNotExist:
            logger.info(f"Email OTP not found for {user.email}, trying authenticator...")

        # Try Authenticator if email OTP failed
        if not otp_valid and otp_settings.use_authenticator and otp_settings.authenticator_secret:
            if otp_settings.verify_otp(otp_code):
                otp_valid = True
                used_method = 'authenticator'
                logger.info(f"✅ Authenticator OTP verified for {user.email}")
            else:
                logger.warning(f"❌ Authenticator verification failed for {user.email}")

        if not otp_valid:
            otp_settings.failed_login_attempts += 1
            if otp_settings.failed_login_attempts >= 5:
                otp_settings.locked_until = timezone.now() + timedelta(minutes=15)
            otp_settings.save()
            logger.error(f"❌ All OTP verification failed for {user.email}")
            return {'error': 'Invalid OTP code', 'status': 401}

        logger.info(f"🎉 Login successful for {user.email} using {used_method}")

        otp_settings.failed_login_attempts = 0
        otp_settings.last_login = timezone.now()
        otp_settings.save()

        cache.delete(temp_token)

        token, _ = Token.objects.get_or_create(user=user)

        role = self.get_user_role(user)
        branch_info = self.get_user_branch(user, role)

        # Set active branch in cache
        if branch_info:
            cache.set(f'user_branch_{user.id}', branch_info['id'], timeout=None)
            logger.info(f"Set active branch for user {user.email}: {branch_info['name']}")
        else:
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

        if user.is_staff:
            try:
                employee = user.employee_profile
                return employee.employee_type
            except Employee.DoesNotExist:
                return 'admin'

        try:
            employee = user.employee_profile
            return employee.employee_type
        except Employee.DoesNotExist:
            pass

        try:
            parent = user.parent_profile
            return 'parent'
        except Parent.DoesNotExist:
            pass

        return 'student'

    def get_user_branch(self, user, role):
        """Get user's branch."""
        from apps.employees.models import Employee
        from apps.parents.models import Parent
        from apps.branches.models import Branch

        try:
            if role in ['teacher', 'admin', 'support', 'other']:
                employee = user.employee_profile
                if employee.branch:
                    return {
                        'id': employee.branch.id,
                        'name': employee.branch.name,
                        'code': employee.branch.code,
                        'is_main': employee.branch.is_main
                    }
            elif role == 'parent':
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
