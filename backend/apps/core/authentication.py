from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.core.cache import cache
from django.utils import timezone
from datetime import timedelta
from rest_framework.authtoken.models import Token
import uuid

# NEW IMPORT REQUIRED FOR BRANCH LOOKUP/FALLBACK
from apps.branches.models import Branch 

from apps.settings.models import SchoolUserOTP, SchoolOTPCode
from apps.superadmin.services import EmailService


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
    
    def login_step1(self, email, password):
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
        
        # Authenticator users
        if otp_settings.use_authenticator:
            return {
                'success': True,
                'message': 'Enter code from authenticator app',
                'temp_token': temp_token,
                'method': 'authenticator',
                'has_authenticator': True,
                'status': 200
            }
        
        # Email OTP
        otp_code = SchoolOTPCode.generate_code()
        SchoolOTPCode.objects.create(
            user=user,
            code=otp_code,
            expires_at=timezone.now() + timedelta(minutes=5)
        )
        
        # Send email using the SAME service as platform admin
        self.email_service.send_otp_email(user.email, otp_code)
        
        return {
            'success': True,
            'message': 'OTP sent to your email',
            'temp_token': temp_token,
            'method': 'email',
            'has_authenticator': False,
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
        
        # Verify OTP
        otp_valid = False
        
        if otp_settings.use_authenticator:
            otp_valid = otp_settings.verify_otp(otp_code)
        else:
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
            except SchoolOTPCode.DoesNotExist:
                otp_valid = False
        
        if not otp_valid:
            # Increment failed attempts
            otp_settings.failed_login_attempts += 1
            if otp_settings.failed_login_attempts >= 5:
                otp_settings.locked_until = timezone.now() + timedelta(minutes=15)
            otp_settings.save()
            
            return {'error': 'Invalid OTP code', 'status': 401}
        
        # Success - reset attempts
        otp_settings.failed_login_attempts = 0
        otp_settings.last_login = timezone.now()
        otp_settings.save()
        
        # Delete temp token
        cache.delete(temp_token)
        
        # Create auth token
        token, _ = Token.objects.get_or_create(user=user)
        
        # Generate session token (used by your system, not Django session)
        session_token = str(uuid.uuid4())
        cache.set(f'session_{session_token}', user.id, timeout=None)

        # --- START FIX 4: SET ACTIVE BRANCH IN CACHE ---
        active_branch = None
        
        # 1. Try to get user's branch from profiles
        try:
            # Check Employee profile (Admin/Teacher/Staff)
            if hasattr(user, 'employee_profile') and user.employee_profile.branch:
                active_branch = user.employee_profile.branch
            # Check Parent profile (for users who are parents)
            elif hasattr(user, 'parent_profile') and user.parent_profile.branch:
                active_branch = user.parent_profile.branch
            # You may add student_profile here if students are also linked to a branch
        except Exception:
            # Fail silently if relationship errors occur
            pass

        # 2. Fallback to main branch if no specific branch is found
        if not active_branch:
            # Default to main branch
            active_branch = Branch.objects.filter(is_main=True, is_active=True).first()

        # 3. Store the active branch ID in cache tied to the user ID
        if active_branch:
            cache.set(f'user_branch_{user.id}', active_branch.id, timeout=None)
        # --- END FIX 4: SET ACTIVE BRANCH IN CACHE ---

        
        # Get role and branch (using existing helper for response data)
        role = self.get_user_role(user)
        branch = self.get_user_branch(user, role)
        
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
            'branch': branch,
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
        
        try:
            if role in ['teacher', 'admin', 'support', 'other']:
                employee = user.employee_profile
                return {
                    'id': employee.branch.id,
                    'name': employee.branch.name,
                    'code': employee.branch.code,
                    'is_main': employee.branch.is_main
                }
            elif role == 'parent':
                parent = user.parent_profile
                return {
                    'id': parent.branch.id,
                    'name': parent.branch.name,
                    'code': parent.branch.code,
                    'is_main': parent.branch.is_main
                }
        except:
            pass
        
        return None