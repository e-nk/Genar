from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
import logging

from .models import Parent, StudentParent
from apps.students.models import Student
from .serializers import (
    ParentSerializer, ParentDetailSerializer, StudentParentSerializer
)

logger = logging.getLogger(__name__)


class ParentListView(APIView):
    """List all parents."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all parents filtered by active branch."""
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        parents = Parent.objects.filter(branch=branch).prefetch_related(
            'parent_students'
        )
        
        # Apply filters
        search = request.query_params.get('search')
        if search:
            parents = parents.filter(
                first_name__icontains=search
            ) | parents.filter(
                last_name__icontains=search
            ) | parents.filter(
                phone_number__icontains=search
            )
        
        serializer = ParentSerializer(parents, many=True)
        
        return Response({
            'parents': serializer.data,
            'count': parents.count()
        })


class ParentCreateView(APIView):
    """Create new parent."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Create new parent."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can add parents'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        data = request.data.copy()
        data['branch'] = branch.id
        
        serializer = ParentSerializer(data=data)
        
        if serializer.is_valid():
            parent = serializer.save()
            
            return Response({
                'success': True,
                'message': 'Parent added successfully',
                'parent': ParentSerializer(parent).data
            }, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ParentDetailView(APIView):
    """Get, update, or delete a parent."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, parent_id):
        """Get parent details."""
        try:
            parent = Parent.objects.prefetch_related(
                'parent_students__student'
            ).get(id=parent_id, branch=request.active_branch)
            
            serializer = ParentDetailSerializer(parent)
            return Response(serializer.data)
            
        except Parent.DoesNotExist:
            return Response({
                'error': 'Parent not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def patch(self, request, parent_id):
        """Update parent."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update parents'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            parent = Parent.objects.get(
                id=parent_id,
                branch=request.active_branch
            )
            
            serializer = ParentSerializer(parent, data=request.data, partial=True)
            
            if serializer.is_valid():
                parent = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Parent updated successfully',
                    'parent': ParentSerializer(parent).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Parent.DoesNotExist:
            return Response({
                'error': 'Parent not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, parent_id):
        """Delete parent."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete parents'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            parent = Parent.objects.get(
                id=parent_id,
                branch=request.active_branch
            )
            
            # Check if parent has linked children
            if parent.parent_students.exists():
                return Response({
                    'error': 'Cannot delete parent with linked children. Unlink children first.'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            parent.delete()
            
            return Response({
                'success': True,
                'message': 'Parent deleted successfully'
            })
            
        except Parent.DoesNotExist:
            return Response({
                'error': 'Parent not found'
            }, status=status.HTTP_404_NOT_FOUND)


# ===== STUDENT-PARENT LINKING =====

class LinkParentToStudentView(APIView):
    """Link a parent to a student."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, student_id):
        """Link parent to student."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can link parents'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            student = Student.objects.get(
                id=student_id,
                branch=request.active_branch
            )
            
            parent_id = request.data.get('parent_id')
            relationship = request.data.get('relationship')
            
            if not parent_id or not relationship:
                return Response({
                    'error': 'parent_id and relationship are required'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            parent = Parent.objects.get(
                id=parent_id,
                branch=request.active_branch
            )
            
            # Create link
            link, created = StudentParent.objects.get_or_create(
                student=student,
                parent=parent,
                defaults={'relationship': relationship}
            )
            
            if not created:
                return Response({
                    'error': 'This parent is already linked to this student'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            return Response({
                'success': True,
                'message': 'Parent linked successfully',
                'link': StudentParentSerializer(link).data
            }, status=status.HTTP_201_CREATED)
            
        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Parent.DoesNotExist:
            return Response({
                'error': 'Parent not found'
            }, status=status.HTTP_404_NOT_FOUND)


class UnlinkParentFromStudentView(APIView):
    """Unlink a parent from a student."""
    permission_classes = [IsAuthenticated]
    
    def delete(self, request, student_id, link_id):
        """Unlink parent from student."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can unlink parents'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            link = StudentParent.objects.get(
                id=link_id,
                student_id=student_id,
                student__branch=request.active_branch
            )
            
            link.delete()
            
            return Response({
                'success': True,
                'message': 'Parent unlinked successfully'
            })
            
        except StudentParent.DoesNotExist:
            return Response({
                'error': 'Link not found'
            }, status=status.HTTP_404_NOT_FOUND)


class StudentParentsListView(APIView):
    """Get all parents linked to a student."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, student_id):
        """Get student's parents."""
        try:
            student = Student.objects.get(
                id=student_id,
                branch=request.active_branch
            )
            
            links = StudentParent.objects.filter(
                student=student
            ).select_related('parent')
            
            serializer = StudentParentSerializer(links, many=True)
            
            return Response({
                'parents': serializer.data,
                'count': links.count()
            })
            
        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)