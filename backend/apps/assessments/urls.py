from django.urls import path
from . import views

app_name = 'assessments'

urlpatterns = [
    # Exams
    path('exams/', views.ExamListView.as_view(), name='exam-list'),
    path('exams/create/', views.ExamCreateView.as_view(), name='exam-create'),
    path('exams/<int:exam_id>/', views.ExamDetailView.as_view(), name='exam-detail'),
		path('exams/<int:exam_id>/publish/', views.ExamPublishView.as_view(), name='exam-publish'), 

		# Reports & Analytics
    path('exams/<int:exam_id>/summaries/', views.ExamSummariesView.as_view(), name='exam-summaries'),
    path('exams/<int:exam_id>/analytics/', views.ExamAnalyticsView.as_view(), name='exam-analytics'),
    path('exams/<int:exam_id>/export/', views.ExamExportView.as_view(), name='exam-export'),
    
    # Summary Updates
    path('summaries/<int:summary_id>/', views.StudentSummaryUpdateView.as_view(), name='summary-update'),
		path('summaries/<int:summary_id>/report/', views.StudentReportCardView.as_view(), name='student-report-card'),
    
    # Results Entry
    path('exam-subjects/<int:exam_subject_id>/results/', views.ExamSubjectResultsView.as_view(), name='exam-subject-results'),

		# Class Report
    path('exams/<int:exam_id>/class-report/', views.ExamClassReportView.as_view(), name='exam-class-report'),

		# PDF Export
		path('exams/<int:exam_id>/export-pdf/', views.ExamExportPDFView.as_view(), name='exam-export-pdf'),

]