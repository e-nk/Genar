### BACKEND REPO
source env/bin/activate

### Create Your First Super Admin User
from django.contrib.auth.models import User
from apps.superadmin.models import SuperAdminUser

# Create Django user
user = User.objects.create_user(
    username='eskolhub@gmail.com',
    email='eskolhub@gmail.com',
    password='3UPxHsfa',
    first_name='Enock',
    last_name='Lagat'
)
user.is_staff = True
user.is_superuser = True
user.save()

# Create SuperAdminUser profile
admin_user = SuperAdminUser.objects.create(
    user=user,
    is_super_admin=True,
    phone='+254769905341'
)

print(f"Super admin created: {user.email}")