from django.urls import path
from . import views

app_name = 'attendance'

urlpatterns = [
    # Dashboard
    path('dashboard/', views.AttendanceDashboardView.as_view(), name='dashboard'),
    
    # Sessions
    path('sessions/', views.AttendanceSessionListView.as_view(), name='session-list'),
    path('sessions/create/', views.AttendanceSessionCreateView.as_view(), name='session-create'),
    path('sessions/<int:session_id>/', views.AttendanceSessionDetailView.as_view(), name='session-detail'),
    path('sessions/<int:session_id>/mark/', views.BulkAttendanceMarkView.as_view(), name='bulk-mark'),
    
    # Student history
    path('students/<int:student_id>/history/', views.StudentAttendanceHistoryView.as_view(), name='student-history'),
]