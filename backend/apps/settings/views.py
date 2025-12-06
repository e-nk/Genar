from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.utils.decorators import method_decorator
from django.core.cache import cache
from django.utils import timezone
from django.db import transaction
from django.db import models
from datetime import timedelta
from django_ratelimit.decorators import ratelimit
from apps.core.authentication import SchoolAuthenticationService
import uuid

from .models import SchoolUserOTP, SchoolOTPCode
from apps.employees.models import Employee
from apps.parents.models import Parent

from rest_framework.parsers import MultiPartParser, FormParser
from .serializers import SchoolSettingsSerializer, SchoolBrandingSerializer
from .models import SchoolSettings
from apps.branches.models import Branch

import logging
logger = logging.getLogger(__name__)

import pyotp
import qrcode
import io
import base64
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from .models import SchoolUserOTP


@method_decorator(ratelimit(key='ip', rate='5/m', method='POST', block=True), name='dispatch')
class SchoolLoginView(APIView):
    """Step 1: Email/Password → Generate OTP"""
    permission_classes = [AllowAny]
    
    def post(self, request):
        email = request.data.get('email')
        password = request.data.get('password')
        force_email = request.data.get('force_email', False)  # NEW: Allow forcing email OTP
        
        if not email or not password:
            return Response({
                'error': 'Email and password required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Authenticate user
        user = authenticate(username=email, password=password)
        
        if user is None:
            return Response({
                'error': 'Invalid credentials'
            }, status=status.HTTP_401_UNAUTHORIZED)
        
        # Get or create OTP settings
        otp_settings, created = SchoolUserOTP.objects.get_or_create(
            user=user,
            defaults={'otp_enabled': True}
        )
        
        # Check if account is locked
        if otp_settings.is_locked():
            minutes_left = int((otp_settings.locked_until - timezone.now()).total_seconds() / 60)
            return Response({
                'error': f'Account locked. Try again in {minutes_left} minutes.'
            }, status=status.HTTP_403_FORBIDDEN)
        
        # Generate temporary token for OTP verification
        temp_token = str(uuid.uuid4())
        cache.set(temp_token, user.id, timeout=300)  # 5 minutes
        
        # Check if user uses authenticator (and not forcing email)
        if otp_settings.use_authenticator and not force_email:
            # Return both options
            return Response({
                'success': True,
                'message': 'Choose verification method',
                'temp_token': temp_token,
                'method': 'choose',
                'has_authenticator': True,
                'has_email': True
            })
        
        # Generate and send email OTP
        otp_code = SchoolOTPCode.generate_code()
        SchoolOTPCode.objects.create(
            user=user,
            code=otp_code,
            expires_at=timezone.now() + timedelta(minutes=5)
        )
        
        # Send email using EmailService
        from apps.superadmin.services import EmailService
        email_service = EmailService()
        email_service.send_otp_email(user.email, otp_code)
        
        return Response({
            'success': True,
            'message': 'OTP sent to your email',
            'temp_token': temp_token,
            'method': 'email',
            'has_authenticator': otp_settings.use_authenticator
        })
      


@method_decorator(ratelimit(key='ip', rate='5/m', method='POST', block=True), name='dispatch')
class SchoolVerifyOTPView(APIView):
    """
    Step 2: Verify OTP code
    """
    permission_classes = [AllowAny]
    
    def post(self, request):
        temp_token = request.data.get('temp_token')
        otp_code = request.data.get('code')
        
        if not temp_token or not otp_code:
            return Response({
                'error': 'Temporary token and OTP code required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
      # Use shared auth service
        auth_service = SchoolAuthenticationService()
        result = auth_service.login_step2(temp_token, otp_code)
        
        status_code = result.pop('status', 200)
        
        response = Response(result, status=status_code)
        
        # Set cookie if successful
        if result.get('success') and result.get('token'):
            response.set_cookie(
                key='auth_token',
                value=result['token'],
                httponly=True,
                secure=True,
                samesite='Lax',
                max_age=3600 * 24 * 7
            )
        
        return response
    
    def get_user_role(self, user):
        """Determine user's role in the school."""
        # Check if school admin (is_staff)
        if user.is_staff:
                return 'admin'  # Fallback for staff without employee profile
        
        # Check if employee
        try:
            employee = user.employee_profile
            return employee.job_title.lower() if employee.job_title else 'staff'  # 'teacher', 'admin', 'support', 'other'
        except (Employee.DoesNotExist, AttributeError):
            pass
        
        # Check if parent
        try:
            parent = user.parent_profile
            return 'parent'
        except (Parent.DoesNotExist, AttributeError):
            pass
        
        # Default to student
        return 'student'
    
    def get_user_branch(self, user, role):
        """Get user's branch information."""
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


class SchoolLogoutView(APIView):
    """School user logout."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user_id = request.user.id

        # Delete auth token
        request.user.auth_token.delete()

        # Clear branch cache to prevent stale branch on next login
        cache.delete(f'user_branch_{user_id}')

        # Clear session
        if hasattr(request, 'session'):
            request.session.flush()

        response = Response({
            'success': True,
            'message': 'Logged out successfully'
        })
        response.delete_cookie('auth_token')

        return response


class SchoolProfileView(APIView):
    """Get current school user's profile."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        user = request.user
        
        # Get OTP settings
        otp_settings, _ = SchoolUserOTP.objects.get_or_create(user=user)
        
        # Determine role
        role = SchoolVerifyOTPView().get_user_role(user)
        branch_info = SchoolVerifyOTPView().get_user_branch(user, role)
        
        return Response({
            'id': user.id,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'role': role,
            'branch': branch_info,
            'otp_enabled': otp_settings.otp_enabled,
            'use_authenticator': otp_settings.use_authenticator,
        })


class SchoolDashboardView(APIView):
    """School dashboard - different views based on role."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        user = request.user
        role = SchoolVerifyOTPView().get_user_role(user)
        branch = SchoolVerifyOTPView().get_user_branch(user, role)
        
        if role in ['admin', 'teacher']:
            return self.get_staff_dashboard(user, role, branch)
        elif role == 'parent':
            return self.get_parent_dashboard(user, branch)
        elif role == 'student':
            return self.get_student_dashboard(user, branch)
        
        return Response({'error': 'Unknown role'}, status=400)
    
    def get_staff_dashboard(self, user, role, branch):
        """Dashboard for teachers and admins."""
        from apps.students.models import Student
        from apps.employees.models import Employee
        from apps.academics.models import Class
        
        branch_id = branch['id'] if branch else None
        
        # Branch-filtered stats
        total_students = Student.objects.filter(
            branch_id=branch_id, 
            status='active'
        ).count() if branch_id else 0
        
        total_teachers = Employee.objects.filter(
            branch_id=branch_id,
            job_title__icontains='teacher',
            is_active=True
        ).count() if branch_id else 0
        
        total_classes = Class.objects.filter(
            branch_id=branch_id,
            is_active=True
        ).count() if branch_id else 0
        
        return Response({
            'role': role,
            'branch': branch,
            'stats': {
                'total_students': total_students,
                'total_teachers': total_teachers,
                'total_classes': total_classes,
            }
        })
    
    def get_parent_dashboard(self, user, branch):
        """Dashboard for parents."""
        from apps.parents.models import StudentParent
        
        try:
            parent = user.parent_profile
            children = StudentParent.objects.filter(parent=parent).select_related('student')
            
            return Response({
                'role': 'parent',
                'branch': branch,
                'children': [{
                    'id': sp.student.id,
                    'name': sp.student.full_name,
                    'admission_number': sp.student.admission_number,
                    'class': sp.student.current_class.name if sp.student.current_class else None,
                    'relationship': sp.relationship
                } for sp in children]
            })
        except:
            return Response({'error': 'Parent profile not found'}, status=404)
    
    def get_student_dashboard(self, user, branch):
        """Dashboard for students."""
        return Response({
            'role': 'student',
            'branch': branch,
            'message': 'Student portal coming soon'
        })
    
class SchoolSettingsView(APIView):
    """
    Get and update school settings.
    Only accessible to school admins.
    """
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    
    def get(self, request):
        """Get current school settings."""
        try:
            # Get user's branch
            auth_service = SchoolAuthenticationService()
            role = auth_service.get_user_role(request.user)
            branch_info = auth_service.get_user_branch(request.user, role)
            
            if not branch_info:
                return Response({
                    'error': 'No branch associated with user'
                }, status=status.HTTP_404_NOT_FOUND)
            
            branch = Branch.objects.get(id=branch_info['id'])
            
            # Get or create settings for this branch
            settings, created = SchoolSettings.objects.get_or_create(
                branch=branch,
                defaults={
                    'primary_color': '#0F1932',
                    'secondary_color': '#24326B',
                    'accent_color': '#EFF6FF',
                }
            )
            
            serializer = SchoolSettingsSerializer(settings)
            return Response(serializer.data)
            
        except Branch.DoesNotExist:
            return Response({
                'error': 'Branch not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def patch(self, request):
        """Update school settings."""
        try:
            # Get user's branch
            auth_service = SchoolAuthenticationService()
            role = auth_service.get_user_role(request.user)
            
            # Only admins can update settings
            if role not in ['admin']:
                return Response({
                    'error': 'Only school admins can update settings'
                }, status=status.HTTP_403_FORBIDDEN)
            
            branch_info = auth_service.get_user_branch(request.user, role)
            if not branch_info:
                return Response({
                    'error': 'No branch associated with user'
                }, status=status.HTTP_404_NOT_FOUND)
            
            branch = Branch.objects.get(id=branch_info['id'])
            settings, created = SchoolSettings.objects.get_or_create(branch=branch)
            
            serializer = SchoolSettingsSerializer(
                settings, 
                data=request.data, 
                partial=True
            )
            
            if serializer.is_valid():
                try:
                    # The file save happens here
                    settings_instance = serializer.save() 
                    logger.info(f"Settings saved. Logo: {settings_instance.school_logo}")
                    return Response(serializer.data)
                except Exception as e:
                    # Log the exact exception from the S3 backend
                    logger.error(f"R2 Upload Failed: {e}", exc_info=True)
                    return Response({
                        'error': 'Failed to upload media files',
                        'detail': str(e)
                    }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Branch.DoesNotExist:
            return Response({
                'error': 'Branch not found'
            }, status=status.HTTP_404_NOT_FOUND)


class SchoolBrandingView(APIView):
    """
    Get school branding for login page (public endpoint).
    Anyone can access this to get branding for a specific school.
    """
    permission_classes = [AllowAny]
    
    def get(self, request):
        """
        Get school branding based on X-Tenant header.
        Used by login page to show school logo/colors.
        """
        # Get tenant from header
        tenant_identifier = request.META.get('HTTP_X_TENANT')
        
        if not tenant_identifier:
            return Response({
                'error': 'School identifier required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Get main branch for this school
            main_branch = Branch.objects.get(is_main=True)
            
            # Get settings
            settings = SchoolSettings.objects.filter(branch=main_branch).first()
            
            branding_data = {
                'school_name': main_branch.name.replace(' - Main', ''),
                'school_logo_url': settings.school_logo.url if settings and settings.school_logo else None,
                'school_favicon_url': settings.school_favicon.url if settings and settings.school_favicon else None,
                # Core brand colors (only these exist now)
                'primary_color': settings.primary_color if settings else '#1E293B',
                'secondary_color': settings.secondary_color if settings else '#24326B',
                'accent_color': settings.accent_color if settings else '#D0E76A',
                # Button colors
                'button_primary_bg': settings.button_primary_bg if settings else '#24326B',
                'button_primary_text': settings.button_primary_text if settings else '#FFFFFF',
                'button_secondary_bg': settings.button_secondary_bg if settings else '#F1F5F9',
                'button_secondary_text': settings.button_secondary_text if settings else '#24326B',
                # Typography colors
                'heading_color': settings.heading_color if settings else '#1E293B',
                'subheading_color': settings.subheading_color if settings else '#475569',
                'body_text_color': settings.body_text_color if settings else '#64748B',
                # UI element colors
                'card_header_bg': settings.card_header_bg if settings else '#D0E76A',
                'card_header_text': settings.card_header_text if settings else '#1E293B',
            }
            
            serializer = SchoolBrandingSerializer(branding_data)
            return Response(serializer.data)
            
        except Branch.DoesNotExist:
            return Response({
                'error': 'School not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
class SetupAuthenticatorView(APIView):
    """Generate QR code and secret for authenticator app setup."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        user = request.user
        
        # Get or create OTP settings
        otp_settings, created = SchoolUserOTP.objects.get_or_create(user=user)
        
        # Generate new secret
        secret = otp_settings.generate_authenticator_secret()
        
        # Generate QR code URI
        totp = pyotp.TOTP(secret)
        uri = totp.provisioning_uri(
            name=user.email,
            issuer_name="EskolHub School"
        )
        
        return Response({
            'secret': secret,
            'qr_code': uri,
        })


class VerifyAuthenticatorView(APIView):
    """Verify authenticator code and enable authenticator."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        user = request.user
        code = request.data.get('code')
        
        if not code:
            return Response({
                'error': 'Verification code required'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            otp_settings = SchoolUserOTP.objects.get(user=user)
        except SchoolUserOTP.DoesNotExist:
            return Response({
                'error': 'Authenticator not set up'
            }, status=status.HTTP_404_NOT_FOUND)
        
        # Verify the code
        if otp_settings.verify_otp(code):
            # Enable authenticator
            otp_settings.use_authenticator = True
            otp_settings.otp_enabled = True
            otp_settings.save()
            
            return Response({
                'success': True,
                'message': 'Authenticator app enabled successfully'
            })
        else:
            return Response({
                'error': 'Invalid verification code'
            }, status=status.HTTP_400_BAD_REQUEST)


class DisableAuthenticatorView(APIView):
    """Disable authenticator app for user."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        user = request.user
        
        try:
            otp_settings = SchoolUserOTP.objects.get(user=user)
            otp_settings.use_authenticator = False
            otp_settings.authenticator_secret = ''
            otp_settings.save()
            
            return Response({
                'success': True,
                'message': 'Authenticator app disabled'
            })
        except SchoolUserOTP.DoesNotExist:
            return Response({
                'error': 'OTP settings not found'
            }, status=status.HTTP_404_NOT_FOUND)


class GetAuthenticatorStatusView(APIView):
    """Get current authenticator status for user."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        user = request.user
        
        try:
            otp_settings = SchoolUserOTP.objects.get(user=user)
            return Response({
                'use_authenticator': otp_settings.use_authenticator,
                'otp_enabled': otp_settings.otp_enabled,
            })
        except SchoolUserOTP.DoesNotExist:
            return Response({
                'use_authenticator': False,
                'otp_enabled': False,
            })
        
class SchoolBranchesView(APIView):
    """Get all branches for current school."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """List all branches."""
        from apps.branches.models import Branch
        
        branches = Branch.objects.filter(is_active=True).order_by('name')
        
        return Response({
            'branches': [{
                'id': branch.id,
                'name': branch.name,
                'code': branch.code,
                'is_main': branch.is_main,
            } for branch in branches]
        })


class SwitchBranchView(APIView):
    """Switch user's active branch (for multi-branch schools)."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        branch_id = request.data.get('branch_id')

        if not branch_id:
            return Response({
                'error': 'Branch ID required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            from apps.branches.models import Branch
            from django.core.cache import cache

            branch = Branch.objects.get(id=branch_id, is_active=True)

            # Update user's current branch in session AND cache
            request.session['active_branch_id'] = branch.id
            cache.set(f'user_branch_{request.user.id}', branch.id, timeout=None)

            return Response({
                'success': True,
                'branch': {
                    'id': branch.id,
                    'name': branch.name,
                    'code': branch.code,
                    'is_main': branch.is_main,
                }
            })

        except Branch.DoesNotExist:
            return Response({
                'error': 'Branch not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
class SchoolInfoView(APIView):
    """Get school information for reports and headers."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get school settings."""
        from apps.tenants.models import School
        from django.db import connection
        
        # Get current school from schema
        schema_name = connection.schema_name
        
        # Get active branch from request
        branch = getattr(request, 'active_branch', None)
        
        try:
            school = School.objects.get(schema_name=schema_name)
            
            # Get school settings for the active branch
            school_settings = None
            if branch:
                try:
                    school_settings = SchoolSettings.objects.get(branch=branch)
                except SchoolSettings.DoesNotExist:
                    pass
            
            # If no settings found, try to get any settings (fallback)
            if not school_settings:
                school_settings = SchoolSettings.objects.first()
            
            if school_settings:
                return Response({
                    'name': school.name,
                    'logo': school_settings.school_logo.url if school_settings.school_logo else None,
                    'email': school_settings.school_email or '',
                    'phone': school_settings.school_phone or '',
                    'address': school_settings.school_address or '',
                    'website': school_settings.school_website or '',
                    'motto': school_settings.school_motto or '',
                })
            else:
                # No settings found at all, return defaults
                return Response({
                    'name': school.name,
                    'logo': None,
                    'email': '',
                    'phone': '',
                    'address': '',
                    'website': '',
                    'motto': '',
                })
                
        except School.DoesNotExist:
            return Response({
                'error': 'School not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            # Catch any other errors and return safe defaults
            return Response({
                'name': 'School',
                'logo': None,
                'email': '',
                'phone': '',
                'address': '',
                'website': '',
                'motto': '',
            })

# ===== PROFILE VIEWS =====

class ChangePasswordView(APIView):
    """Allow users to change their password."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        current_password = request.data.get('current_password')
        new_password = request.data.get('new_password')

        if not current_password or not new_password:
            return Response({
                'error': 'Both current and new password are required'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Verify current password
        if not request.user.check_password(current_password):
            return Response({
                'error': 'Current password is incorrect'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate new password strength
        if len(new_password) < 8:
            return Response({
                'error': 'New password must be at least 8 characters long'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Set new password
        request.user.set_password(new_password)
        request.user.save()

        logger.info(f"Password changed for user {request.user.email}")

        return Response({
            'message': 'Password changed successfully'
        }, status=status.HTTP_200_OK)


class ForgotPasswordView(APIView):
    """Request password reset - sends OTP to email."""
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')

        if not email:
            return Response({
                'error': 'Email is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Find user by email
            user = User.objects.get(email=email, is_active=True)

            # Get or create OTP settings
            otp_settings, created = SchoolUserOTP.objects.get_or_create(
                user=user,
                defaults={'otp_enabled': True}
            )

            # Check if account is locked
            if otp_settings.is_locked():
                minutes_left = int((otp_settings.locked_until - timezone.now()).total_seconds() / 60)
                return Response({
                    'error': f'Too many attempts. Try again in {minutes_left} minutes.'
                }, status=status.HTTP_429_TOO_MANY_REQUESTS)

            # Generate temporary token for password reset
            temp_token = str(uuid.uuid4())
            cache.set(f'password_reset_{temp_token}', user.id, timeout=900)  # 15 minutes

            # Generate and send OTP code
            otp_code = SchoolOTPCode.generate_code()
            SchoolOTPCode.objects.create(
                user=user,
                code=otp_code,
                expires_at=timezone.now() + timedelta(minutes=10)
            )

            # Send password reset email
            try:
                from apps.superadmin.services import EmailService
                EmailService.send_password_reset_email(
                    to_email=user.email,
                    user_name=user.first_name or user.email,
                    otp_code=otp_code
                )
                logger.info(f"Password reset OTP sent to {user.email}")
            except Exception as e:
                logger.error(f"Failed to send password reset email: {str(e)}")
                return Response({
                    'error': 'Failed to send reset email. Please try again.'
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

            return Response({
                'success': True,
                'message': 'Password reset code sent to your email',
                'temp_token': temp_token
            })

        except User.DoesNotExist:
            # Don't reveal if email exists or not (security best practice)
            return Response({
                'success': True,
                'message': 'If an account exists with this email, you will receive a password reset code',
                'temp_token': str(uuid.uuid4())  # Fake token to prevent email enumeration
            })


class VerifyResetOTPView(APIView):
    """Verify OTP code for password reset."""
    permission_classes = [AllowAny]

    def post(self, request):
        temp_token = request.data.get('temp_token')
        otp_code = request.data.get('otp_code')

        if not all([temp_token, otp_code]):
            return Response({
                'error': 'Temp token and OTP code are required'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Get user from temp token
        user_id = cache.get(f'password_reset_{temp_token}')
        if not user_id:
            return Response({
                'error': 'Invalid or expired reset token'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(id=user_id, is_active=True)
        except User.DoesNotExist:
            return Response({
                'error': 'User not found'
            }, status=status.HTTP_404_NOT_FOUND)

        # Verify OTP code (but don't mark as used yet)
        otp_record = SchoolOTPCode.objects.filter(
            user=user,
            code=otp_code,
            used=False,
            expires_at__gt=timezone.now()
        ).first()

        if not otp_record:
            # Track failed attempt
            try:
                otp_settings = SchoolUserOTP.objects.get(user=user)
                otp_settings.failed_login_attempts += 1
                otp_settings.save()
            except SchoolUserOTP.DoesNotExist:
                pass

            return Response({
                'error': 'Invalid or expired OTP code'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Reset failed attempts on successful verification
        try:
            otp_settings = SchoolUserOTP.objects.get(user=user)
            otp_settings.failed_login_attempts = 0
            otp_settings.save()
        except SchoolUserOTP.DoesNotExist:
            pass

        logger.info(f"OTP verified for password reset: {user.email}")

        return Response({
            'success': True,
            'message': 'OTP verified successfully. You can now set your new password.'
        })


class ResetPasswordView(APIView):
    """Reset password after OTP verification."""
    permission_classes = [AllowAny]

    def post(self, request):
        temp_token = request.data.get('temp_token')
        otp_code = request.data.get('otp_code')
        new_password = request.data.get('new_password')

        if not all([temp_token, otp_code, new_password]):
            return Response({
                'error': 'All fields are required'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate password strength
        if len(new_password) < 8:
            return Response({
                'error': 'Password must be at least 8 characters long'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Get user from temp token
        user_id = cache.get(f'password_reset_{temp_token}')
        if not user_id:
            return Response({
                'error': 'Invalid or expired reset token'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(id=user_id, is_active=True)
        except User.DoesNotExist:
            return Response({
                'error': 'User not found'
            }, status=status.HTTP_404_NOT_FOUND)

        # Verify OTP code
        otp_record = SchoolOTPCode.objects.filter(
            user=user,
            code=otp_code,
            used=False,
            expires_at__gt=timezone.now()
        ).first()

        if not otp_record:
            # Track failed attempt
            try:
                otp_settings = SchoolUserOTP.objects.get(user=user)
                otp_settings.failed_login_attempts += 1
                otp_settings.save()
            except SchoolUserOTP.DoesNotExist:
                pass

            return Response({
                'error': 'Invalid or expired OTP code'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Mark OTP as used
        otp_record.used = True
        otp_record.save()

        # Reset password
        user.set_password(new_password)
        user.save()

        # Clear temp token
        cache.delete(f'password_reset_{temp_token}')

        # Reset failed attempts
        try:
            otp_settings = SchoolUserOTP.objects.get(user=user)
            otp_settings.failed_login_attempts = 0
            otp_settings.save()
        except SchoolUserOTP.DoesNotExist:
            pass

        logger.info(f"Password reset successful for user {user.email}")

        return Response({
            'success': True,
            'message': 'Password reset successfully. You can now login with your new password.'
        })


class MyChildrenView(APIView):
    """Get list of children linked to the current user."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            from apps.employees.models import EmployeeStudentLink
            from apps.students.models import Student
            
            user = request.user
            linked_students = []

            # Check if user is an employee and get their linked students
            try:
                employee = Employee.objects.get(user=user)
                
                # Get all linked students for this employee across all branches
                links = EmployeeStudentLink.objects.filter(
                    employee=employee
                ).select_related('student', 'student__classroom', 'student__classroom__branch')

                for link in links:
                    student = link.student
                    
                    # Calculate account balance
                    balance = 0
                    try:
                        from apps.finance.models import Invoice, Receipt
                        total_invoiced = Invoice.objects.filter(
                            student=student
                        ).aggregate(total=models.Sum('amount'))['total'] or 0
                        
                        total_paid = Receipt.objects.filter(
                            student=student
                        ).aggregate(total=models.Sum('amount'))['total'] or 0
                        
                        balance = total_paid - total_invoiced
                    except:
                        pass

                    linked_students.append({
                        'id': link.id,
                        'student_id': student.id,
                        'student_name': f"{student.first_name} {student.last_name}",
                        'student_admission_number': student.admission_number,
                        'student_profile_picture': student.profile_picture.url if student.profile_picture else None,
                        'student_gender': student.gender,
                        'account_balance': float(balance),
                        'relationship': link.relationship,
                        'branch_name': student.classroom.branch.name if student.classroom and student.classroom.branch else None,
                    })

            except Employee.DoesNotExist:
                pass

            return Response({
                'linked_students': linked_students
            }, status=status.HTTP_200_OK)

        except Exception as e:
            logger.error(f"Error fetching linked students: {str(e)}")
            return Response({
                'error': 'Failed to fetch linked students',
                'linked_students': []
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ValidateInviteTokenView(APIView):
    """Validate an employee invite token."""
    permission_classes = [AllowAny]

    def get(self, request, token):
        """Validate invite token and return employee info."""
        from apps.employees.models import EmployeeInviteToken

        try:
            invite = EmployeeInviteToken.objects.select_related('employee', 'employee__branch').get(token=token)

            if not invite.is_valid:
                if invite.used:
                    return Response({
                        'valid': False,
                        'error': 'This invite link has already been used. Please login with your email and password.'
                    }, status=status.HTTP_400_BAD_REQUEST)
                else:
                    return Response({
                        'valid': False,
                        'error': 'This invite link has expired. Please contact your administrator to resend the invite.'
                    }, status=status.HTTP_400_BAD_REQUEST)

            employee = invite.employee

            return Response({
                'valid': True,
                'employee': {
                    'first_name': employee.first_name,
                    'last_name': employee.last_name,
                    'email': employee.email,
                    'job_title': employee.job_title,
                    'branch_name': employee.branch.name if employee.branch else None,
                }
            })

        except EmployeeInviteToken.DoesNotExist:
            return Response({
                'valid': False,
                'error': 'Invalid invite link. Please check the link or contact your administrator.'
            }, status=status.HTTP_404_NOT_FOUND)


class SetupPasswordView(APIView):
    """Set up password using invite token."""
    permission_classes = [AllowAny]

    def post(self, request, token):
        """Set password for employee using invite token."""
        from apps.employees.models import EmployeeInviteToken

        password = request.data.get('password')
        confirm_password = request.data.get('confirm_password')

        # Validate input
        if not password or not confirm_password:
            return Response({
                'error': 'Password and confirm password are required'
            }, status=status.HTTP_400_BAD_REQUEST)

        if password != confirm_password:
            return Response({
                'error': 'Passwords do not match'
            }, status=status.HTTP_400_BAD_REQUEST)

        if len(password) < 8:
            return Response({
                'error': 'Password must be at least 8 characters long'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            invite = EmployeeInviteToken.objects.select_related('employee', 'employee__user').get(token=token)

            if not invite.is_valid:
                if invite.used:
                    return Response({
                        'error': 'This invite link has already been used. Please login with your email and password.'
                    }, status=status.HTTP_400_BAD_REQUEST)
                else:
                    return Response({
                        'error': 'This invite link has expired. Please contact your administrator to resend the invite.'
                    }, status=status.HTTP_400_BAD_REQUEST)

            employee = invite.employee

            # Employee must have a user account
            if not employee.user:
                return Response({
                    'error': 'No user account found. Please contact your administrator.'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Set the new password
            employee.user.set_password(password)
            employee.user.save()

            # Mark invite as used
            invite.used = True
            invite.used_at = timezone.now()
            invite.save()

            logger.info(f"Password setup successful for employee {employee.email}")

            return Response({
                'success': True,
                'message': 'Password set successfully! You can now login with your email and new password.',
                'email': employee.email
            })

        except EmployeeInviteToken.DoesNotExist:
            return Response({
                'error': 'Invalid invite link. Please check the link or contact your administrator.'
            }, status=status.HTTP_404_NOT_FOUND)


class ResendInviteView(APIView):
    """Resend invite email to an employee."""
    permission_classes = [IsAuthenticated]

    def post(self, request, employee_id):
        """Resend invite email to employee."""
        from apps.employees.models import Employee, EmployeeInviteToken
        from datetime import timedelta
        from django.db import connection

        # Check permission
        if not request.user.is_staff and not request.user.has_permission('update_staff'):
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            employee = Employee.objects.get(id=employee_id)

            if not employee.user:
                return Response({
                    'error': 'Employee does not have a user account. Create one first.'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Invalidate existing tokens
            EmployeeInviteToken.objects.filter(employee=employee, used=False).update(used=True)

            # Generate new invite token
            token = EmployeeInviteToken.generate_token()
            expires_at = timezone.now() + timedelta(days=7)

            invite = EmployeeInviteToken.objects.create(
                employee=employee,
                token=token,
                expires_at=expires_at
            )

            # Build setup URL
            tenant_schema = connection.schema_name
            if tenant_schema == 'public':
                tenant_schema = 'demo'

            from django.conf import settings as django_settings
            if hasattr(django_settings, 'FRONTEND_BASE_DOMAIN'):
                base_domain = django_settings.FRONTEND_BASE_DOMAIN
                setup_url = f"https://{tenant_schema}.{base_domain}/setup-password/{token}"
            else:
                setup_url = f"http://{tenant_schema}.localhost:3000/setup-password/{token}"

            # Get school name
            school_name = employee.branch.name if employee.branch else None

            # Send invite email
            from apps.superadmin.services import EmailService
            email_sent = EmailService.send_employee_invite_email(
                to_email=employee.email,
                employee_name=employee.first_name,
                setup_url=setup_url,
                school_name=school_name
            )

            if email_sent:
                logger.info(f"Invite email resent to {employee.email}")
                return Response({
                    'success': True,
                    'message': f'Invite email sent to {employee.email}'
                })
            else:
                return Response({
                    'error': 'Failed to send invite email. Please try again.'
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        except Employee.DoesNotExist:
            return Response({
                'error': 'Employee not found'
            }, status=status.HTTP_404_NOT_FOUND)
