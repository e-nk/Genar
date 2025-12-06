from django.urls import path
from . import views
from .views import (
    AssignClassroomsView, AvailableClassroomsView, EmployeeStudentLinksView, LinkStudentToEmployeeView, ReactivateEmployeeView,
    StaffSubjectsListView, StaffSubjectAssignView, StaffSubjectRemoveView,
    UnassignClassroomView, UnlinkStudentFromEmployeeView, UpdateEmployeeStudentLinkView,
)

app_name = 'employees'

urlpatterns = [
    # Employee CRUD
    path('', views.EmployeeListView.as_view(), name='employee-list'),
    path('create/', views.EmployeeCreateView.as_view(), name='employee-create'),
    path('<int:employee_id>/', views.EmployeeDetailView.as_view(), name='employee-detail'),
    
    # User Account Management
    path('<int:employee_id>/create-account/', views.CreateUserAccountView.as_view(), name='create-user-account'),
    
    # Role Management
    path('<int:employee_id>/assign-role/', views.AssignRoleView.as_view(), name='assign-role'),
    path('<int:employee_id>/roles/<int:staff_role_id>/remove/', views.RemoveRoleView.as_view(), name='remove-role'),
    
    # Statistics
    path('stats/', views.EmployeeStatsView.as_view(), name='employee-stats'),

		 # NEW: Classroom management
    path('<int:employee_id>/assign-classrooms/', AssignClassroomsView.as_view(), name='assign-classrooms'),
    path('<int:employee_id>/classrooms/<int:classroom_id>/', UnassignClassroomView.as_view(), name='unassign-classroom'),
		path('<int:employee_id>/available-classrooms/', AvailableClassroomsView.as_view(), name='available-classrooms'),

		# Reactivation
    path('<int:employee_id>/reactivate/', ReactivateEmployeeView.as_view(), name='reactivate-employee'),

		# Student linking
    path('<int:employee_id>/students/', EmployeeStudentLinksView.as_view(), name='employee-students'),
    path('<int:employee_id>/students/link/', LinkStudentToEmployeeView.as_view(), name='link-student'),
    path('<int:employee_id>/students/<int:link_id>/', UnlinkStudentFromEmployeeView.as_view(), name='unlink-student'),
    path('<int:employee_id>/students/<int:link_id>/update/', UpdateEmployeeStudentLinkView.as_view(), name='update-student-link'),

	# Staff Subjects
    path('<int:employee_id>/subjects/', StaffSubjectsListView.as_view(), name='staff-subjects'),
    path('<int:employee_id>/subjects/assign/', StaffSubjectAssignView.as_view(), name='assign-subject'),
    path('<int:employee_id>/subjects/<int:assignment_id>/', StaffSubjectRemoveView.as_view(), name='remove-subject'),

	# Batch Actions
    path('send-login-mail/', views.SendLoginMailView.as_view(), name='send-login-mail'),
    path('cross-branch-assign/', views.CrossBranchAssignView.as_view(), name='cross-branch-assign'),
    path('batch-delete/', views.BatchDeleteEmployeesView.as_view(), name='batch-delete'),

    # Serial Number
    path('next-serial-number/', views.NextSerialNumberView.as_view(), name='next-serial-number'),

    # Fix orphaned employees (no branch)
    path('fix-orphaned/', views.FixOrphanedEmployeesView.as_view(), name='fix-orphaned'),
]
