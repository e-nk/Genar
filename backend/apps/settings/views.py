from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django_ratelimit.decorators import ratelimit
from django.utils.decorators import method_decorator
from django.core.cache import cache
from datetime import timedelta
from django.utils import timezone
from django.conf import settings



@method_decorator(ratelimit(key='ip', rate='5/m', method='POST', block=True), name='dispatch')
class SchoolLoginView(APIView):
    """
    School user login (teachers, parents, students, school admins).
    Different from platform super admin login.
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
        
        # Determine user role
        role = self.get_user_role(user)
        
        # Create or get token
        token, _ = Token.objects.get_or_create(user=user)
        
        # Get user's branch (if applicable)
        branch_info = self.get_user_branch(user, role)
        
        response_data = {
            'success': True,
            'token': token.key,
            'user': {
                'id': user.id,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'role': role,
            },
            'branch': branch_info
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
    
    def get_user_role(self, user):
        """Determine user's role in the school."""
        from apps.employees.models import Employee
        from apps.parents.models import Parent
        from apps.students.models import Student
        
        # Check if school admin (is_staff)
        if user.is_staff:
            return 'admin'
        # Check if employee
        try:
            employee = user.employee_profile
            return employee.employee_type  # 'teacher', 'admin', 'support', 'other'
        except Employee.DoesNotExist:
            pass
        # Check if parent
        try:
            parent = user.parent_profile
            return 'parent'
        except Parent.DoesNotExist:
            pass
        
        # Default to student
        return 'student'
    
    def get_user_branch(self, user, role):
        """Get user's branch information."""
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


class SchoolLogoutView(APIView):
    """School user logout."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        request.user.auth_token.delete()
        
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
        
        # Determine role
        role = SchoolLoginView().get_user_role(user)
        branch_info = SchoolLoginView().get_user_branch(user, role)
        
        return Response({
            'id': user.id,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'role': role,
            'branch': branch_info
        })
    
class SchoolDashboardView(APIView):
    """
    School dashboard - different views based on role.
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        user = request.user
        role = SchoolLoginView().get_user_role(user)
        branch = SchoolLoginView().get_user_branch(user, role)
        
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
            employee_type='teacher',
            status='active'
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
        # Student portal - simplified for now
        return Response({
            'role': 'student',
            'branch': branch,
            'message': 'Student portal coming soon'
        })