from django_tenants.middleware.main import TenantMainMiddleware
from django.db import connection


class CustomTenantMiddleware(TenantMainMiddleware):
    """
    Custom tenant middleware that supports X-Tenant header
    and bypasses tenant routing for Railway/API domains.
    """
    
    BYPASS_HOSTNAMES = [
        'railway.app',
        'api.genar.app',
        'admin.genar.app',
        'genar.app',
        'www.genar.app',
        'localhost',
        '127.0.0.1',
    ]
    
    def should_bypass(self, hostname):
        """Check if hostname should bypass tenant routing."""
        for bypass in self.BYPASS_HOSTNAMES:
            if bypass in hostname:
                return True
        return False
    
    def process_request(self, request):
        """Store request and handle bypassing."""
        hostname = request.get_host().split(':')[0].lower()
        
        # Check if we should bypass tenant routing
        if self.should_bypass(hostname):
            # Check for X-Tenant header
            tenant_identifier = request.META.get('HTTP_X_TENANT')
            
            if tenant_identifier:
                # Try to find and set tenant from header
                try:
                    from apps.tenants.models import Domain
                    domain = Domain.objects.select_related('tenant').get(
                        domain__icontains=tenant_identifier
                    )
                    connection.set_tenant(domain.tenant)
                    request.tenant = domain.tenant
                    return None
                except Domain.DoesNotExist:
                    pass
            
            # No X-Tenant or tenant not found, use public schema
            connection.set_schema_to_public()
            request.tenant = None
            return None
        
        # For other domains (like subdomain.eskolhub.com), use standard routing
        # Store request for get_tenant
        self.request = request
        return super().process_request(request)
    
    def get_tenant(self, domain_model, hostname):
        """Override to support X-Tenant header for non-bypassed domains."""
        # Check for X-Tenant header
        tenant_identifier = None
        if hasattr(self, 'request'):
            tenant_identifier = self.request.META.get('HTTP_X_TENANT')
        
        if tenant_identifier:
            try:
                domain = domain_model.objects.select_related('tenant').get(
                    domain__icontains=tenant_identifier
                )
                return domain.tenant
            except domain_model.DoesNotExist:
                pass
        
        # Use standard hostname-based resolution
        return super().get_tenant(domain_model, hostname)