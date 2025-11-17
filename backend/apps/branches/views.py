from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.db import transaction
from django.utils.text import slugify
from django.db.models import ProtectedError
import re

from .models import Branch
from .serializers import BranchSerializer


class BranchListView(APIView):
    """List all branches with full details."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Get all branches with complete information (active and inactive)."""
        branches = Branch.objects.all().order_by('-is_main', '-is_active', 'name')
        serializer = BranchSerializer(branches, many=True, context={'request': request})

        return Response({
            'branches': serializer.data
        })


def generate_branch_code(branch_name):
    """Generate a unique branch code from branch name."""
    # Create base code from name
    base_code = slugify(branch_name).replace('-', '')[:20]

    # Ensure it's unique
    code = base_code
    counter = 1
    while Branch.objects.filter(code=code).exists():
        code = f"{base_code}{counter:03d}"
        counter += 1

    return code


class BranchCreateView(APIView):
    """Create a new branch."""
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        """Create new branch - only admins can do this."""
        # Check if user is admin
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create branches'
            }, status=status.HTTP_403_FORBIDDEN)

        # Make a mutable copy of request data
        data = request.data.copy()

        # Auto-generate branch code if not provided
        if not data.get('code'):
            branch_name = data.get('name', '')
            if branch_name:
                data['code'] = generate_branch_code(branch_name)
            else:
                return Response({
                    'error': 'Branch name is required'
                }, status=status.HTTP_400_BAD_REQUEST)

        serializer = BranchSerializer(data=data, context={'request': request})

        if serializer.is_valid():
            branch = serializer.save()

            return Response({
                'success': True,
                'message': 'Branch created successfully',
                'branch': BranchSerializer(branch, context={'request': request}).data
            }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class BranchDetailView(APIView):
    """Get, update, or delete a specific branch."""
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request, branch_id):
        """Get branch details."""
        try:
            branch = Branch.objects.get(id=branch_id)
            serializer = BranchSerializer(branch, context={'request': request})
            return Response(serializer.data)
        except Branch.DoesNotExist:
            return Response({
                'error': 'Branch not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def patch(self, request, branch_id):
        """Update branch - only admins."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update branches'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            branch = Branch.objects.get(id=branch_id)

            # Cannot update main branch's is_main status
            if branch.is_main and 'is_main' in request.data:
                return Response({
                    'error': 'Cannot change main branch status'
                }, status=status.HTTP_400_BAD_REQUEST)

            serializer = BranchSerializer(
                branch,
                data=request.data,
                partial=True,
                context={'request': request}
            )

            if serializer.is_valid():
                branch = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Branch updated successfully',
                    'branch': BranchSerializer(branch, context={'request': request}).data
                })

            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except Branch.DoesNotExist:
            return Response({
                'error': 'Branch not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, branch_id):
        """Delete branch permanently - only admins."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete branches'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            branch = Branch.objects.get(id=branch_id)

            # Cannot delete main branch
            if branch.is_main:
                return Response({
                    'error': 'Cannot delete the main branch'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Check for related data before deleting
            related_data = []

            # Check for students
            if hasattr(branch, 'student_set') and branch.student_set.exists():
                related_data.append(f'{branch.student_set.count()} student(s)')

            # Check for parents
            if hasattr(branch, 'parent_set') and branch.parent_set.exists():
                related_data.append(f'{branch.parent_set.count()} parent(s)')

            # Check for academic years
            if hasattr(branch, 'academicyear_set') and branch.academicyear_set.exists():
                related_data.append(f'{branch.academicyear_set.count()} academic year(s)')

            # Check for streams
            if hasattr(branch, 'stream_set') and branch.stream_set.exists():
                related_data.append(f'{branch.stream_set.count()} stream(s)')

            # Check for classes
            if hasattr(branch, 'class_set') and branch.class_set.exists():
                related_data.append(f'{branch.class_set.count()} class(es)')

            # Check for curricula
            if hasattr(branch, 'curriculum_set') and branch.curriculum_set.exists():
                related_data.append(f'{branch.curriculum_set.count()} curriculum(s)')

            if related_data:
                return Response({
                    'error': f'Cannot delete this branch because it has: {", ".join(related_data)}. Please remove or reassign these items first.'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Hard delete
            branch.delete()

            return Response({
                'success': True,
                'message': 'Branch deleted successfully'
            })

        except Branch.DoesNotExist:
            return Response({
                'error': 'Branch not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except ProtectedError as e:
            # Fallback error handling if we missed any protected relations
            return Response({
                'error': 'Cannot delete this branch because it has related data. Please remove students, classes, and other related items first.'
            }, status=status.HTTP_400_BAD_REQUEST)