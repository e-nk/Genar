from asyncio.log import logger
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.utils import timezone
from django_ratelimit.decorators import ratelimit
from django.utils.decorators import method_decorator
from django.core.cache import cache
from django.db.models import Count, Sum, Q
from datetime import datetime, timedelta
from rest_framework.decorators import api_view, permission_classes
from django.conf import settings
from .serializers import CreateSchoolSerializer
from apps.tenants.models import School, Domain
from django.contrib.auth.models import User
from django.db import connection
import pyotp

from django.db import transaction
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

from .models import SuperAdminUser, OTPCode
from .services import EmailService
from .serializers import SuperAdminUserSerializer

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    """Simple health check endpoint."""
    return Response({
        'status': 'ok',
        'service': 'E-Skolhub Backend',
        'timestamp': timezone.now().isoformat()
    })

@csrf_exempt
def cors_test(request):
    """Test CORS configuration."""
    return JsonResponse({
        'message': 'CORS is working',
        'origin': request.META.get('HTTP_ORIGIN', 'No origin'),
        'method': request.method
    })


@method_decorator(ratelimit(key='ip', rate='5/m', method='POST', block=True), name='dispatch')
class LoginView(APIView):
    """
    Step 1: Email + Password authentication.
    Returns available 2FA methods for the user.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email')
        password = request.data.get('password')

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

        # Check if user is super admin
        try:
            admin_user = user.superadminuser
            if not admin_user.is_super_admin:
                return Response({
                    'error': 'Not authorized'
                }, status=status.HTTP_403_FORBIDDEN)
        except SuperAdminUser.DoesNotExist:
            return Response({
                'error': 'Not a platform user'
            }, status=status.HTTP_403_FORBIDDEN)

        # Check if account is locked
        if admin_user.locked_until and admin_user.locked_until > timezone.now():
            return Response({
                'error': 'Account temporarily locked. Try again later.'
            }, status=status.HTTP_403_FORBIDDEN)

        # Generate temporary session token
        temp_token = f"temp_{user.id}_{timezone.now().timestamp()}"
        cache.set(temp_token, user.id, timeout=300)  # 5 minutes

        # Check if user has authenticator enabled
        has_authenticator = admin_user.use_authenticator and admin_user.otp_enabled

        # Return available methods (don't send OTP yet - let user choose)
        return Response({
            'success': True,
            'message': 'Authentication successful. Choose verification method.',
            'temp_token': temp_token,
            'has_authenticator': has_authenticator
        })


@method_decorator(ratelimit(key='ip', rate='10/m', method='POST', block=True), name='dispatch')
class RequestOTPView(APIView):
    """
    Step 2: Request OTP for chosen method.
    Only sends email OTP if method is 'email'.
    Authenticator doesn't need to send anything.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        temp_token = request.data.get('temp_token')
        method = request.data.get('method')  # 'email' or 'authenticator'

        if not temp_token or not method:
            return Response({
                'error': 'Temporary token and method required'
            }, status=status.HTTP_400_BAD_REQUEST)

        if method not in ['email', 'authenticator']:
            return Response({
                'error': 'Invalid method. Use: email or authenticator'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Verify temp token
        user_id = cache.get(temp_token)
        if not user_id:
            return Response({
                'error': 'Session expired. Please login again.'
            }, status=status.HTTP_401_UNAUTHORIZED)

        try:
            user = User.objects.get(id=user_id)
            admin_user = user.superadminuser
        except (User.DoesNotExist, SuperAdminUser.DoesNotExist):
            return Response({
                'error': 'Invalid session'
            }, status=status.HTTP_401_UNAUTHORIZED)

        # Send OTP if email method
        if method == 'email':
            EmailService.create_email_otp(user)
            return Response({
                'success': True,
                'message': 'OTP sent to your email'
            })

        # For authenticator, just confirm it's ready
        elif method == 'authenticator':
            if not (admin_user.use_authenticator and admin_user.otp_enabled):
                return Response({
                    'error': 'Authenticator not enabled for this account'
                }, status=status.HTTP_400_BAD_REQUEST)

            return Response({
                'success': True,
                'message': 'Ready for authenticator code'
            })


@method_decorator(ratelimit(key='ip', rate='5/m', method='POST', block=True), name='dispatch')
class VerifyOTPView(APIView):
    """
    Step 3: Verify OTP code (works for both email and authenticator).
    Creates session and sets HTTP-only cookie.
    """
    permission_classes = [AllowAny]

    def post(self, request):
        temp_token = request.data.get('temp_token')
        otp_code = request.data.get('code')

        if not temp_token or not otp_code:
            return Response({
                'error': 'Temporary token and OTP code required'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Verify temp token
        user_id = cache.get(temp_token)
        if not user_id:
            return Response({
                'error': 'Session expired. Please login again.'
            }, status=status.HTTP_401_UNAUTHORIZED)

        try:
            user = User.objects.get(id=user_id)
            admin_user = user.superadminuser
        except (User.DoesNotExist, SuperAdminUser.DoesNotExist):
            return Response({
                'error': 'Invalid session'
            }, status=status.HTTP_401_UNAUTHORIZED)

        # Verify OTP - Check BOTH methods
        otp_valid = False
        used_method = None

        # First, try email OTP (most common)
        try:
            otp = OTPCode.objects.get(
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
        except OTPCode.DoesNotExist:
            # Not a valid email OTP, try authenticator
            pass

        # If email OTP didn't work, try authenticator (if enabled)
        if not otp_valid and admin_user.use_authenticator and admin_user.otp_enabled:
            if admin_user.verify_otp(otp_code):
                otp_valid = True
                used_method = 'authenticator'

        if not otp_valid:
            # Increment failed attempts
            admin_user.failed_login_attempts += 1

            # Lock account after 5 failed attempts
            if admin_user.failed_login_attempts >= 5:
                admin_user.locked_until = timezone.now() + timedelta(minutes=15)

            admin_user.save()

            return Response({
                'error': 'Invalid verification code'
            }, status=status.HTTP_401_UNAUTHORIZED)

        # Reset failed attempts
        admin_user.failed_login_attempts = 0
        admin_user.last_login = timezone.now()
        admin_user.save()

        # Delete temp token
        cache.delete(temp_token)

        # Create or get auth token
        token, _ = Token.objects.get_or_create(user=user)

        # Prepare response with token in body
        response_data = {
            'success': True,
            'token': token.key,
            'user': {
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
            }
        }

        response = Response(response_data)

        # Set HTTP-only cookie
        response.set_cookie(
            key='auth_token',
            value=token.key,
            httponly=True,
            secure=not settings.DEBUG,
            samesite='Lax',
            max_age=3600 * 24 * 7  # 7 days
        )

        return response


# @method_decorator(ratelimit(key='ip', rate='5/m', method='POST', block=True), name='dispatch')
# class VerifyOTPView(APIView):
#     """
#     Step 2: Verify OTP code.
#     Creates session and sets HTTP-only cookie.
#     """
#     permission_classes = [AllowAny]

#     def post(self, request):
#         temp_token = request.data.get('temp_token')
#         otp_code = request.data.get('code')

#         if not temp_token or not otp_code:
#             return Response({
#                 'error': 'Temporary token and OTP code required'
#             }, status=status.HTTP_400_BAD_REQUEST)

#         # Verify temp token
#         user_id = cache.get(temp_token)
#         if not user_id:
#             return Response({
#                 'error': 'Session expired. Please login again.'
#             }, status=status.HTTP_401_UNAUTHORIZED)

#         try:
#             user = User.objects.get(id=user_id)
#             admin_user = user.superadminuser
#         except (User.DoesNotExist, SuperAdminUser.DoesNotExist):
#             return Response({
#                 'error': 'Invalid session'
#             }, status=status.HTTP_401_UNAUTHORIZED)

#         # Verify OTP
#         otp_valid = False

#         if admin_user.use_authenticator and admin_user.otp_enabled:
#             # Verify authenticator code
#             otp_valid = admin_user.verify_otp(otp_code)
#         else:
#             # Verify email OTP
#             try:
#                 otp = OTPCode.objects.get(
#                     user=user,
#                     code=otp_code,
#                     used=False,
#                     expires_at__gt=timezone.now()
#                 )
#                 otp.used = True
#                 otp.save()
#                 otp_valid = True
#             except OTPCode.DoesNotExist:
#                 otp_valid = False

#         if not otp_valid:
#             # Increment failed attempts
#             admin_user.failed_login_attempts += 1

#             # Lock account after 5 failed attempts
#             if admin_user.failed_login_attempts >= 5:
#                 admin_user.locked_until = timezone.now() + timedelta(minutes=15)

#             admin_user.save()

#             return Response({
#                 'error': 'Invalid OTP code'
#             }, status=status.HTTP_401_UNAUTHORIZED)

#         # Reset failed attempts
#         admin_user.failed_login_attempts = 0
#         admin_user.last_login = timezone.now()
#         admin_user.save()

#         # Delete temp token
#         cache.delete(temp_token)

#         # Create or get auth token
#         token, _ = Token.objects.get_or_create(user=user)

#         # Prepare response with token in body (for cross-domain)
#         response_data = {
#             'success': True,
#             'token': token.key,
#             'user': {
#                 'email': user.email,
#                 'first_name': user.first_name,
#                 'last_name': user.last_name,
#             }
#         }

#         response = Response(response_data)

#         # Set HTTP-only cookie (still works for same-domain scenarios)
#         response.set_cookie(
#             key='auth_token',
#             value=token.key,
#             httponly=True,
#             secure=not settings.DEBUG,
#             samesite='Lax',
#             max_age=3600 * 24 * 7  # 7 days
#         )

#         return response


class LogoutView(APIView):
    """Logout and clear session."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Delete token
        request.user.auth_token.delete()

        # Clear cookie
        response = Response({
            'success': True,
            'message': 'Logged out successfully'
        })
        response.delete_cookie('auth_token')

        return response


class SetupAuthenticatorView(APIView):
    """Setup Google Authenticator for 2FA."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Generate QR code for authenticator setup"""
        admin_user = request.user.superadminuser

        # Generate OTP secret if not exists
        if not admin_user.otp_secret:
            admin_user.generate_otp_secret()

        # Get provisioning URI
        uri = admin_user.get_totp_uri()

        # Generate QR code
        import qrcode
        import io
        import base64

        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(uri)
        qr.make(fit=True)

        img = qr.make_image(fill_color="black", back_color="white")
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        qr_code_base64 = base64.b64encode(buffer.getvalue()).decode()

        return Response({
            'secret': admin_user.otp_secret,
            'qr_code': f'data:image/png;base64,{qr_code_base64}',
            'uri': uri
        })

    def put(self, request):
        """Enable authenticator after verifying it works."""
        code = request.data.get('code')

        if not code:
            return Response({
                'error': 'Verification code required'
            }, status=status.HTTP_400_BAD_REQUEST)

        admin_user = request.user.superadminuser

        # Verify the code
        if admin_user.verify_otp(code):
            admin_user.otp_enabled = True
            admin_user.use_authenticator = True
            admin_user.save()

            return Response({
                'success': True,
                'message': 'Authenticator enabled successfully'
            })
        else:
            return Response({
                'error': 'Invalid code'
            }, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request):
        """Disable authenticator app."""
        admin_user = request.user.superadminuser
        admin_user.use_authenticator = False
        admin_user.otp_enabled = False
        # Keep the secret in case they want to re-enable
        admin_user.save()

        return Response({
            'success': True,
            'message': 'Authenticator disabled successfully'
        })


class ProfileView(APIView):
    """Get current user profile."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        admin_user = request.user.superadminuser
        serializer = SuperAdminUserSerializer(admin_user)
        return Response(serializer.data)


class DashboardView(APIView):
    """
    Super admin dashboard with real-time stats.
    Cached in Redis for 5 minutes.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cache_key = 'superadmin_dashboard_stats'

        # Try to get from cache
        cached_data = cache.get(cache_key)
        if cached_data:
            cached_data['from_cache'] = True
            return Response(cached_data)

        # Calculate fresh stats
        from .models import Organization, PlatformRevenue

        # School statistics
        total_schools = Organization.objects.count()
        active_schools = Organization.objects.filter(status='active').count()
        trial_schools = Organization.objects.filter(status='trial').count()
        suspended_schools = Organization.objects.filter(status='suspended').count()

        # Revenue statistics
        current_month_start = timezone.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        monthly_revenue = PlatformRevenue.objects.filter(
            created_at__gte=current_month_start
        ).aggregate(total=Sum('commission_amount'))['total'] or 0

        # Growth calculations
        last_month_start = (current_month_start - timedelta(days=1)).replace(day=1)
        last_month_revenue = PlatformRevenue.objects.filter(
            created_at__gte=last_month_start,
            created_at__lt=current_month_start
        ).aggregate(total=Sum('commission_amount'))['total'] or 0

        revenue_growth = 0
        if last_month_revenue > 0:
            revenue_growth = ((monthly_revenue - last_month_revenue) / last_month_revenue) * 100

        # Recent schools (last 30 days)
        thirty_days_ago = timezone.now() - timedelta(days=30)
        new_schools_count = Organization.objects.filter(
            created_at__gte=thirty_days_ago
        ).count()

        # Plan distribution
        plan_distribution = Organization.objects.values('plan').annotate(
            count=Count('id')
        )

        data = {
            'schools': {
                'total': total_schools,
                'active': active_schools,
                'trial': trial_schools,
                'suspended': suspended_schools,
                'new_this_month': new_schools_count
            },
            'revenue': {
                'current_month': float(monthly_revenue),
                'last_month': float(last_month_revenue),
                'growth_percentage': round(revenue_growth, 2),
                'currency': 'KES'
            },
            'plan_distribution': list(plan_distribution),
            'recent_activity': self.get_recent_activity(),
            'from_cache': False
        }

        # Cache for 5 minutes
        cache.set(cache_key, data, timeout=300)

        return Response(data)

    def get_recent_activity(self):
        """Get recent platform activity."""
        from .models import Organization

        recent_schools = Organization.objects.order_by('-created_at')[:5]

        return [{
            'id': school.id,
            'name': school.name,
            'action': 'school_created',
            'timestamp': school.created_at.isoformat(),
            'status': school.status
        } for school in recent_schools]


class SchoolListView(APIView):
    """List all schools with filtering and pagination."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from .models import Organization
        from .serializers import OrganizationSerializer

        schools = Organization.objects.all()

        # Filters
        status_filter = request.query_params.get('status')
        plan_filter = request.query_params.get('plan')
        search = request.query_params.get('search')

        if status_filter:
            schools = schools.filter(status=status_filter)

        if plan_filter:
            schools = schools.filter(plan=plan_filter)

        if search:
            schools = schools.filter(
                Q(name__icontains=search) |
                Q(code__icontains=search) |
                Q(subdomain__icontains=search)
            )

        # Order by newest first
        schools = schools.order_by('-created_at')

        serializer = OrganizationSerializer(schools, many=True)
        return Response({
            'count': schools.count(),
            'schools': serializer.data
        })


class SchoolDetailView(APIView):
    """Get details of a specific school."""
    permission_classes = [IsAuthenticated]

    def get(self, request, school_id):
        from .models import Organization
        from .serializers import OrganizationSerializer

        try:
            school = Organization.objects.get(id=school_id)
        except Organization.DoesNotExist:
            return Response({
                'error': 'School not found'
            }, status=status.HTTP_404_NOT_FOUND)

        serializer = OrganizationSerializer(school)
        return Response(serializer.data)


class CreateSchoolView(APIView):
    """
    Create new school with automatic tenant schema creation.
    Broadcasts to WebSocket when complete.
    """
    permission_classes = [IsAuthenticated]

    @method_decorator(ratelimit(key='user', rate='10/h', method='POST', block=True))
    def post(self, request):
        serializer = CreateSchoolSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data

        try:
            with transaction.atomic():
                # Step 1: Create organization in public schema
                from .models import Organization

                org = Organization.objects.create(
                    name=data['name'],
                    code=data['code'],
                    subdomain=data['subdomain'],
                    is_group=data.get('is_group', False),
                    plan=data.get('plan', 'trial'),
                    status='trial',
                    max_students=data.get('max_students', 500),
                    max_staff=data.get('max_staff', 50),
                    storage_limit_gb=data.get('storage_limit_gb', 10),
                )

                # Step 2: Create tenant (this auto-creates schema!)
                tenant = School()
                tenant.organization_id = org.id
                tenant.name = data['name']
                tenant.code = data['code']
                tenant.schema_name = data['code']
                tenant.is_multi_branch = data.get('is_multi_branch', False)
                tenant.save()

                # Step 3: Create domain mapping
                domain = Domain()
                domain.domain = f"{data['subdomain']}.eskolhub.com"
                domain.tenant = tenant
                domain.is_primary = True
                domain.save()

                # Step 4: Create main branch in school schema  # NEW!
                from django_tenants.utils import schema_context
                from apps.branches.models import Branch

                with schema_context(tenant.schema_name):
                    # NEW: Create token table for this tenant
                    token_table_sql = """
                    CREATE TABLE IF NOT EXISTS authtoken_token (
                        key VARCHAR(40) PRIMARY KEY,
                        created TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
                        user_id INTEGER NOT NULL UNIQUE,
                        CONSTRAINT authtoken_token_user_id_fkey
                            FOREIGN KEY (user_id)
                            REFERENCES auth_user(id)
                            ON DELETE CASCADE
                    );

                    CREATE INDEX IF NOT EXISTS authtoken_token_user_id_idx ON authtoken_token(user_id);
                    """

                    with connection.cursor() as cursor:
                        cursor.execute(token_table_sql)
                    logger.info(f"✅ Created token table for tenant: {tenant.schema_name}")

                    # Create main branch
                    main_branch = Branch.objects.create(
                        name=f"{data['name']} - Main",
                        code="main",
                        is_main=True,
                        is_active=True
                    )

                    # Create school admin user
                    admin_user = User.objects.create_user(
                        username=data['admin_email'],
                        email=data['admin_email'],
                        password=data['admin_password'],
                        first_name=data.get('admin_first_name', ''),
                        last_name=data.get('admin_last_name', ''),
                        is_staff=True,
                    )
                    # NEW: Create Employee profile for admin
                    from apps.employees.models import Employee
                    Employee.objects.create(
                        user=admin_user,
                        branch=main_branch,
                        employee_number='ADMIN001',
                        employee_type='admin',
                        first_name=data.get('admin_first_name', 'School'),
                        last_name=data.get('admin_last_name', 'Admin'),
                        email=data['admin_email'],
                        phone='',
                        hire_date=timezone.now().date(),
                        status='active'
                    )

                # Step 5: Send welcome email (async via Celery)
                from .tasks import send_school_welcome_email
                send_school_welcome_email.delay(
                    org.id,
                    data['admin_email'],
                    data['subdomain']
                )

                # Step 6: Invalidate dashboard cache
                cache.delete('superadmin_dashboard_stats')

                # Step 7: Broadcast to WebSocket
                channel_layer = get_channel_layer()
                async_to_sync(channel_layer.group_send)(
                    'superadmin_dashboard',
                    {
                        'type': 'school_created',
                        'data': {
                            'id': org.id,
                            'name': org.name,
                            'code': org.code,
                            'subdomain': org.subdomain,
                            'created_at': org.created_at.isoformat()
                        }
                    }
                )

                return Response({
                    'success': True,
                    'message': 'School created successfully',
                    'school': {
                        'id': org.id,
                        'name': org.name,
                        'code': org.code,
                        'subdomain': org.subdomain,
                        'domain': domain.domain,
                        'schema_name': tenant.schema_name,
                        'has_main_branch': True,  # NEW
                    }
                }, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response({
                'error': 'Failed to create school',
                'detail': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SchoolActionView(APIView):
    """Suspend, activate, or delete schools."""
    permission_classes = [IsAuthenticated]

    def post(self, request, school_id):
        from .models import Organization

        action = request.data.get('action')

        if action not in ['suspend', 'activate', 'delete']:
            return Response({
                'error': 'Invalid action. Use: suspend, activate, or delete'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            school = Organization.objects.get(id=school_id)
        except Organization.DoesNotExist:
            return Response({
                'error': 'School not found'
            }, status=status.HTTP_404_NOT_FOUND)

        if action == 'suspend':
            school.status = 'suspended'
            school.save()
            message = f'School {school.name} suspended'

        elif action == 'activate':
            school.status = 'active'
            school.save()
            message = f'School {school.name} activated'

        elif action == 'delete':
            # Delete tenant schema
            from apps.tenants.models import School as TenantSchool
            try:
                tenant = TenantSchool.objects.get(organization_id=school.id)
                tenant.delete()
            except TenantSchool.DoesNotExist:
                pass

            school.delete()
            message = f'School deleted'

        # Invalidate cache
        cache.delete('superadmin_dashboard_stats')

        # Broadcast update
        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            'superadmin_dashboard',
            {
                'type': 'dashboard_update',
                'data': {
                    'action': action,
                    'school_id': school_id,
                    'message': message
                }
            }
        )

        return Response({
            'success': True,
            'message': message
        })