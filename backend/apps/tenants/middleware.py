from django_tenants.middleware.main import TenantMainMiddleware
from django.http import HttpResponseNotFound
from django.db import connection


class CustomTenantMiddleware(TenantMainMiddleware):
    """
    Custom tenant middleware that supports:
    1. Bypassing tenant routing for Railway domains
    2. Reading tenant from X-Tenant header
    3. Standard subdomain-based tenant routing
    """
    
    BYPASS_DOMAINS = [
        'railway.app',
        'localhost',
        '127.0.0.1',
    ]
    
    def should_bypass_tenant(self, hostname):
        """Check if this hostname should bypass tenant middleware."""
        for bypass in self.BYPASS_DOMAINS:
            if bypass in hostname:
                return True
        return False
    
    def get_tenant_from_header(self, request):
        """Extract tenant identifier from X-Tenant header."""
        return request.META.get('HTTP_X_TENANT')
    
    def get_tenant_from_hostname(self, hostname):
        """Extract tenant from hostname (subdomain)."""
        if 'eskolhub.com' in hostname:
            # Extract subdomain from angaza.eskolhub.com
            parts = hostname.split('.')
            if len(parts) >= 3:  # subdomain.eskolhub.com
                subdomain = parts[0]
                if subdomain not in ['www', 'eskolhub']:
                    return subdomain
        return None
    
    def get_tenant(self, model, hostname, request):
        """
        Resolve tenant from:
        1. X-Tenant header (priority)
        2. Hostname subdomain
        3. Bypass for Railway domains
        """
        
        # Check if we should bypass tenant routing
        if self.should_bypass_tenant(hostname):
            # Check for X-Tenant header
            tenant_identifier = self.get_tenant_from_header(request)
            if tenant_identifier:
                # Try to find tenant by subdomain
                try:
                    from apps.tenants.models import Domain
                    domain_obj = Domain.objects.select_related('tenant').get(
                        domain__icontains=tenant_identifier
                    )
                    return domain_obj.tenant
                except Domain.DoesNotExist:
                    return None
            
            # No header, use public schema
            return None
        
        # For eskolhub.com domains, use standard resolution
        if 'eskolhub.com' not in hostname:
            return None
        
        # Check X-Tenant header first
        tenant_identifier = self.get_tenant_from_header(request)
        if tenant_identifier:
            try:
                from apps.tenants.models import Domain
                domain_obj = Domain.objects.select_related('tenant').get(
                    domain__icontains=tenant_identifier
                )
                return domain_obj.tenant
            except Domain.DoesNotExist:
                pass
        
        # Fall back to hostname-based resolution
        return super().get_tenant(model, hostname, request)
    
    def process_request(self, request):
        """Process the request with tenant context."""
        hostname = self.hostname_from_request(request)
        
        # Check if we should bypass for Railway domains
        if self.should_bypass_tenant(hostname):
            # Check for X-Tenant header
            tenant_identifier = self.get_tenant_from_header(request)
            
            if tenant_identifier:
                # Set tenant schema from header
                try:
                    from apps.tenants.models import Domain
                    domain_obj = Domain.objects.select_related('tenant').get(
                        domain__icontains=tenant_identifier
                    )
                    connection.set_tenant(domain_obj.tenant)
                    request.tenant = domain_obj.tenant
                    return None
                except Domain.DoesNotExist:
                    # Invalid tenant in header, use public schema
                    connection.set_schema_to_public()
                    return None
            
            # No X-Tenant header, use public schema
            connection.set_schema_to_public()
            return None
        
        # For non-Railway domains without eskolhub.com, use public
        if 'eskolhub.com' not in hostname:
            connection.set_schema_to_public()
            return None
        
        # Check X-Tenant header for explicit tenant override
        tenant_identifier = self.get_tenant_from_header(request)
        if tenant_identifier:
            try:
                from apps.tenants.models import Domain
                domain_obj = Domain.objects.select_related('tenant').get(
                    domain__icontains=tenant_identifier
                )
                connection.set_tenant(domain_obj.tenant)
                request.tenant = domain_obj.tenant
                return None
            except Domain.DoesNotExist:
                pass  # Fall through to standard resolution
        
        # Use standard tenant resolution for eskolhub.com domains
        return super().process_request(request)