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
import pyotp

from .models import SuperAdminUser, OTPCode
from .services import EmailService
from .serializers import SuperAdminUserSerializer


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    """Simple health check endpoint."""
    return Response({
        'status': 'ok',
        'service': 'E-Skolhub Backend',
        'timestamp': timezone.now().isoformat()
    })


@method_decorator(ratelimit(key='ip', rate='5/m', method='POST', block=True), name='dispatch')
class LoginView(APIView):
    """
    Step 1: Email + Password authentication.
    Generates and sends OTP if credentials are valid.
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
        
        # Send OTP based on user preference
        if admin_user.use_authenticator:
            # User will enter code from authenticator app
            return Response({
                'success': True,
                'message': 'Enter code from your authenticator app',
                'temp_token': temp_token,
                'method': 'authenticator'
            })
        else:
            # Send OTP via email
            EmailService.create_email_otp(user)
            
            return Response({
                'success': True,
                'message': 'OTP sent to your email',
                'temp_token': temp_token,
                'method': 'email'
            })


@method_decorator(ratelimit(key='ip', rate='5/m', method='POST', block=True), name='dispatch')
class VerifyOTPView(APIView):
    """
    Step 2: Verify OTP code.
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
        
        # Verify OTP
        otp_valid = False
        
        if admin_user.use_authenticator:
            # Verify authenticator code
            otp_valid = admin_user.verify_otp(otp_code)
        else:
            # Verify email OTP
            try:
                otp = OTPCode.objects.get(
                    user=user,
                    code=otp_code,
                    used=False,
                    expires_at__gt=timezone.now()
                )
                otp.used = True
                otp.save()
                otp_valid = True
            except OTPCode.DoesNotExist:
                otp_valid = False
        
        if not otp_valid:
            # Increment failed attempts
            admin_user.failed_login_attempts += 1
            
            # Lock account after 5 failed attempts
            if admin_user.failed_login_attempts >= 5:
                admin_user.locked_until = timezone.now() + timedelta(minutes=15)
            
            admin_user.save()
            
            return Response({
                'error': 'Invalid OTP code'
            }, status=status.HTTP_401_UNAUTHORIZED)
        
        # Reset failed attempts
        admin_user.failed_login_attempts = 0
        admin_user.last_login = timezone.now()
        admin_user.save()
        
        # Delete temp token
        cache.delete(temp_token)
        
        # Create or get auth token
        token, _ = Token.objects.get_or_create(user=user)
        
        # Prepare response
        response = Response({
            'success': True,
            'user': {
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
            }
        })
        
        # Set HTTP-only cookie (like your TODO app)
        response.set_cookie(
            key='auth_token',
            value=token.key,
            httponly=True,
            secure=not settings.DEBUG,  # HTTPS in production
            samesite='Lax',
            max_age=3600 * 24 * 7  # 7 days
        )
        
        return response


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