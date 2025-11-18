from django.urls import path
from . import views

app_name = 'parents'

urlpatterns = [
    # Parents CRUD
    path('', views.ParentListView.as_view(), name='parent-list'),
    path('create/', views.ParentCreateView.as_view(), name='parent-create'),
    path('<int:parent_id>/', views.ParentDetailView.as_view(), name='parent-detail'),
    
    # Student-Parent Linking
    path('students/<int:student_id>/parents/', views.StudentParentsListView.as_view(), name='student-parents-list'),
    path('students/<int:student_id>/parents/add/', views.AddAndLinkParentView.as_view(), name='add-and-link-parent'),
    path('students/<int:student_id>/parents/link/', views.LinkParentToStudentView.as_view(), name='link-parent'),
    path('students/<int:student_id>/parents/<int:link_id>/', views.UpdateStudentParentLinkView.as_view(), name='update-link'),
    path('students/<int:student_id>/parents/<int:link_id>/unlink/', views.UnlinkParentFromStudentView.as_view(), name='unlink-parent'),

    # Batch Actions
    path('send-login-mail/', views.SendLoginMailView.as_view(), name='send-login-mail'),
    path('cross-branch-assign/', views.CrossBranchAssignView.as_view(), name='cross-branch-assign'),
    path('batch-delete/', views.BatchDeleteParentsView.as_view(), name='batch-delete'),
]