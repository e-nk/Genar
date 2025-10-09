from django_tenants.middleware.main import TenantMainMiddleware
from django.http import HttpResponseNotFound


class CustomTenantMiddleware(TenantMainMiddleware):
    """
    Custom tenant middleware that only activates for eskolhub.com domains.
    Allows Railway domains to bypass tenant routing.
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
    
    def get_tenant(self, model, hostname, request):
        # If accessing via Railway domain or localhost, skip tenant resolution
        if self.should_bypass_tenant(hostname):
            return None
        
        # Only apply tenant routing for eskolhub.com domains
        if 'eskolhub.com' not in hostname:
            return None
        
        # Normal tenant resolution for eskolhub.com domains
        return super().get_tenant(model, hostname, request)
    
    def process_request(self, request):
        hostname = self.hostname_from_request(request)
        
        # Bypass tenant middleware for Railway/localhost domains
        if self.should_bypass_tenant(hostname):
            from django.db import connection
            connection.set_schema_to_public()
            return None
        
        # Bypass for non-eskolhub domains
        if 'eskolhub.com' not in hostname:
            from django.db import connection
            connection.set_schema_to_public()
            return None
        
        # Process normally for school subdomains
        return super().process_request(request)