from django.urls import path, include

urlpatterns = [
    # Super admin/platform routes (public schema)
    path('api/superadmin/', include('apps.superadmin.urls')),
]