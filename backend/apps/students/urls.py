from django.urls import path
from . import views
from .views import StudentUnlinkEmployeeView

app_name = 'students'

urlpatterns = [
    path('', views.StudentListView.as_view(), name='student-list'),
    path('create/', views.StudentCreateView.as_view(), name='student-create'),
    path('<int:student_id>/', views.StudentDetailView.as_view(), name='student-detail'),
		path('<int:student_id>/unlink-employee/<int:link_id>/', StudentUnlinkEmployeeView.as_view()),
]