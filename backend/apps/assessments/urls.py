from django.urls import path
from . import views

app_name = 'assessments'

urlpatterns = [
    # Exams
    path('exams/', views.ExamListView.as_view(), name='exam-list'),
    path('exams/create/', views.ExamCreateView.as_view(), name='exam-create'),
    path('exams/<int:exam_id>/', views.ExamDetailView.as_view(), name='exam-detail'),
		path('exams/<int:exam_id>/publish/', views.ExamPublishView.as_view(), name='exam-publish'), 
    
    # Results Entry
    path('exam-subjects/<int:exam_subject_id>/results/', views.ExamSubjectResultsView.as_view(), name='exam-subject-results'),
]