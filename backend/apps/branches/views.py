from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
import logging

from .models import Branch
from .serializers import BranchSerializer

logger = logging.getLogger(__name__)


class BranchListView(APIView):
    """List all branches."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all branches."""
        branches = Branch.objects.filter(is_active=True).order_by('-is_main', 'name')
        serializer = BranchSerializer(branches, many=True)
        
        return Response({
            'branches': serializer.data
        })


class BranchCreateView(APIView):
    """Create a new branch."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Create new branch - only admins can do this."""
        # Check if user is admin
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create branches'
            }, status=status.HTTP_403_FORBIDDEN)
        
        serializer = BranchSerializer(data=request.data)
        
        if serializer.is_valid():
            branch = serializer.save()
            
            return Response({
                'success': True,
                'message': 'Branch created successfully',
                'branch': BranchSerializer(branch).data
            }, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class BranchDetailView(APIView):
    """Get, update, or delete a specific branch."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, branch_id):
        """Get branch details."""
        try:
            branch = Branch.objects.get(id=branch_id)
            serializer = BranchSerializer(branch)
            return Response(serializer.data)
        except Branch.DoesNotExist:
            return Response({
                'error': 'Branch not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def patch(self, request, branch_id):
        """Update branch - only admins."""
        logger.info(f"=== BRANCH UPDATE REQUEST ===")
        logger.info(f"Branch ID: {branch_id}")
        logger.info(f"Request data: {request.data}")
        logger.info(f"Request content type: {request.content_type}")

        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update branches'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            branch = Branch.objects.get(id=branch_id)
            logger.info(f"Current branch data BEFORE update:")
            logger.info(f"  name: {branch.name}")
            logger.info(f"  type: {branch.type}")
            logger.info(f"  level: {branch.level}")
            logger.info(f"  address: {branch.address}")
            logger.info(f"  phone: {branch.phone}")
            logger.info(f"  email: {branch.email}")

            # Cannot update main branch's is_main status
            if branch.is_main and 'is_main' in request.data:
                return Response({
                    'error': 'Cannot change main branch status'
                }, status=status.HTTP_400_BAD_REQUEST)

            serializer = BranchSerializer(branch, data=request.data, partial=True)

            if serializer.is_valid():
                logger.info(f"Serializer validated data: {serializer.validated_data}")
                branch = serializer.save()

                # Refresh from database to get actual saved values
                branch.refresh_from_db()
                logger.info(f"Branch data AFTER save and refresh:")
                logger.info(f"  name: {branch.name}")
                logger.info(f"  type: {branch.type}")
                logger.info(f"  level: {branch.level}")
                logger.info(f"  address: {branch.address}")
                logger.info(f"  phone: {branch.phone}")
                logger.info(f"  email: {branch.email}")

                return Response({
                    'success': True,
                    'message': 'Branch updated successfully',
                    'branch': BranchSerializer(branch).data
                })

            logger.error(f"Serializer validation failed: {serializer.errors}")
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except Branch.DoesNotExist:
            return Response({
                'error': 'Branch not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, branch_id):
        """Deactivate branch (soft delete) - only admins."""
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
            
            # Soft delete
            branch.is_active = False
            branch.save()
            
            return Response({
                'success': True,
                'message': 'Branch deactivated successfully'
            })
            
        except Branch.DoesNotExist:
            return Response({
                'error': 'Branch not found'
            }, status=status.HTTP_404_NOT_FOUND)