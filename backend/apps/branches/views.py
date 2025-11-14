from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from django.db import transaction

from .models import Branch
from .serializers import BranchSerializer

import logging
logger = logging.getLogger(__name__)


class BranchListView(APIView):
    """List all branches."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all branches."""
        branches = Branch.objects.filter(is_active=True).order_by('-is_main', 'name')
        logger.info(f"🔍 Fetching branches - Found {branches.count()} active branches")

        # Log first branch details
        if branches.exists():
            first = branches.first()
            logger.info(f"  📌 First branch: {first.name}")
            logger.info(f"     - ID: {first.id}, Logo: {first.logo}, Type: {first.type}, Level: {first.level}")
            logger.info(f"     - Phone: {first.phone}, Email: {first.email}")

        serializer = BranchSerializer(branches, many=True)
        logger.info(f"📤 Serializer created with {len(serializer.data)} items")

        # Log first serialized item
        if serializer.data:
            logger.info(f"  📋 First serialized item keys: {list(serializer.data[0].keys())}")
            logger.info(f"  📋 First serialized item: {serializer.data[0]}")

        return Response({
            'branches': serializer.data
        })


class BranchCreateView(APIView):
    """Create a new branch."""
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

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
            logger.info(f"✅ Branch created - ID: {branch.id}, Name: {branch.name}, Code: {branch.code}, Active: {branch.is_active}")

            return Response({
                'success': True,
                'message': 'Branch created successfully',
                'branch': BranchSerializer(branch).data
            }, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class BranchDetailView(APIView):
    """Get, update, or delete a specific branch."""
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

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
            
            serializer = BranchSerializer(branch, data=request.data, partial=True)

            if serializer.is_valid():
                try:
                    # The file save happens here (including R2 upload)
                    branch = serializer.save()
                    logger.info(f"✅ Branch saved - ID: {branch.id}, Name: {branch.name}, Logo: {branch.logo}, Active: {branch.is_active}")

                    # Force refresh from database to ensure we have latest data
                    branch.refresh_from_db()
                    logger.info(f"🔄 After refresh - Logo: {branch.logo}, Active: {branch.is_active}")

                    return Response({
                        'success': True,
                        'message': 'Branch updated successfully',
                        'branch': BranchSerializer(branch).data
                    })
                except Exception as e:
                    # Log the exact exception from the S3 backend
                    logger.error(f"R2 Upload Failed: {e}", exc_info=True)
                    return Response({
                        'error': 'Failed to upload logo',
                        'detail': str(e)
                    }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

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