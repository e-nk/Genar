from django.urls import path
from . import views

app_name = 'roles'

urlpatterns = [
    # Permissions
    path('permissions/', views.PermissionListView.as_view(), name='permission-list'),
    
    # Roles
    path('', views.RoleListView.as_view(), name='role-list'),
    path('create/', views.RoleCreateView.as_view(), name='role-create'),
    path('<int:role_id>/', views.RoleDetailView.as_view(), name='role-detail'),
    path('<int:role_id>/duplicate/', views.RoleDuplicateView.as_view(), name='role-duplicate'),
    
    # Staff Role Assignment
    path('assign/', views.StaffRoleAssignView.as_view(), name='staff-role-assign'),
    path('assignments/<int:staff_role_id>/remove/', views.StaffRoleRemoveView.as_view(), name='staff-role-remove'),
    
    # Current user permissions
    path('my-permissions/', views.UserPermissionsView.as_view(), name='my-permissions'),
]