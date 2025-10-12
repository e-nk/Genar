from rest_framework.authentication import TokenAuthentication
from django.core.cache import cache
from django.db import connection
import logging

logger = logging.getLogger(__name__)


class TokenAuthenticationWithBranch(TokenAuthentication):
    """
    Custom token authentication that also sets the active branch.
    Only applies to tenant schemas (schools), not public schema (platform admin).
    """
    
    def authenticate(self, request):
        """Authenticate and set branch context."""
        # First, do the normal token authentication
        result = super().authenticate(request)
        
        if result is None:
            return None
        
        user, token = result
        
        # CRITICAL: Only set branch context for tenant schemas
        # Skip for public schema (platform admin)
        schema_name = connection.schema_name
        
        if schema_name != 'public':
            # This is a tenant (school) - set branch context
            self.set_branch_context(request, user)
        else:
            # This is platform admin - skip branch context
            logger.info(f"Skipping branch context for public schema user: {user.email}")
            request.active_branch = None
        
        return (user, token)
    
    def set_branch_context(self, request, user):
        """Set active branch for the user."""
        logger.info(f"Setting branch context for user: {user.email}")
        
        # Try to get from session first
        active_branch_id = request.session.get('active_branch_id') if hasattr(request, 'session') else None
        
        # If not in session, try cache
        if not active_branch_id:
            active_branch_id = cache.get(f'user_branch_{user.id}')
        
        if active_branch_id:
            try:
                from apps.branches.models import Branch
                request.active_branch = Branch.objects.get(
                    id=active_branch_id,
                    is_active=True
                )
                logger.info(f"✅ Branch set from session/cache: {request.active_branch.name}")
                return
            except Branch.DoesNotExist:
                logger.warning(f"Branch ID {active_branch_id} not found")
        
        # Get default branch
        request.active_branch = self.get_default_branch(user)
        
        if request.active_branch:
            # Save to cache
            cache.set(f'user_branch_{user.id}', request.active_branch.id, timeout=None)
            logger.info(f"✅ Set default branch: {request.active_branch.name}")
        else:
            logger.error(f"❌ NO BRANCH for user {user.email}")
    
    def get_default_branch(self, user):
        """Get user's default branch."""
        from apps.branches.models import Branch
        
        # Try employee profile
        try:
            if hasattr(user, 'employee_profile') and user.employee_profile:
                employee = user.employee_profile
                if employee.branch:
                    logger.info(f"Found branch from employee: {employee.branch.name}")
                    return employee.branch
        except Exception as e:
            logger.warning(f"Error getting employee branch: {e}")
        
        # Try parent profile
        try:
            if hasattr(user, 'parent_profile') and user.parent_profile:
                parent = user.parent_profile
                if parent.branch:
                    logger.info(f"Found branch from parent: {parent.branch.name}")
                    return parent.branch
        except Exception as e:
            logger.warning(f"Error getting parent branch: {e}")
        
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