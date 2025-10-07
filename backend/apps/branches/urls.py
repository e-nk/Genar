from django.urls import path
from . import views

app_name = 'branches'

urlpatterns = [
    path('', views.BranchListCreateView.as_view(), name='branch-list-create'),
    path('<int:branch_id>/', views.BranchDetailView.as_view(), name='branch-detail'),
]