from django.utils.deprecation import MiddlewareMixin
from django.core.cache import cache
import logging

logger = logging.getLogger(__name__)


class BranchContextMiddleware(MiddlewareMixin):
    """
    Middleware to set active branch context.
    """
    
    def process_request(self, request):
        """Add active branch to request."""
        logger.info(f"BranchContextMiddleware - Path: {request.path}, User: {request.user}")
        
        request.active_branch = None
        
        if not request.user.is_authenticated:
            logger.info("User not authenticated, skipping branch context")
            return
        
        logger.info(f"Processing branch for user: {request.user.email}")
        
        # Try to get active branch from session first
        active_branch_id = request.session.get('active_branch_id')
        logger.info(f"Session branch ID: {active_branch_id}")
        
        # If not in session, try cache
        if not active_branch_id:
            active_branch_id = cache.get(f'user_branch_{request.user.id}')
            logger.info(f"Cache branch ID: {active_branch_id}")
            if active_branch_id:
                # Save to session
                request.session['active_branch_id'] = active_branch_id
        
        if active_branch_id:
            try:
                from apps.branches.models import Branch
                request.active_branch = Branch.objects.get(
                    id=active_branch_id, 
                    is_active=True
                )
                logger.info(f"✅ Active branch set: {request.active_branch.name}")
                return
            except Branch.DoesNotExist:
                logger.warning(f"❌ Branch ID {active_branch_id} not found")
        
        # If no session/cache branch, get user's default branch
        logger.info("Attempting to get default branch")
        request.active_branch = self.get_user_default_branch(request.user)
        
        if request.active_branch:
            # Save to session and cache for next time
            request.session['active_branch_id'] = request.active_branch.id
            cache.set(f'user_branch_{request.user.id}', request.active_branch.id, timeout=None)
            logger.info(f"✅ Set default branch: {request.active_branch.name}")
        else:
            logger.error(f"❌ NO BRANCH FOUND for user {request.user.email}")
    
    def get_user_default_branch(self, user):
        """Get user's default branch."""
        from apps.branches.models import Branch
        
        # Try to get from employee profile
        try:
            if hasattr(user, 'employee_profile'):
                employee = user.employee_profile
                if employee and employee.branch:
                    logger.info(f"Found branch from employee: {employee.branch.name}")
                    return employee.branch
        except Exception as e:
            logger.warning(f"Error getting employee branch: {e}")
        
        # Default to main branch
        try:
            main_branch = Branch.objects.filter(is_main=True, is_active=True).first()
            if main_branch:
                logger.info(f"Using main branch: {main_branch.name}")
            else:
                logger.error("NO MAIN BRANCH EXISTS!")
            return main_branch
        except Exception as e:
            logger.error(f"Error getting main branch: {e}")
            return None