from django.utils.deprecation import MiddlewareMixin
import logging

logger = logging.getLogger(__name__)


class BranchContextMiddleware(MiddlewareMixin):
    """
    Middleware to set active branch context from session.
    """
    
    def process_request(self, request):
        """Add active branch to request."""
        request.active_branch = None
        
        if not request.user.is_authenticated:
            return
        
        # Try to get active branch from session
        active_branch_id = request.session.get('active_branch_id')
        
        if active_branch_id:
            try:
                from apps.branches.models import Branch
                request.active_branch = Branch.objects.get(
                    id=active_branch_id, 
                    is_active=True
                )
                logger.info(f"Active branch from session: {request.active_branch.name}")
                return
            except Branch.DoesNotExist:
                logger.warning(f"Branch ID {active_branch_id} not found in session")
        
        # If no session branch, try to get user's default branch
        request.active_branch = self.get_user_default_branch(request.user)
        
        if request.active_branch:
            # Save to session for next time
            request.session['active_branch_id'] = request.active_branch.id
            logger.info(f"Set default branch: {request.active_branch.name}")
        else:
            logger.warning(f"No branch found for user {request.user.email}")
    
    def get_user_default_branch(self, user):
        """Get user's default branch."""
        from apps.branches.models import Branch
        
        # Try to get from employee profile
        if hasattr(user, 'employee_profile') and user.employee_profile.branch:
            return user.employee_profile.branch
        
        # Try to get from parent profile
        if hasattr(user, 'parent_profile') and user.parent_profile.branch:
            return user.parent_profile.branch
        
        # Default to main branch for this tenant
        try:
            return Branch.objects.filter(is_main=True, is_active=True).first()
        except Branch.DoesNotExist:
            return None