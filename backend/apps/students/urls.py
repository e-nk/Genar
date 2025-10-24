from django.urls import path
from . import views


app_name = 'students'

urlpatterns = [
    path('', views.StudentListView.as_view(), name='student-list'),
    path('create/', views.StudentCreateView.as_view(), name='student-create'),
    path('<int:student_id>/', views.StudentDetailView.as_view(), name='student-detail'),
		path('<int:student_id>/unlink-employee/<int:link_id>/', views.StudentUnlinkEmployeeView.as_view(), name='student-unlink-employee'),
]