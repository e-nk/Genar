from django.urls import path
from . import views

app_name = 'attendance'

urlpatterns = [
    # Dashboard
    path('dashboard/', views.AttendanceDashboardView.as_view(), name='dashboard'),

    # Classrooms overview (all classrooms with attendance status)
    path('classrooms/', views.ClassroomsAttendanceView.as_view(), name='classrooms'),

    # Reports
    path('reports/', views.AttendanceReportView.as_view(), name='reports'),
    path('export/', views.AttendanceExportView.as_view(), name='export'),

    # Sessions
    path('sessions/', views.AttendanceSessionListView.as_view(), name='session-list'),
    path('sessions/create/', views.AttendanceSessionCreateView.as_view(), name='session-create'),
    path('sessions/<int:session_id>/', views.AttendanceSessionDetailView.as_view(), name='session-detail'),
    path('sessions/<int:session_id>/mark/', views.BulkAttendanceMarkView.as_view(), name='bulk-mark'),

    # Student history
    path('students/<int:student_id>/history/', views.StudentAttendanceHistoryView.as_view(), name='student-history'),
]