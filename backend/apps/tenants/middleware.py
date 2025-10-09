from django_tenants.middleware.main import TenantMainMiddleware
from django.db import connection


class CustomTenantMiddleware(TenantMainMiddleware):
    """
    Custom tenant middleware that supports X-Tenant header.
    """
    
    def hostname_from_request(self, request):
        """Extract hostname, check for X-Tenant header override."""
        # Check for X-Tenant header first
        tenant_identifier = request.META.get('HTTP_X_TENANT')
        
        if tenant_identifier:
            # Store in request for later use
            request._tenant_identifier = tenant_identifier
        
        # Return actual hostname
        return request.get_host().split(':')[0].lower()
    
    def get_tenant(self, domain_model, hostname, request):
        """
        Get tenant from X-Tenant header or hostname.
        """
        # Check if X-Tenant header was set
        tenant_identifier = getattr(request, '_tenant_identifier', None)
        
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
        return super().get_tenant(domain_model, hostname, request)