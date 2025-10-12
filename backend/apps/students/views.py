from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
import logging

from .models import Student
from .serializers import StudentSerializer, StudentDetailSerializer

logger = logging.getLogger(__name__)


class StudentListView(APIView):
    """List all students with filtering."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all students filtered by active branch and query params."""
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        students = Student.objects.filter(branch=branch).select_related(
            'current_class', 'branch'
        )
        
        # Apply filters
        status_filter = request.query_params.get('status')
        if status_filter:
            students = students.filter(status=status_filter)
        
        gender_filter = request.query_params.get('gender')
        if gender_filter:
            students = students.filter(gender=gender_filter)
        
        classroom_filter = request.query_params.get('classroom')
        if classroom_filter:
            students = students.filter(current_class_id=classroom_filter)
        
        mode_filter = request.query_params.get('mode_of_learning')
        if mode_filter:
            students = students.filter(mode_of_learning=mode_filter)
        
        # without_parents filter will be implemented when Parents module is ready
        
        # Ordering
        order_by = request.query_params.get('order_by', 'admission_number')
        if order_by == 'name':
            students = students.order_by('first_name', 'last_name')
        elif order_by == '-name':
            students = students.order_by('-first_name', '-last_name')
        elif order_by == '-admission_number':
            students = students.order_by('-admission_number')
        else:
            students = students.order_by('admission_number')
        
        serializer = StudentSerializer(students, many=True)
        
        return Response({
            'students': serializer.data,
            'count': students.count()
        })


class StudentCreateView(APIView):
    """Create new student."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Create new student."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can add students'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        data = request.data.copy()
        data['branch'] = branch.id
        
        serializer = StudentSerializer(data=data)
        
        if serializer.is_valid():
            student = serializer.save()
            
            return Response({
                'success': True,
                'message': 'Student added successfully',
                'student': StudentSerializer(student).data
            }, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class StudentDetailView(APIView):
    """Get, update, or delete a student."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, student_id):
        """Get student details."""
        try:
            student = Student.objects.select_related(
                'current_class', 'branch'
            ).get(id=student_id, branch=request.active_branch)
            
            serializer = StudentDetailSerializer(student)
            return Response(serializer.data)
            
        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def patch(self, request, student_id):
        """Update student."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update students'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            student = Student.objects.get(
                id=student_id,
                branch=request.active_branch
            )
            
            serializer = StudentSerializer(student, data=request.data, partial=True)
            
            if serializer.is_valid():
                student = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Student updated successfully',
                    'student': StudentSerializer(student).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, student_id):
        """Change student status to inactive (soft delete)."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete students'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            student = Student.objects.get(
                id=student_id,
                branch=request.active_branch
            )
            
            # Soft delete - change status to inactive
            student.status = 'inactive'
            student.save()
            
            return Response({
                'success': True,
                'message': 'Student marked as inactive'
            })
            
        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)