from django.utils.deprecation import MiddlewareMixin


class BranchContextMiddleware(MiddlewareMixin):
    """
    Middleware to set active branch context from session.
    This allows filtering data by branch across the application.
    """
    
    def process_request(self, request):
        """Add active branch to request."""
        if request.user.is_authenticated:
            # Get active branch from session
            active_branch_id = request.session.get('active_branch_id')
            
            if active_branch_id:
                try:
                    from apps.branches.models import Branch
                    request.active_branch = Branch.objects.get(
                        id=active_branch_id, 
                        is_active=True
                    )
                except Branch.DoesNotExist:
                    request.active_branch = None
            else:
                # Default to user's branch or main branch
                request.active_branch = self.get_user_default_branch(request.user)
        else:
            request.active_branch = None
    
    def get_user_default_branch(self, user):
        """Get user's default branch."""
        from apps.branches.models import Branch
        
        # Try to get from employee profile
        if hasattr(user, 'employee_profile'):
            return user.employee_profile.branch
        
        # Try to get from parent profile
        if hasattr(user, 'parent_profile'):
            return user.parent_profile.branch
        
        # Default to main branch
        try:
            return Branch.objects.get(is_main=True)
        except Branch.DoesNotExist:
            return None