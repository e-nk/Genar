from django.urls import path

from apps.employees.views import AssignClassroomsView, LinkStudentToEmployeeView
from . import views

app_name = 'academics'

urlpatterns = [
	# ===== ACADEMIC YEARS =====
    path('academic-years/', views.AcademicYearListView.as_view(), name='academic-year-list'),
		path('academic-years/create/', views.AcademicYearCreateView.as_view(), name='academic-year-create'),
    path('academic-years/<int:year_id>/', views.AcademicYearDetailView.as_view(), name='academic-year-detail'),

		# Academic Year Terms/Sessions
		path('academic-years/<int:year_id>/terms/', views.TermListView.as_view(), name='term-list'),
		path('academic-years/<int:year_id>/terms/create/', views.TermCreateView.as_view(), name='term-create'),
		path('academic-years/<int:year_id>/terms/<int:term_id>/', views.TermDetailView.as_view(), name='term-detail'),

    # ===== CURRICULA =====
    path('curricula/', views.CurriculumListView.as_view(), name='curriculum-list'),
    path('curricula/create/', views.CurriculumCreateView.as_view(), name='curriculum-create'),
    path('curricula/<int:curriculum_id>/', views.CurriculumDetailView.as_view(), name='curriculum-detail'),
    
    # ===== CURRICULUM LEVELS =====
    path('curricula/<int:curriculum_id>/levels/', views.CurriculumLevelListView.as_view(), name='curriculum-level-list'),
    path('curricula/<int:curriculum_id>/levels/create/', views.CurriculumLevelCreateView.as_view(), name='curriculum-level-create'),
    path('curricula/<int:curriculum_id>/levels/<int:level_id>/', views.CurriculumLevelDetailView.as_view(), name='curriculum-level-detail'),
    
    # ===== SUBJECTS =====
    path('curricula/<int:curriculum_id>/subjects/', views.SubjectListView.as_view(), name='subject-list'),
    path('curricula/<int:curriculum_id>/subjects/create/', views.SubjectCreateView.as_view(), name='subject-create'),
    path('curricula/<int:curriculum_id>/subjects/<int:subject_id>/', views.SubjectDetailView.as_view(), name='subject-detail'),
    
    # ===== GRADES =====
    path('curricula/<int:curriculum_id>/grades/', views.GradeListView.as_view(), name='grade-list'),
    path('curricula/<int:curriculum_id>/grades/create/', views.GradeCreateView.as_view(), name='grade-create'),
    path('curricula/<int:curriculum_id>/grades/<int:grade_id>/', views.GradeDetailView.as_view(), name='grade-detail'),

    # ===== GRADE TAGS =====
    path('curricula/<int:curriculum_id>/grade-tags/', views.GradeTagListView.as_view(), name='grade-tag-list'),
    path('curricula/<int:curriculum_id>/grade-tags/create/', views.GradeTagCreateView.as_view(), name='grade-tag-create'),
    path('curricula/<int:curriculum_id>/grade-tags/<int:tag_id>/', views.GradeTagDetailView.as_view(), name='grade-tag-detail'),

    # ===== GRADING PRESETS =====
    path('curricula/<int:curriculum_id>/grading-presets/', views.GradingPresetListView.as_view(), name='grading-preset-list'),
    path('curricula/<int:curriculum_id>/grading-presets/create/', views.GradingPresetCreateView.as_view(), name='grading-preset-create'),
    path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/', views.GradingPresetDetailView.as_view(), name='grading-preset-detail'),
		path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/check-status/', views.GradingPresetCheckStatusView.as_view(), name='grading-preset-check-status'),
		path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/refresh-status/', views.GradingPresetRefreshStatusView.as_view(), name='grading-preset-refresh-status'),

    
    # Grading Preset Subjects
    path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/subjects/add/', views.GradingPresetSubjectAddView.as_view(), name='grading-preset-subject-add'),
    path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/subjects/<int:subject_id>/remove/', views.GradingPresetSubjectRemoveView.as_view(), name='grading-preset-subject-remove'),

    # Grading Criteria (Mean Grade Configuration)
    path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/criteria/create/', views.GradingCriteriaCreateView.as_view(), name='grading-criteria-create'),
    path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/criteria/<int:criteria_id>/', views.GradingCriteriaDetailView.as_view(), name='grading-criteria-detail'),

    # ===== ASSESSMENT TYPES =====
    path('curricula/<int:curriculum_id>/assessment-types/', views.AssessmentTypeListView.as_view(), name='assessment-type-list'),
    path('curricula/<int:curriculum_id>/assessment-types/create/', views.AssessmentTypeCreateView.as_view(), name='assessment-type-create'),
    path('curricula/<int:curriculum_id>/assessment-types/<int:assessment_type_id>/', views.AssessmentTypeDetailView.as_view(), name='assessment-type-detail'),

		# Subject Grading (add at the end)
		path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/subjects/<int:subject_id>/gradings/', views.SubjectGradingListView.as_view(), name='subject-grading-list'),
		path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/subjects/<int:subject_id>/gradings/create/', views.SubjectGradingCreateView.as_view(), name='subject-grading-create'),
		path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/subjects/<int:subject_id>/gradings/copy/', views.SubjectGradingCopyView.as_view(), name='subject-grading-copy'),
		path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/subjects/<int:subject_id>/gradings/<int:grading_id>/', views.SubjectGradingDetailView.as_view(), name='subject-grading-detail'),

		# ===== OVERALL GRADING =====
		path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/overall-gradings/', views.OverallGradingListView.as_view(), name='overall-grading-list'),
		path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/overall-gradings/create/', views.OverallGradingCreateView.as_view(), name='overall-grading-create'),
		path('curricula/<int:curriculum_id>/grading-presets/<int:preset_id>/overall-gradings/<int:grading_id>/', views.OverallGradingDetailView.as_view(), name='overall-grading-detail'),


		# ===== STREAMS =====
		path('streams/', views.StreamListView.as_view(), name='stream-list'),
		path('streams/create/', views.StreamCreateView.as_view(), name='stream-create'),
		path('streams/<int:stream_id>/', views.StreamDetailView.as_view(), name='stream-detail'),

		# ===== CLASSROOMS =====
		path('classrooms/', views.ClassroomListView.as_view(), name='classroom-list'),
		path('classrooms/create/', views.ClassroomCreateView.as_view(), name='classroom-create'),
		path('classrooms/<int:classroom_id>/', views.ClassroomDetailView.as_view(), name='classroom-detail'),
		path('classrooms/<int:classroom_id>/students/', views.ClassroomStudentsView.as_view(), name='classroom-students'),

		# Classroom Batch Actions
		path('classrooms/<int:classroom_id>/remove-students/', views.ClassroomRemoveStudentsView.as_view(), name='classroom-remove-students'),
		path('classrooms/<int:classroom_id>/allocate-students/', views.ClassroomAllocateStudentsView.as_view(), name='classroom-allocate-students'),
		path('classrooms/<int:classroom_id>/assign-cross-branch/', views.ClassroomCrossBranchAssignView.as_view(), name='classroom-cross-branch-assign'),
		path('classrooms/<int:classroom_id>/add-subjects/', views.ClassroomAddSubjectsView.as_view(), name='classroom-add-subjects'),
		path('classrooms/<int:classroom_id>/remove-subjects/', views.ClassroomRemoveSubjectsView.as_view(), name='classroom-remove-subjects'),
		path('classrooms/promote-all/', views.ClassroomPromoteAllView.as_view(), name='classroom-promote-all'),
		path('classrooms/batch-assign-subjects/', views.ClassroomBatchAssignSubjectsView.as_view(), name='classroom-batch-assign-subjects'),
		path('classrooms/batch-remove-subjects/', views.ClassroomBatchRemoveSubjectsView.as_view(), name='classroom-batch-remove-subjects'),
		path('classrooms/diagnostics/', views.ClassroomDiagnosticsView.as_view(), name='classroom-diagnostics'),
		path('classrooms/<int:classroom_id>/reactivate/', views.ClassroomReactivateView.as_view(), name='classroom-reactivate'),

		path('<int:employee_id>/assign-classrooms/', AssignClassroomsView.as_view(), name='assign-classrooms'),
    path('<int:employee_id>/link-student/', LinkStudentToEmployeeView.as_view(), name='link-student'),

	# ===== ASSESSMENTS =====
	path('assessments/', views.AssessmentListView.as_view(), name='assessment-list'),
	path('assessments/create/', views.AssessmentCreateView.as_view(), name='assessment-create'),
	path('assessments/batch-update/', views.AssessmentBatchUpdateView.as_view(), name='assessment-batch-update'),
	path('assessments/<int:assessment_id>/', views.AssessmentDetailView.as_view(), name='assessment-detail'),
	path('assessments/<int:assessment_id>/duplicate/', views.AssessmentDuplicateView.as_view(), name='assessment-duplicate'),
	path('assessments/<int:assessment_id>/schedule-close/', views.AssessmentScheduleCloseView.as_view(), name='assessment-schedule-close'),
	path('assessments/<int:assessment_id>/schedule-open/', views.AssessmentScheduleOpenView.as_view(), name='assessment-schedule-open'),
	path('assessments/<int:assessment_id>/toggle-close/', views.AssessmentToggleCloseView.as_view(), name='assessment-toggle-close'),
	path('assessments/<int:assessment_id>/regrade/', views.AssessmentRegradeView.as_view(), name='assessment-regrade'),
	path('assessments/<int:assessment_id>/rerank/', views.AssessmentRerankView.as_view(), name='assessment-rerank'),
	path('assessments/<int:assessment_id>/statistics/', views.AssessmentStatisticsView.as_view(), name='assessment-statistics'),

	# ===== ASSESSMENT COMBINATIONS =====
	path('assessments/<int:assessment_id>/combinations/', views.AssessmentCombinationListView.as_view(), name='assessment-combination-list'),
	path('assessments/<int:assessment_id>/combinations/add/', views.AssessmentCombinationAddView.as_view(), name='assessment-combination-add'),
	path('assessments/<int:assessment_id>/combinations/<int:combination_id>/', views.AssessmentCombinationDetailView.as_view(), name='assessment-combination-detail'),
	path('assessments/<int:assessment_id>/combinations/combine/', views.AssessmentCombineView.as_view(), name='assessment-combine'),
	path('assessments/<int:assessment_id>/available-for-combination/', views.AvailableAssessmentsForCombinationView.as_view(), name='available-for-combination'),

	# ===== ASSESSMENT PAPERS =====
	path('assessments/<int:assessment_id>/papers/', views.AssessmentPaperListView.as_view(), name='assessment-paper-list'),
	path('assessments/<int:assessment_id>/papers/create/', views.AssessmentPaperCreateView.as_view(), name='assessment-paper-create'),
	path('assessments/<int:assessment_id>/papers/<int:paper_id>/', views.AssessmentPaperDetailView.as_view(), name='assessment-paper-detail'),
	path('assessments/<int:assessment_id>/subjects/', views.AssessmentSubjectsView.as_view(), name='assessment-subjects'),

	# ===== ASSESSMENT STUDENT ENROLLMENT =====
	path('assessments/<int:assessment_id>/students/', views.AssessmentStudentListView.as_view(), name='assessment-student-list'),
	path('assessments/<int:assessment_id>/students/enroll/', views.AssessmentStudentEnrollView.as_view(), name='assessment-student-enroll'),
	path('assessments/<int:assessment_id>/students/<int:student_id>/remove/', views.AssessmentStudentRemoveView.as_view(), name='assessment-student-remove'),
	path('assessments/<int:assessment_id>/classrooms/', views.AssessmentClassroomsView.as_view(), name='assessment-classrooms'),
	path('assessments/<int:assessment_id>/classrooms/stats/', views.AssessmentClassroomStatsView.as_view(), name='assessment-classroom-stats'),
	path('assessments/<int:assessment_id>/classrooms/<int:classroom_id>/results/', views.ClassroomResultsView.as_view(), name='classroom-results'),
	path('assessments/<int:assessment_id>/overall-results/', views.OverallStudentResultsView.as_view(), name='overall-results'),
	path('assessments/<int:assessment_id>/grade-distribution/', views.GradeDistributionView.as_view(), name='grade-distribution'),
	path('assessments/<int:assessment_id>/subject-ranking/', views.SubjectRankingView.as_view(), name='subject-ranking'),
	path('assessments/<int:assessment_id>/subject-analysis/', views.SubjectAnalysisView.as_view(), name='subject-analysis'),
	path('assessments/<int:assessment_id>/mark-sheets/', views.MarkSheetsView.as_view(), name='mark-sheets'),
	path('assessments/<int:assessment_id>/top-bottom/', views.TopBottomPerformersView.as_view(), name='top-bottom-performers'),
	path('assessments/<int:assessment_id>/subject-top-bottom/', views.SubjectTopBottomView.as_view(), name='subject-top-bottom'),
	path('assessments/<int:assessment_id>/deviation-ranking/', views.DeviationRankingView.as_view(), name='deviation-ranking'),

	# ===== ASSESSMENT RESULTS =====
	path('assessments/<int:assessment_id>/results/', views.AssessmentResultsOverviewView.as_view(), name='assessment-results-overview'),
	path('assessments/<int:assessment_id>/results/<int:paper_id>/', views.AssessmentResultsSubmissionView.as_view(), name='assessment-results-submission'),
	path('assessments/<int:assessment_id>/results/<int:paper_id>/calculate-grade/', views.AssessmentResultsCalculateGradeView.as_view(), name='assessment-results-calculate-grade'),

	# Subject-based results submission (groups all papers for a subject)
	path('assessments/<int:assessment_id>/subjects/<int:subject_id>/results/', views.SubjectResultsSubmissionView.as_view(), name='subject-results-submission'),
	path('assessments/<int:assessment_id>/subjects/<int:subject_id>/calculate-grade/', views.SubjectGradeCalculationView.as_view(), name='subject-grade-calculation'),

	# ===== STUDENT REPORTS =====
	path('assessments/<int:assessment_id>/students/<int:student_id>/report/', views.StudentAssessmentReportView.as_view(), name='student-assessment-report'),
	path('assessments/<int:assessment_id>/students/<int:student_id>/report/pdf/', views.StudentAssessmentReportPDFView.as_view(), name='student-assessment-report-pdf'),
]

