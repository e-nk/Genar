"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path("admin/", admin.site.urls),
		path('api/superadmin/', include('apps.superadmin.urls')),

		# School routes (tenant schemas)
    path('api/school/', include('apps.settings.urls')),
    path('api/school/branches/', include('apps.branches.urls')),
		path('api/school/academics/', include('apps.academics.urls')),
		path('api/school/students/', include('apps.students.urls')),
		path('api/school/parents/', include('apps.parents.urls')),
		path('api/school/attendance/', include('apps.attendance.urls')),
		path('api/school/roles/', include('apps.roles.urls')),
		path('api/school/employees/', include('apps.employees.urls')),
		path('api/school/assessments/', include('apps.assessments.urls')),
		path('api/school/finance/', include('apps.finance.urls')),

]


