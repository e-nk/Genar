from django.urls import path
from . import views


app_name = 'students'

urlpatterns = [
    path('', views.StudentListView.as_view(), name='student-list'),
    path('create/', views.StudentCreateView.as_view(), name='student-create'),
    path('upload-photo/', views.PhotoUploadView.as_view(), name='upload-photo'),
    path('import/', views.StudentImportView.as_view(), name='student-import'),
    path('cross-branch-assign/', views.StudentCrossBranchAssignView.as_view(), name='student-cross-branch-assign'),
    path('allocate-classroom/', views.StudentAllocateClassroomView.as_view(), name='student-allocate-classroom'),
    path('batch-update/', views.StudentBatchUpdateView.as_view(), name='student-batch-update'),
    path('<int:student_id>/', views.StudentDetailView.as_view(), name='student-detail'),
    path('<int:student_id>/subjects/', views.StudentSubjectsListView.as_view(), name='student-subjects-list'),
    path('<int:student_id>/subjects/add/', views.StudentSubjectsAddView.as_view(), name='student-subjects-add'),
    path('<int:student_id>/subjects/remove/', views.StudentSubjectsRemoveView.as_view(), name='student-subjects-remove'),
    path('<int:student_id>/classrooms/', views.StudentClassroomsListView.as_view(), name='student-classrooms-list'),
    path('<int:student_id>/unlink-employee/<int:link_id>/', views.StudentUnlinkEmployeeView.as_view(), name='student-unlink-employee'),
]
