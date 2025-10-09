from django_tenants.middleware.main import TenantMainMiddleware
from django.db import connection


class CustomTenantMiddleware(TenantMainMiddleware):
    """
    Custom tenant middleware that supports X-Tenant header.
    Stores request in instance variable to access it in get_tenant.
    """
    
    def process_request(self, request):
        """Store request for use in get_tenant."""
        # Store request so get_tenant can access it
        self.request = request
        
        # Call parent process_request
        return super().process_request(request)
    
    def get_tenant(self, domain_model, hostname):
        """
        Override to support X-Tenant header.
        Parent signature only has 2 params, not 3!
        """
        # Check for X-Tenant header from stored request
        tenant_identifier = None
        if hasattr(self, 'request'):
            tenant_identifier = self.request.META.get('HTTP_X_TENANT')
        
        if tenant_identifier:
            # Find domain by tenant identifier
            try:
                domain = domain_model.objects.select_related('tenant').get(
                    domain__icontains=tenant_identifier
                )
                return domain.tenant
            except domain_model.DoesNotExist:
                pass  # Fall through to normal resolution
        
        # Use standard hostname-based resolution
        return super().get_tenant(domain_model, hostname)