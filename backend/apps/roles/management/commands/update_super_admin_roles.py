from django.core.management.base import BaseCommand
from apps.roles.models import Role

class Command(BaseCommand):
    help = 'Mark Super Admin role as is_super_admin=True'

    def handle(self, *args, **options):
        # Find roles with "super admin" in the name
        super_admin_roles = Role.objects.filter(name__icontains='super admin')
        
        if not super_admin_roles.exists():
            self.stdout.write(self.style.WARNING('No Super Admin role found'))
            return
        
        for role in super_admin_roles:
            role.is_super_admin = True
            role.save()
            self.stdout.write(self.style.SUCCESS(f'✅ Marked "{role.name}" as super admin role'))
        
        self.stdout.write(self.style.SUCCESS(f'\n🎉 Updated {super_admin_roles.count()} role(s)'))
