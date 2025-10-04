from django.db import models
from django_tenants.models import TenantMixin, DomainMixin


class School(TenantMixin):
    """
    Each school gets its own schema.
    django-tenants automatically creates the schema.
    """
    
    # Link to master database organization
    organization_id = models.IntegerField()
    
    name = models.CharField(max_length=200)
    code = models.CharField(max_length=50, unique=True)
    
    # Branding
    logo = models.ImageField(upload_to='school_logos/', null=True, blank=True)
    primary_color = models.CharField(max_length=7, default='#0F1932')
    secondary_color = models.CharField(max_length=7, default='#24326B')
    
    # Settings
    is_multi_branch = models.BooleanField(default=False)
    
    created_on = models.DateTimeField(auto_now_add=True)
    
    # django-tenants will auto-create schema
    auto_create_schema = True
    
    class Meta:
        db_table = 'schools'
    
    def __str__(self):
        return self.name


class Domain(DomainMixin):
    """Maps domains to school schemas."""
    pass