import os
import sys
import django

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model
from apps.roles.models import StaffRole

User = get_user_model()

# Find all users with Super Admin role
super_admin_roles = StaffRole.objects.filter(
    role__name__icontains='super admin'
).select_related('user', 'role')

updated = 0
for staff_role in super_admin_roles:
    if not staff_role.user.is_staff:
        staff_role.user.is_staff = True
        staff_role.user.save()
        print(f"✅ Updated {staff_role.user.email} to is_staff=True")
        updated += 1
    else:
        print(f"ℹ️  {staff_role.user.email} already has is_staff=True")

print(f"\n✅ Updated {updated} users")
