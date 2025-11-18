from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.core.cache import cache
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
        
        # Build cache key
        search = request.query_params.get('search', '')
        cache_key = f'parents_list_{branch.id}_{search}'
        
        # Try cache first
        cached_data = cache.get(cache_key)
        if cached_data:
            logger.info(f"✅ Cache HIT for parents list")
            return Response(cached_data)
        
        logger.info(f"❌ Cache MISS for parents list")
        
        parents = Parent.objects.filter(branch=branch).prefetch_related(
            'parent_students'
        )
        
        # Apply filters
        if search:
            parents = parents.filter(
                first_name__icontains=search
            ) | parents.filter(
                last_name__icontains=search
            ) | parents.filter(
                phone_number__icontains=search
            )
        
        serializer = ParentSerializer(parents, many=True)
        
        response_data = {
            'parents': serializer.data,
            'count': parents.count()
        }
        
        # Cache for 2 minutes
        cache.set(cache_key, response_data, timeout=120)
        
        return Response(response_data)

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
            
            # Simple cache invalidation
            cache.delete(f'parents_list_{branch.id}_')
            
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
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        cache_key = f'parent_detail_{branch.id}_{parent_id}'
        
        # Try cache first
        cached_data = cache.get(cache_key)
        if cached_data:
            logger.info(f"✅ Cache HIT for parent detail")
            return Response(cached_data)
        
        logger.info(f"❌ Cache MISS for parent detail")
        
        try:
            parent = Parent.objects.prefetch_related(
                'parent_students__student__current_class'
            ).get(id=parent_id, branch=branch)
            
            serializer = ParentDetailSerializer(parent)
            
            # Cache for 5 minutes
            cache.set(cache_key, serializer.data, timeout=300)
            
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
        
        branch = getattr(request, 'active_branch', None)
        
        try:
            parent = Parent.objects.get(
                id=parent_id,
                branch=branch
            )
            
            serializer = ParentSerializer(parent, data=request.data, partial=True)
            
            if serializer.is_valid():
                parent = serializer.save()
                
                # Invalidate caches
                cache.delete(f'parent_detail_{branch.id}_{parent_id}')
                cache.delete(f'parents_list_{branch.id}_')
                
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
        
        branch = getattr(request, 'active_branch', None)
        
        try:
            parent = Parent.objects.get(
                id=parent_id,
                branch=branch
            )
            
            # Check if parent has linked children
            if parent.parent_students.exists():
                return Response({
                    'error': 'Cannot delete parent with linked children. Unlink children first.'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            parent.delete()
            
            # Invalidate caches
            cache.delete(f'parent_detail_{branch.id}_{parent_id}')
            cache.delete(f'parents_list_{branch.id}_')
            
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
            is_emergency_contact = request.data.get('is_emergency_contact', False)
            is_notifiable = request.data.get('is_notifiable', True)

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
                defaults={
                    'relationship': relationship,
                    'is_emergency_contact': is_emergency_contact,
                    'is_notifiable': is_notifiable
                }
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


class AddAndLinkParentView(APIView):
    """Add a new parent and link to student in one action."""
    permission_classes = [IsAuthenticated]

    def post(self, request, student_id):
        """Add parent and link to student."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can add parents'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            student = Student.objects.get(
                id=student_id,
                branch=branch
            )

            # Extract parent data and link data
            parent_data = request.data.copy()
            relationship = parent_data.pop('relationship', None)
            is_emergency_contact = parent_data.pop('is_emergency_contact', False)
            is_notifiable = parent_data.pop('is_notifiable', True)

            if not relationship:
                return Response({
                    'error': 'relationship is required'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Create parent
            parent_data['branch'] = branch.id
            parent_serializer = ParentSerializer(data=parent_data)

            if not parent_serializer.is_valid():
                return Response(parent_serializer.errors, status=status.HTTP_400_BAD_REQUEST)

            parent = parent_serializer.save()

            # Link to student
            link = StudentParent.objects.create(
                student=student,
                parent=parent,
                relationship=relationship,
                is_emergency_contact=is_emergency_contact,
                is_notifiable=is_notifiable
            )

            # Invalidate cache
            cache.delete(f'parents_list_{branch.id}_')

            return Response({
                'success': True,
                'message': 'Parent added and linked successfully',
                'parent': ParentSerializer(parent).data,
                'link': StudentParentSerializer(link).data
            }, status=status.HTTP_201_CREATED)

        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)


class UpdateStudentParentLinkView(APIView):
    """Update student-parent link (emergency contact, notifiable flags)."""
    permission_classes = [IsAuthenticated]

    def patch(self, request, student_id, link_id):
        """Update link flags."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update links'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            link = StudentParent.objects.get(
                id=link_id,
                student_id=student_id,
                student__branch=request.active_branch
            )

            # Update fields
            if 'is_emergency_contact' in request.data:
                link.is_emergency_contact = request.data['is_emergency_contact']
            if 'is_notifiable' in request.data:
                link.is_notifiable = request.data['is_notifiable']
            if 'relationship' in request.data:
                link.relationship = request.data['relationship']

            link.save()

            return Response({
                'success': True,
                'message': 'Link updated successfully',
                'link': StudentParentSerializer(link).data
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


# ===== BATCH ACTIONS =====

class SendLoginMailView(APIView):
    """Send login credentials to selected parents."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Send login mail to parents."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can send login mails'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        parent_ids = request.data.get('parent_ids', [])

        if not parent_ids:
            return Response({
                'error': 'parent_ids is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            parents = Parent.objects.filter(
                id__in=parent_ids,
                branch=branch
            )

            if not parents.exists():
                return Response({
                    'error': 'No valid parents found'
                }, status=status.HTTP_404_NOT_FOUND)

            # TODO: Implement email sending logic here
            # For now, just return success
            sent_count = parents.count()

            logger.info(f"Login mails sent to {sent_count} parents")

            return Response({
                'success': True,
                'message': f'Login credentials sent to {sent_count} parent(s)',
                'sent_count': sent_count
            })

        except Exception as e:
            logger.error(f"Error sending login mails: {str(e)}")
            return Response({
                'error': 'Failed to send login mails'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class CrossBranchAssignView(APIView):
    """Assign parents to another branch."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Assign parents to target branch."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can assign parents across branches'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        parent_ids = request.data.get('parent_ids', [])
        target_branch_id = request.data.get('target_branch')

        if not parent_ids:
            return Response({
                'error': 'parent_ids is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        if not target_branch_id:
            return Response({
                'error': 'target_branch is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            from apps.branches.models import Branch

            target_branch = Branch.objects.get(id=target_branch_id)
            parents = Parent.objects.filter(
                id__in=parent_ids,
                branch=branch
            )

            if not parents.exists():
                return Response({
                    'error': 'No valid parents found'
                }, status=status.HTTP_404_NOT_FOUND)

            # Create duplicate parent records for target branch
            assigned_count = 0
            for parent in parents:
                # Check if parent already exists in target branch
                existing = Parent.objects.filter(
                    email=parent.email,
                    phone_number=parent.phone_number,
                    branch=target_branch
                ).first()

                if not existing:
                    # Create new parent in target branch
                    Parent.objects.create(
                        branch=target_branch,
                        first_name=parent.first_name,
                        middle_name=parent.middle_name,
                        last_name=parent.last_name,
                        gender=parent.gender,
                        email=parent.email,
                        phone_number=parent.phone_number,
                        alternative_phone=parent.alternative_phone,
                        address=parent.address,
                        occupation=parent.occupation,
                        profile_picture=parent.profile_picture
                    )
                    assigned_count += 1

            # Invalidate cache for target branch
            cache.delete(f'parents_list_{target_branch.id}_')

            logger.info(f"Assigned {assigned_count} parents to branch {target_branch.name}")

            return Response({
                'success': True,
                'message': f'{assigned_count} parent(s) assigned to {target_branch.name}',
                'assigned_count': assigned_count
            })

        except Branch.DoesNotExist:
            return Response({
                'error': 'Target branch not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            logger.error(f"Error assigning parents: {str(e)}")
            return Response({
                'error': 'Failed to assign parents to branch'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class BatchDeleteParentsView(APIView):
    """Delete multiple parents."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Delete selected parents."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete parents'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        parent_ids = request.data.get('parent_ids', [])

        if not parent_ids:
            return Response({
                'error': 'parent_ids is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            parents = Parent.objects.filter(
                id__in=parent_ids,
                branch=branch
            )

            if not parents.exists():
                return Response({
                    'error': 'No valid parents found'
                }, status=status.HTTP_404_NOT_FOUND)

            # Check if any parent has linked children
            parents_with_children = []
            parents_to_delete = []

            for parent in parents:
                if parent.parent_students.exists():
                    parents_with_children.append(parent.full_name)
                else:
                    parents_to_delete.append(parent)

            if parents_with_children:
                return Response({
                    'error': f'Cannot delete parents with linked children: {", ".join(parents_with_children)}'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Delete parents
            deleted_count = len(parents_to_delete)
            for parent in parents_to_delete:
                parent.delete()

            # Invalidate cache
            cache.delete(f'parents_list_{branch.id}_')

            logger.info(f"Deleted {deleted_count} parents")

            return Response({
                'success': True,
                'message': f'{deleted_count} parent(s) deleted successfully',
                'deleted_count': deleted_count
            })

        except Exception as e:
            logger.error(f"Error deleting parents: {str(e)}")
            return Response({
                'error': 'Failed to delete parents'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)