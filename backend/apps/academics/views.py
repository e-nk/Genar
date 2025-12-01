from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.db import transaction
from django.db.models import Q, Avg, Max
from django.core.cache import cache

from .models import (
    AcademicYear, Class, Curriculum, CurriculumLevel, Subject, Grade, GradeTag,
    GradingPreset, GradingPresetSubject, GradingCriteria, GradingCriteriaSubject,
    AssessmentType, SubjectGrading, OverallGrading, Term, Stream, Assessment, AssessmentPaper,
    AssessmentStudent, AssessmentClassroom, AssessmentResult, AssessmentCombination
)
from apps.students.models import Student
from .serializers import (
    AcademicYearSerializer, CurriculumSerializer, CurriculumDetailSerializer,
    CurriculumLevelSerializer, SubjectSerializer, GradeSerializer, GradeTagSerializer,
    GradingPresetSerializer, GradingPresetSubjectSerializer, GradingCriteriaSerializer,
    AssessmentTypeSerializer, ClassroomSerializer, TermSerializer, StreamSerializer,
    AssessmentSerializer, AssessmentPaperSerializer, AssessmentStudentSerializer,
    AssessmentResultSerializer, OverallGradingSerializer
)

import logging

logger = logging.getLogger(__name__)

# ===== CURRICULA VIEWS =====

class CurriculumListView(APIView):
    """List all curricula for current branch."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all curricula filtered by active branch."""
        branch = getattr(request, 'active_branch', None)
        
        logger.info(f"CurriculumListView - User: {request.user.email}, Branch: {branch}")
        
        if not branch:
            logger.error(f"No active branch for user {request.user.email}")
            return Response({
                'error': 'No active branch found. Please contact support.'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        logger.info(f"Fetching curricula for branch: {branch.name}")
        
        curricula = Curriculum.objects.filter(
            branch=branch,
            is_active=True
        ).select_related('branch')
        
        logger.info(f"Found {curricula.count()} curricula")
        
        serializer = CurriculumSerializer(curricula, many=True)
        
        return Response({
            'curricula': serializer.data
        })


class CurriculumCreateView(APIView):
    """Create new curriculum."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Create new curriculum."""
        logger.info(f"CurriculumCreateView - User: {request.user.email}")
        logger.info(f"Request data: {request.data}")
        
        # Check if user is admin
        if not request.user.is_staff:
            logger.warning(f"Non-admin user {request.user.email} tried to create curriculum")
            return Response({
                'error': 'Only school admins can create curricula'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        logger.info(f"Active branch: {branch}")
        
        if not branch:
            logger.error(f"No active branch for user {request.user.email}")
            return Response({
                'error': 'No active branch found. Please contact support.'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Add branch to data
        data = request.data.copy()
        data['branch'] = branch.id
        
        logger.info(f"Creating curriculum with data: {data}")
        
        serializer = CurriculumSerializer(data=data)
        
        if serializer.is_valid():
            curriculum = serializer.save()
            logger.info(f"Curriculum created successfully: {curriculum.name}")
            
            return Response({
                'success': True,
                'message': 'Curriculum created successfully',
                'curriculum': CurriculumSerializer(curriculum).data
            }, status=status.HTTP_201_CREATED)
        
        logger.error(f"Validation errors: {serializer.errors}")
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class CurriculumDetailView(APIView):
    """Get, update, or delete a curriculum."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, curriculum_id):
        """Get curriculum details with all related data."""
        try:
            curriculum = Curriculum.objects.prefetch_related(
                'levels', 'subjects', 'grades', 'grading_presets',
                'assessment_types'
            ).get(id=curriculum_id, branch=request.active_branch)
            
            serializer = CurriculumDetailSerializer(curriculum)
            return Response(serializer.data)
            
        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def patch(self, request, curriculum_id):
        """Update curriculum."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update curricula'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )
            
            serializer = CurriculumSerializer(
                curriculum,
                data=request.data,
                partial=True
            )
            
            if serializer.is_valid():
                curriculum = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Curriculum updated successfully',
                    'curriculum': CurriculumSerializer(curriculum).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, curriculum_id):
        """Deactivate curriculum (soft delete)."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete curricula'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )
            
            # Soft delete
            curriculum.is_active = False
            curriculum.save()
            
            return Response({
                'success': True,
                'message': 'Curriculum deactivated successfully'
            })
            
        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)


# ===== CURRICULUM LEVELS =====

class CurriculumLevelListView(APIView):
    """List all levels for a curriculum."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, curriculum_id):
        """Get all levels for curriculum."""
        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )
            
            levels = CurriculumLevel.objects.filter(
                curriculum=curriculum
            ).order_by('level_number')
            
            serializer = CurriculumLevelSerializer(levels, many=True)
            return Response({
                'levels': serializer.data
            })
            
        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)


class CurriculumLevelCreateView(APIView):
    """Create academic level for curriculum."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, curriculum_id):
        """Create new curriculum level."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create levels'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )
            
            data = request.data.copy()
            data['curriculum'] = curriculum.id
            
            serializer = CurriculumLevelSerializer(data=data)
            
            if serializer.is_valid():
                level = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Level created successfully',
                    'level': CurriculumLevelSerializer(level).data
                }, status=status.HTTP_201_CREATED)
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)


class CurriculumLevelDetailView(APIView):
    """Update or delete a curriculum level."""
    permission_classes = [IsAuthenticated]
    
    def patch(self, request, curriculum_id, level_id):
        """Update curriculum level."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update levels'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            level = CurriculumLevel.objects.get(
                id=level_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            serializer = CurriculumLevelSerializer(
                level,
                data=request.data,
                partial=True
            )
            
            if serializer.is_valid():
                level = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Level updated successfully',
                    'level': CurriculumLevelSerializer(level).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except CurriculumLevel.DoesNotExist:
            return Response({
                'error': 'Level not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, curriculum_id, level_id):
        """Delete curriculum level."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete levels'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            level = CurriculumLevel.objects.get(
                id=level_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            level.delete()
            
            return Response({
                'success': True,
                'message': 'Level deleted successfully'
            })
            
        except CurriculumLevel.DoesNotExist:
            return Response({
                'error': 'Level not found'
            }, status=status.HTTP_404_NOT_FOUND)


# ===== SUBJECTS =====

class SubjectListView(APIView):
    """List all subjects for a curriculum."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, curriculum_id):
        """Get all subjects for curriculum."""
        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )
            
            subjects = Subject.objects.filter(
                curriculum=curriculum
            ).order_by('name')
            
            serializer = SubjectSerializer(subjects, many=True)
            return Response({
                'subjects': serializer.data
            })
            
        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)


class SubjectCreateView(APIView):
    """Create subject for curriculum."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, curriculum_id):
        """Create new subject."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create subjects'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )
            
            data = request.data.copy()
            data['curriculum'] = curriculum.id
            
            serializer = SubjectSerializer(data=data)
            
            if serializer.is_valid():
                subject = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Subject created successfully',
                    'subject': SubjectSerializer(subject).data
                }, status=status.HTTP_201_CREATED)
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)


class SubjectDetailView(APIView):
    """Update or delete a subject."""
    permission_classes = [IsAuthenticated]
    
    def patch(self, request, curriculum_id, subject_id):
        """Update subject."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update subjects'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            subject = Subject.objects.get(
                id=subject_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            serializer = SubjectSerializer(
                subject,
                data=request.data,
                partial=True
            )
            
            if serializer.is_valid():
                subject = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Subject updated successfully',
                    'subject': SubjectSerializer(subject).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Subject.DoesNotExist:
            return Response({
                'error': 'Subject not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, curriculum_id, subject_id):
        """Delete subject."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete subjects'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            subject = Subject.objects.get(
                id=subject_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            subject.delete()
            
            return Response({
                'success': True,
                'message': 'Subject deleted successfully'
            })
            
        except Subject.DoesNotExist:
            return Response({
                'error': 'Subject not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
# ===== GRADES =====

class GradeListView(APIView):
    """List all grades for a curriculum."""
    permission_classes = [IsAuthenticated]

    def get(self, request, curriculum_id):
        """Get all grades for curriculum. Filter by tag or untagged."""
        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )

            grades = Grade.objects.filter(
                curriculum=curriculum
            )

            # Filter by tag if provided, or filter for untagged grades
            tag_id = request.query_params.get('tag')
            untagged = request.query_params.get('untagged')

            if tag_id:
                # Filter by specific tag
                grades = grades.filter(tag_id=tag_id)
            elif untagged == 'true':
                # Filter for untagged grades only (tag is null)
                grades = grades.filter(tag__isnull=True)

            grades = grades.order_by('-points')  # Highest points first

            serializer = GradeSerializer(grades, many=True)
            return Response({
                'grades': serializer.data
            })

        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)


class GradeCreateView(APIView):
    """Create grade for curriculum."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, curriculum_id):
        """Create new grade."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create grades'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )
            
            data = request.data.copy()
            data['curriculum'] = curriculum.id
            
            serializer = GradeSerializer(data=data)
            
            if serializer.is_valid():
                grade = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Grade created successfully',
                    'grade': GradeSerializer(grade).data
                }, status=status.HTTP_201_CREATED)
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)


class GradeDetailView(APIView):
    """Update or delete a grade."""
    permission_classes = [IsAuthenticated]
    
    def patch(self, request, curriculum_id, grade_id):
        """Update grade."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update grades'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            grade = Grade.objects.get(
                id=grade_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            serializer = GradeSerializer(
                grade,
                data=request.data,
                partial=True
            )
            
            if serializer.is_valid():
                grade = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Grade updated successfully',
                    'grade': GradeSerializer(grade).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Grade.DoesNotExist:
            return Response({
                'error': 'Grade not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, curriculum_id, grade_id):
        """Delete grade."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete grades'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            grade = Grade.objects.get(
                id=grade_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            grade.delete()
            
            return Response({
                'success': True,
                'message': 'Grade deleted successfully'
            })
            
        except Grade.DoesNotExist:
            return Response({
                'error': 'Grade not found'
            }, status=status.HTTP_404_NOT_FOUND)


# ===== GRADE TAGS =====

class GradeTagListView(APIView):
    """List all grade tags for a curriculum."""
    permission_classes = [IsAuthenticated]

    def get(self, request, curriculum_id):
        """Get all grade tags for curriculum."""
        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )

            tags = GradeTag.objects.filter(
                curriculum=curriculum
            ).order_by('name')

            serializer = GradeTagSerializer(tags, many=True)
            return Response({
                'tags': serializer.data
            })

        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)


class GradeTagCreateView(APIView):
    """Create grade tag for curriculum."""
    permission_classes = [IsAuthenticated]

    def post(self, request, curriculum_id):
        """Create new grade tag."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create grade tags'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )

            data = request.data.copy()
            data['curriculum'] = curriculum.id

            serializer = GradeTagSerializer(data=data)

            if serializer.is_valid():
                tag = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Grade tag created successfully',
                    'tag': GradeTagSerializer(tag).data
                }, status=status.HTTP_201_CREATED)

            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)


class GradeTagDetailView(APIView):
    """Update or delete a grade tag."""
    permission_classes = [IsAuthenticated]

    def patch(self, request, curriculum_id, tag_id):
        """Update grade tag."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update grade tags'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            tag = GradeTag.objects.get(
                id=tag_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )

            serializer = GradeTagSerializer(
                tag,
                data=request.data,
                partial=True
            )

            if serializer.is_valid():
                tag = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Grade tag updated successfully',
                    'tag': GradeTagSerializer(tag).data
                })

            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except GradeTag.DoesNotExist:
            return Response({
                'error': 'Grade tag not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def delete(self, request, curriculum_id, tag_id):
        """Delete grade tag."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete grade tags'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            tag = GradeTag.objects.get(
                id=tag_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )

            tag.delete()

            return Response({
                'success': True,
                'message': 'Grade tag deleted successfully'
            })

        except GradeTag.DoesNotExist:
            return Response({
                'error': 'Grade tag not found'
            }, status=status.HTTP_404_NOT_FOUND)


# ===== GRADING PRESETS =====

class GradingPresetListView(APIView):
    """List all grading presets for a curriculum."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, curriculum_id):
        """Get all grading presets for curriculum."""
        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )
            
            presets = GradingPreset.objects.filter(
                curriculum=curriculum
            ).prefetch_related('preset_subjects__subject')
            
            logger.info(f"📊 Found {presets.count()} grading presets for curriculum {curriculum.name}")

            # Auto-update statuses before returning
            for preset in presets:
                old_status = preset.status

                # Get total grades defined in curriculum
                total_grades = Grade.objects.filter(curriculum=preset.curriculum).count()

                if total_grades == 0:
                    preset.status = 'incomplete'
                else:
                    # Check regular subjects (excluding Overall)
                    preset_subjects = preset.preset_subjects.filter(is_overall=False)
                    all_subjects_complete = True

                    for ps in preset_subjects:
                        if ps.subject:
                            grading_count = SubjectGrading.objects.filter(
                                grading_preset=preset,
                                subject=ps.subject
                            ).count()
                            if grading_count < total_grades:
                                all_subjects_complete = False
                                break

                    # Check Overall grading
                    overall_count = OverallGrading.objects.filter(grading_preset=preset).count()
                    overall_complete = overall_count >= total_grades

                    # Update status - complete only if ALL subjects AND Overall have ALL grades
                    if all_subjects_complete and overall_complete:
                        preset.status = 'complete'
                    else:
                        preset.status = 'incomplete'

                if old_status != preset.status:
                    preset.save()
                    logger.info(f"🔄 Updated {preset.name}: {old_status} → {preset.status}")
            
            serializer = GradingPresetSerializer(presets, many=True)
            
            return Response({
                'grading_presets': serializer.data
            })
            
        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)


class GradingPresetCreateView(APIView):
    """Create grading preset for curriculum."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, curriculum_id):
        """Create new grading preset."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create grading presets'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )
            
            data = request.data.copy()
            data['curriculum'] = curriculum.id
            
            serializer = GradingPresetSerializer(data=data)
            
            if serializer.is_valid():
                preset = serializer.save()

                # Auto-create "Overall" entry for the grading preset
                GradingPresetSubject.objects.create(
                    grading_preset=preset,
                    subject=None,  # Overall has no specific subject
                    status='complete',
                    is_overall=True
                )

                return Response({
                    'success': True,
                    'message': 'Grading preset created successfully',
                    'preset': GradingPresetSerializer(preset).data
                }, status=status.HTTP_201_CREATED)
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)


class GradingPresetDetailView(APIView):
    """Get, update, or delete a grading preset."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, curriculum_id, preset_id):
        """Get grading preset details."""
        try:
            preset = GradingPreset.objects.prefetch_related(
                'preset_subjects__subject'
            ).get(
                id=preset_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            serializer = GradingPresetSerializer(preset)
            return Response(serializer.data)
            
        except GradingPreset.DoesNotExist:
            return Response({
                'error': 'Grading preset not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def patch(self, request, curriculum_id, preset_id):
        """Update grading preset."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update grading presets'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            preset = GradingPreset.objects.get(
                id=preset_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            serializer = GradingPresetSerializer(
                preset,
                data=request.data,
                partial=True
            )
            
            if serializer.is_valid():
                preset = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Grading preset updated successfully',
                    'preset': GradingPresetSerializer(preset).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except GradingPreset.DoesNotExist:
            return Response({
                'error': 'Grading preset not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, curriculum_id, preset_id):
        """Delete grading preset."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete grading presets'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            preset = GradingPreset.objects.get(
                id=preset_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            preset.delete()
            
            return Response({
                'success': True,
                'message': 'Grading preset deleted successfully'
            })
            
        except GradingPreset.DoesNotExist:
            return Response({
                'error': 'Grading preset not found'
            }, status=status.HTTP_404_NOT_FOUND)


class GradingPresetSubjectAddView(APIView):
    """Add subject to grading preset."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, curriculum_id, preset_id):
        """Add subject to preset."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can modify grading presets'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            preset = GradingPreset.objects.get(
                id=preset_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            subject_id = request.data.get('subject_id')
            priority = request.data.get('priority', 1)
            
            if not subject_id:
                return Response({
                    'error': 'subject_id is required'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Check if subject belongs to same curriculum
            subject = Subject.objects.get(
                id=subject_id,
                curriculum_id=curriculum_id
            )
            
            # Add subject to preset
            preset_subject, created = GradingPresetSubject.objects.get_or_create(
                grading_preset=preset,
                subject=subject,
                defaults={'priority': priority}
            )
            
            if not created:
                return Response({
                    'error': 'Subject already in this preset'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            return Response({
                'success': True,
                'message': 'Subject added to preset successfully',
                'preset_subject': GradingPresetSubjectSerializer(preset_subject).data
            }, status=status.HTTP_201_CREATED)
            
        except GradingPreset.DoesNotExist:
            return Response({
                'error': 'Grading preset not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Subject.DoesNotExist:
            return Response({
                'error': 'Subject not found'
            }, status=status.HTTP_404_NOT_FOUND)


class GradingPresetSubjectRemoveView(APIView):
    """Remove subject from grading preset."""
    permission_classes = [IsAuthenticated]
    
    def delete(self, request, curriculum_id, preset_id, subject_id):
        """Remove subject from preset."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can modify grading presets'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            preset_subject = GradingPresetSubject.objects.get(
                grading_preset_id=preset_id,
                subject_id=subject_id,
                grading_preset__curriculum_id=curriculum_id,
                grading_preset__curriculum__branch=request.active_branch
            )
            
            preset_subject.delete()
            
            return Response({
                'success': True,
                'message': 'Subject removed from preset successfully'
            })
            
        except GradingPresetSubject.DoesNotExist:
            return Response({
                'error': 'Subject not found in this preset'
            }, status=status.HTTP_404_NOT_FOUND)
        
class GradingPresetCheckStatusView(APIView):
    """Check and update grading preset status."""
    permission_classes = [IsAuthenticated]

    def post(self, request, curriculum_id, preset_id):
        """Manually check and update preset status."""
        try:
            preset = GradingPreset.objects.get(
                id=preset_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )

            # Get total grades defined in curriculum
            total_grades = Grade.objects.filter(curriculum=preset.curriculum).count()

            # Get diagnostic info (excluding Overall)
            preset_subjects = preset.preset_subjects.filter(is_overall=False)
            total_subjects = preset_subjects.count()

            subjects_detail = []
            all_subjects_complete = True

            for ps in preset_subjects:
                if ps.subject:
                    gradings = SubjectGrading.objects.filter(
                        grading_preset=preset,
                        subject=ps.subject
                    )
                    grading_count = gradings.count()
                    is_complete = grading_count >= total_grades

                    if not is_complete:
                        all_subjects_complete = False

                    subjects_detail.append({
                        'subject_name': ps.subject.name,
                        'subject_id': ps.subject.id,
                        'is_complete': is_complete,
                        'grading_count': grading_count,
                        'total_grades': total_grades,
                        'grading_ranges': [{
                            'grade': g.grade,
                            'min_score': float(g.min_score),
                            'max_score': float(g.max_score),
                            'remarks': g.remarks
                        } for g in gradings]
                    })

            # Check Overall grading
            overall_count = OverallGrading.objects.filter(grading_preset=preset).count()
            overall_complete = overall_count >= total_grades

            # Update status - complete if ALL subjects AND Overall have ALL grades
            if total_grades > 0 and all_subjects_complete and overall_complete:
                preset.status = 'complete'
            else:
                preset.status = 'incomplete'

            preset.save()

            return Response({
                'preset_name': preset.name,
                'new_status': preset.status,
                'total_subjects': total_subjects,
                'total_grades': total_grades,
                'all_subjects_complete': all_subjects_complete,
                'overall_complete': overall_complete,
                'subjects_detail': subjects_detail,
                'is_complete': preset.status == 'complete'
            })

        except GradingPreset.DoesNotExist:
            return Response({
                'error': 'Grading preset not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
class GradingPresetRefreshStatusView(APIView):
    """Manually refresh grading preset status."""
    permission_classes = [IsAuthenticated]

    def post(self, request, curriculum_id, preset_id):
        """Manually check and update preset status."""
        try:
            preset = GradingPreset.objects.get(
                id=preset_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )

            old_status = preset.status

            # Get total grades defined in curriculum
            total_grades = Grade.objects.filter(curriculum=preset.curriculum).count()

            # Get all subjects in the preset (excluding Overall)
            preset_subjects = preset.preset_subjects.filter(is_overall=False)
            total_subjects = preset_subjects.count()

            if total_subjects == 0 or total_grades == 0:
                preset.status = 'incomplete'
                preset.save()
                return Response({
                    'old_status': old_status,
                    'new_status': 'incomplete',
                    'message': 'No subjects or grades defined',
                    'total_subjects': total_subjects,
                    'total_grades': total_grades
                })

            # Check if all subjects have ALL grades assigned
            all_subjects_complete = True
            for ps in preset_subjects:
                if ps.subject:
                    grading_count = SubjectGrading.objects.filter(
                        grading_preset=preset,
                        subject=ps.subject
                    ).count()
                    if grading_count < total_grades:
                        all_subjects_complete = False
                        break

            # Check Overall grading
            overall_count = OverallGrading.objects.filter(grading_preset=preset).count()
            overall_complete = overall_count >= total_grades

            # Update status - complete if ALL subjects AND Overall have ALL grades
            if all_subjects_complete and overall_complete:
                preset.status = 'complete'
            else:
                preset.status = 'incomplete'

            preset.save()

            return Response({
                'old_status': old_status,
                'new_status': preset.status,
                'message': f'Status updated from {old_status} to {preset.status}',
                'total_subjects': total_subjects,
                'total_grades': total_grades,
                'all_subjects_complete': all_subjects_complete,
                'overall_complete': overall_complete
            })

        except GradingPreset.DoesNotExist:
            return Response({
                'error': 'Grading preset not found'
            }, status=status.HTTP_404_NOT_FOUND)


# ===== GRADING CRITERIA =====

class GradingCriteriaCreateView(APIView):
    """Create grading criteria for a grading preset."""
    permission_classes = [IsAuthenticated]

    def post(self, request, curriculum_id, preset_id):
        """Create new grading criteria."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create grading criteria'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            preset = GradingPreset.objects.get(
                id=preset_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )

            data = request.data.copy()
            data['grading_preset'] = preset.id

            serializer = GradingCriteriaSerializer(data=data)

            if serializer.is_valid():
                criteria = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Grading criteria created successfully',
                    'criteria': GradingCriteriaSerializer(criteria).data
                }, status=status.HTTP_201_CREATED)

            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except GradingPreset.DoesNotExist:
            return Response({
                'error': 'Grading preset not found'
            }, status=status.HTTP_404_NOT_FOUND)


class GradingCriteriaDetailView(APIView):
    """Get, update, or delete grading criteria."""
    permission_classes = [IsAuthenticated]

    def get(self, request, curriculum_id, preset_id, criteria_id):
        """Get grading criteria details."""
        try:
            criteria = GradingCriteria.objects.prefetch_related(
                'considered_subjects__subject'
            ).get(
                id=criteria_id,
                grading_preset_id=preset_id,
                grading_preset__curriculum_id=curriculum_id,
                grading_preset__curriculum__branch=request.active_branch
            )

            serializer = GradingCriteriaSerializer(criteria)
            return Response(serializer.data)

        except GradingCriteria.DoesNotExist:
            return Response({
                'error': 'Grading criteria not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def patch(self, request, curriculum_id, preset_id, criteria_id):
        """Update grading criteria."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update grading criteria'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            criteria = GradingCriteria.objects.get(
                id=criteria_id,
                grading_preset_id=preset_id,
                grading_preset__curriculum_id=curriculum_id,
                grading_preset__curriculum__branch=request.active_branch
            )

            serializer = GradingCriteriaSerializer(
                criteria,
                data=request.data,
                partial=True
            )

            if serializer.is_valid():
                updated_criteria = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Grading criteria updated successfully',
                    'criteria': GradingCriteriaSerializer(updated_criteria).data
                })

            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except GradingCriteria.DoesNotExist:
            return Response({
                'error': 'Grading criteria not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def delete(self, request, curriculum_id, preset_id, criteria_id):
        """Delete grading criteria."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete grading criteria'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            criteria = GradingCriteria.objects.get(
                id=criteria_id,
                grading_preset_id=preset_id,
                grading_preset__curriculum_id=curriculum_id,
                grading_preset__curriculum__branch=request.active_branch
            )

            criteria.delete()

            return Response({
                'success': True,
                'message': 'Grading criteria deleted successfully'
            }, status=status.HTTP_200_OK)

        except GradingCriteria.DoesNotExist:
            return Response({
                'error': 'Grading criteria not found'
            }, status=status.HTTP_404_NOT_FOUND)


# ===== ASSESSMENT TYPES =====

class AssessmentTypeListView(APIView):
    """List all assessment types for a curriculum."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, curriculum_id):
        """Get all assessment types for curriculum."""
        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )
            
            assessment_types = AssessmentType.objects.filter(
                curriculum=curriculum
            ).order_by('name')
            
            serializer = AssessmentTypeSerializer(assessment_types, many=True)
            return Response({
                'assessment_types': serializer.data
            })
            
        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentTypeCreateView(APIView):
    """Create assessment type for curriculum."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, curriculum_id):
        """Create new assessment type."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create assessment types'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            curriculum = Curriculum.objects.get(
                id=curriculum_id,
                branch=request.active_branch
            )
            
            data = request.data.copy()
            data['curriculum'] = curriculum.id
            
            serializer = AssessmentTypeSerializer(data=data)
            
            if serializer.is_valid():
                assessment_type = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Assessment type created successfully',
                    'assessment_type': AssessmentTypeSerializer(assessment_type).data
                }, status=status.HTTP_201_CREATED)
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Curriculum.DoesNotExist:
            return Response({
                'error': 'Curriculum not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentTypeDetailView(APIView):
    """Update or delete an assessment type."""
    permission_classes = [IsAuthenticated]
    
    def patch(self, request, curriculum_id, assessment_type_id):
        """Update assessment type."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update assessment types'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            assessment_type = AssessmentType.objects.get(
                id=assessment_type_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            serializer = AssessmentTypeSerializer(
                assessment_type,
                data=request.data,
                partial=True
            )
            
            if serializer.is_valid():
                assessment_type = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Assessment type updated successfully',
                    'assessment_type': AssessmentTypeSerializer(assessment_type).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except AssessmentType.DoesNotExist:
            return Response({
                'error': 'Assessment type not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, curriculum_id, assessment_type_id):
        """Delete assessment type."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete assessment types'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            assessment_type = AssessmentType.objects.get(
                id=assessment_type_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            assessment_type.delete()
            
            return Response({
                'success': True,
                'message': 'Assessment type deleted successfully'
            })
            
        except AssessmentType.DoesNotExist:
            return Response({
                'error': 'Assessment type not found'
            }, status=status.HTTP_404_NOT_FOUND)
        
# ===== SUBJECT GRADING =====
class SubjectGradingListView(APIView):
    """List all grading ranges for a subject in a preset."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, curriculum_id, preset_id, subject_id):
        try:
            preset = GradingPreset.objects.get(
                id=preset_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            gradings = SubjectGrading.objects.filter(
                grading_preset=preset,
                subject_id=subject_id
            ).order_by('-min_score')
            
            return Response({
                'gradings': [{
                    'id': g.id,
                    'min_score': float(g.min_score),
                    'max_score': float(g.max_score),
                    'grade': g.grade,
                    'remarks': g.remarks,
                } for g in gradings]
            })
        except GradingPreset.DoesNotExist:
            return Response({'error': 'Preset not found'}, status=404)


class SubjectGradingCreateView(APIView):
    """Add grading range for a subject."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request, curriculum_id, preset_id, subject_id):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)
        
        try:
            preset = GradingPreset.objects.get(
                id=preset_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )
            
            grading = SubjectGrading.objects.create(
                grading_preset=preset,
                subject_id=subject_id,
                min_score=request.data.get('min_score'),
                max_score=request.data.get('max_score'),
                grade=request.data.get('grade'),
                remarks=request.data.get('remarks', ''),
            )
            
            # CHECK IF ALL SUBJECTS NOW HAVE GRADING RANGES - UPDATE STATUS
            self.update_preset_status(preset)
            
            return Response({
                'success': True,
                'grading': {
                    'id': grading.id,
                    'min_score': float(grading.min_score),
                    'max_score': float(grading.max_score),
                    'grade': grading.grade,
                    'remarks': grading.remarks,
                }
            }, status=201)
        except GradingPreset.DoesNotExist:
            return Response({'error': 'Preset not found'}, status=404)
    
    def update_preset_status(self, preset):
        """Check if all subjects AND Overall have ALL grades assigned."""
        from apps.academics.models import Grade

        # Get total grades defined in curriculum
        total_grades = Grade.objects.filter(curriculum=preset.curriculum).count()
        if total_grades == 0:
            preset.status = 'incomplete'
            preset.save()
            return

        # Check regular subjects - complete if ALL grades assigned
        preset_subjects = preset.preset_subjects.filter(is_overall=False)
        all_subjects_complete = True
        for ps in preset_subjects:
            if ps.subject:
                subject_grades_count = SubjectGrading.objects.filter(
                    grading_preset=preset,
                    subject=ps.subject
                ).count()
                if subject_grades_count < total_grades:
                    all_subjects_complete = False
                    break

        # Check Overall - complete if ALL grades assigned
        overall_grades_count = OverallGrading.objects.filter(grading_preset=preset).count()
        overall_complete = overall_grades_count >= total_grades

        # Preset is complete if ALL subjects AND Overall are complete
        if all_subjects_complete and overall_complete:
            preset.status = 'complete'
        else:
            preset.status = 'incomplete'

        preset.save()


class SubjectGradingDetailView(APIView):
    """Update or delete a grading range."""
    permission_classes = [IsAuthenticated]
    
    def patch(self, request, curriculum_id, preset_id, subject_id, grading_id):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)
        
        try:
            grading = SubjectGrading.objects.get(
                id=grading_id,
                grading_preset_id=preset_id,
                subject_id=subject_id,
                grading_preset__curriculum_id=curriculum_id,
                grading_preset__curriculum__branch=request.active_branch
            )
            
            if 'min_score' in request.data:
                grading.min_score = request.data['min_score']
            if 'max_score' in request.data:
                grading.max_score = request.data['max_score']
            if 'grade' in request.data:
                grading.grade = request.data['grade']
            if 'remarks' in request.data:
                grading.remarks = request.data['remarks']
            
            grading.save()
            
            return Response({
                'success': True,
                'grading': {
                    'id': grading.id,
                    'min_score': float(grading.min_score),
                    'max_score': float(grading.max_score),
                    'grade': grading.grade,
                    'remarks': grading.remarks,
                }
            })
        except SubjectGrading.DoesNotExist:
            return Response({'error': 'Grading not found'}, status=404)
    
    def delete(self, request, curriculum_id, preset_id, subject_id, grading_id):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)
        
        try:
            grading = SubjectGrading.objects.get(
                id=grading_id,
                grading_preset_id=preset_id,
                subject_id=subject_id,
                grading_preset__curriculum_id=curriculum_id,
                grading_preset__curriculum__branch=request.active_branch
            )
            
            preset = grading.grading_preset
            grading.delete()
            
            # RECALCULATE PRESET STATUS AFTER DELETION
            self.update_preset_status(preset)
            
            return Response({'success': True})
        except SubjectGrading.DoesNotExist:
            return Response({'error': 'Grading not found'}, status=404)
    
    def update_preset_status(self, preset):
        """Check if all subjects AND Overall have ALL grades assigned."""
        from apps.academics.models import Grade

        # Get total grades defined in curriculum
        total_grades = Grade.objects.filter(curriculum=preset.curriculum).count()
        if total_grades == 0:
            preset.status = 'incomplete'
            preset.save()
            return

        # Check regular subjects - complete if ALL grades assigned
        preset_subjects = preset.preset_subjects.filter(is_overall=False)
        all_subjects_complete = True
        for ps in preset_subjects:
            if ps.subject:
                subject_grades_count = SubjectGrading.objects.filter(
                    grading_preset=preset,
                    subject=ps.subject
                ).count()
                if subject_grades_count < total_grades:
                    all_subjects_complete = False
                    break

        # Check Overall - complete if ALL grades assigned
        overall_grades_count = OverallGrading.objects.filter(grading_preset=preset).count()
        overall_complete = overall_grades_count >= total_grades

        # Preset is complete if ALL subjects AND Overall are complete
        if all_subjects_complete and overall_complete:
            preset.status = 'complete'
        else:
            preset.status = 'incomplete'

        preset.save()


class SubjectGradingCopyView(APIView):
    """Copy grading ranges from one subject to another."""
    permission_classes = [IsAuthenticated]

    def post(self, request, curriculum_id, preset_id, subject_id):
        """Copy grading ranges to target subject."""
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)

        target_subject_id = request.data.get('target_subject_id')
        if not target_subject_id:
            return Response({'error': 'target_subject_id is required'}, status=400)

        try:
            # Verify source subject exists in this preset
            source_preset_subject = GradingPresetSubject.objects.get(
                grading_preset_id=preset_id,
                subject_id=subject_id,
                grading_preset__curriculum_id=curriculum_id,
                grading_preset__curriculum__branch=request.active_branch
            )

            # Verify target subject exists in this preset
            target_preset_subject = GradingPresetSubject.objects.get(
                grading_preset_id=preset_id,
                subject_id=target_subject_id,
                grading_preset__curriculum_id=curriculum_id,
                grading_preset__curriculum__branch=request.active_branch
            )

            # Get all grading ranges from source subject
            source_gradings = SubjectGrading.objects.filter(
                grading_preset_id=preset_id,
                subject_id=subject_id
            )

            if not source_gradings.exists():
                return Response({'error': 'No grading ranges to copy'}, status=400)

            # Delete existing grading ranges for target subject
            SubjectGrading.objects.filter(
                grading_preset_id=preset_id,
                subject_id=target_subject_id
            ).delete()

            # Copy grading ranges to target subject
            copied_count = 0
            for source_grading in source_gradings:
                SubjectGrading.objects.create(
                    grading_preset_id=preset_id,
                    subject_id=target_subject_id,
                    min_score=source_grading.min_score,
                    max_score=source_grading.max_score,
                    grade=source_grading.grade,
                    remarks=source_grading.remarks
                )
                copied_count += 1

            return Response({
                'success': True,
                'message': f'Copied {copied_count} grading ranges successfully',
                'copied_count': copied_count
            })

        except GradingPresetSubject.DoesNotExist:
            return Response({'error': 'Subject not found in preset'}, status=404)


# ===== OVERALL GRADING =====

class OverallGradingListView(APIView):
    """List all overall grading ranges for a preset."""
    permission_classes = [IsAuthenticated]

    def get(self, request, curriculum_id, preset_id):
        try:
            preset = GradingPreset.objects.get(
                id=preset_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )

            gradings = OverallGrading.objects.filter(
                grading_preset=preset
            ).order_by('-min_score')

            return Response({
                'gradings': [{
                    'id': g.id,
                    'min_score': float(g.min_score),
                    'max_score': float(g.max_score),
                    'grade': g.grade,
                    'remarks': g.remarks,
                    'class_teacher_remarks': g.class_teacher_remarks,
                    'head_teacher_remarks': g.head_teacher_remarks,
                } for g in gradings]
            })
        except GradingPreset.DoesNotExist:
            return Response({'error': 'Preset not found'}, status=404)


class OverallGradingCreateView(APIView):
    """Add overall grading range for a preset."""
    permission_classes = [IsAuthenticated]

    def post(self, request, curriculum_id, preset_id):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)

        try:
            preset = GradingPreset.objects.get(
                id=preset_id,
                curriculum_id=curriculum_id,
                curriculum__branch=request.active_branch
            )

            grading = OverallGrading.objects.create(
                grading_preset=preset,
                min_score=request.data.get('min_score'),
                max_score=request.data.get('max_score'),
                grade=request.data.get('grade'),
                remarks=request.data.get('remarks', ''),
                class_teacher_remarks=request.data.get('class_teacher_remarks', ''),
                head_teacher_remarks=request.data.get('head_teacher_remarks', ''),
            )

            # Update preset status after adding overall grading
            self.update_preset_status(preset)

            return Response({
                'success': True,
                'grading': {
                    'id': grading.id,
                    'min_score': float(grading.min_score),
                    'max_score': float(grading.max_score),
                    'grade': grading.grade,
                    'remarks': grading.remarks,
                    'class_teacher_remarks': grading.class_teacher_remarks,
                    'head_teacher_remarks': grading.head_teacher_remarks,
                }
            }, status=201)
        except GradingPreset.DoesNotExist:
            return Response({'error': 'Preset not found'}, status=404)

    def update_preset_status(self, preset):
        """Check if all subjects AND Overall have ALL grades assigned."""
        from apps.academics.models import Grade

        # Get total grades defined in curriculum
        total_grades = Grade.objects.filter(curriculum=preset.curriculum).count()
        if total_grades == 0:
            preset.status = 'incomplete'
            preset.save()
            return

        # Check regular subjects - complete if ALL grades assigned
        preset_subjects = preset.preset_subjects.filter(is_overall=False)
        all_subjects_complete = True
        for ps in preset_subjects:
            if ps.subject:
                subject_grades_count = SubjectGrading.objects.filter(
                    grading_preset=preset,
                    subject=ps.subject
                ).count()
                if subject_grades_count < total_grades:
                    all_subjects_complete = False
                    break

        # Check Overall - complete if ALL grades assigned
        overall_grades_count = OverallGrading.objects.filter(grading_preset=preset).count()
        overall_complete = overall_grades_count >= total_grades

        # Preset is complete if ALL subjects AND Overall are complete
        if all_subjects_complete and overall_complete:
            preset.status = 'complete'
        else:
            preset.status = 'incomplete'

        preset.save()


class OverallGradingDetailView(APIView):
    """Update or delete an overall grading range."""
    permission_classes = [IsAuthenticated]

    def patch(self, request, curriculum_id, preset_id, grading_id):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)

        try:
            grading = OverallGrading.objects.get(
                id=grading_id,
                grading_preset_id=preset_id,
                grading_preset__curriculum_id=curriculum_id,
                grading_preset__curriculum__branch=request.active_branch
            )

            if 'min_score' in request.data:
                grading.min_score = request.data['min_score']
            if 'max_score' in request.data:
                grading.max_score = request.data['max_score']
            if 'grade' in request.data:
                grading.grade = request.data['grade']
            if 'remarks' in request.data:
                grading.remarks = request.data['remarks']
            if 'class_teacher_remarks' in request.data:
                grading.class_teacher_remarks = request.data['class_teacher_remarks']
            if 'head_teacher_remarks' in request.data:
                grading.head_teacher_remarks = request.data['head_teacher_remarks']

            grading.save()

            return Response({
                'success': True,
                'grading': {
                    'id': grading.id,
                    'min_score': float(grading.min_score),
                    'max_score': float(grading.max_score),
                    'grade': grading.grade,
                    'remarks': grading.remarks,
                    'class_teacher_remarks': grading.class_teacher_remarks,
                    'head_teacher_remarks': grading.head_teacher_remarks,
                }
            })
        except OverallGrading.DoesNotExist:
            return Response({'error': 'Grading not found'}, status=404)

    def delete(self, request, curriculum_id, preset_id, grading_id):
        if not request.user.is_staff:
            return Response({'error': 'Admin only'}, status=403)

        try:
            grading = OverallGrading.objects.get(
                id=grading_id,
                grading_preset_id=preset_id,
                grading_preset__curriculum_id=curriculum_id,
                grading_preset__curriculum__branch=request.active_branch
            )

            preset = grading.grading_preset
            grading.delete()

            # Recalculate preset status after deletion
            self.update_preset_status(preset)

            return Response({'success': True})
        except OverallGrading.DoesNotExist:
            return Response({'error': 'Grading not found'}, status=404)

    def update_preset_status(self, preset):
        """Check if all subjects AND Overall have ALL grades assigned."""
        from apps.academics.models import Grade

        # Get total grades defined in curriculum
        total_grades = Grade.objects.filter(curriculum=preset.curriculum).count()
        if total_grades == 0:
            preset.status = 'incomplete'
            preset.save()
            return

        # Check regular subjects - complete if ALL grades assigned
        preset_subjects = preset.preset_subjects.filter(is_overall=False)
        all_subjects_complete = True
        for ps in preset_subjects:
            if ps.subject:
                subject_grades_count = SubjectGrading.objects.filter(
                    grading_preset=preset,
                    subject=ps.subject
                ).count()
                if subject_grades_count < total_grades:
                    all_subjects_complete = False
                    break

        # Check Overall - complete if ALL grades assigned
        overall_grades_count = OverallGrading.objects.filter(grading_preset=preset).count()
        overall_complete = overall_grades_count >= total_grades

        # Preset is complete if ALL subjects AND Overall are complete
        if all_subjects_complete and overall_complete:
            preset.status = 'complete'
        else:
            preset.status = 'incomplete'

        preset.save()


# ===== CLASSROOMS =====

class ClassroomListView(APIView):
    """List all classrooms for current branch."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all classrooms filtered by active branch with search support."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Check if we should fetch from all branches
        all_branches = request.query_params.get('all_branches', 'false').lower() == 'true'

        if all_branches:
            # Fetch classrooms from all branches
            classrooms = Class.objects.filter(
                is_active=True
            ).select_related(
                'branch', 'academic_year', 'curriculum', 'curriculum_level',
                'stream', 'class_teacher'
            ).order_by('branch__name', '-academic_year__start_date', 'curriculum_level__level_number', 'stream__name')
        else:
            # Fetch only from current branch
            classrooms = Class.objects.filter(
                branch=request.active_branch,
                is_active=True
            ).select_related(
                'branch', 'academic_year', 'curriculum', 'curriculum_level',
                'stream', 'class_teacher'
            ).order_by('-academic_year__start_date', 'curriculum_level__level_number', 'stream__name')

        # ⭐ ADD SEARCH SUPPORT
        search = request.query_params.get('search')
        if search:
            classrooms = classrooms.filter(
                Q(name__icontains=search) |
                Q(code__icontains=search)
            )

        serializer = ClassroomSerializer(classrooms, many=True)

        return Response({
            'classes': serializer.data,
            'count': classrooms.count()
        })

class ClassroomCreateView(APIView):
    """Create new classroom(s) - supports bulk creation."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """
        Create classroom(s). Supports two modes:
        1. Single creation: Provide academic_year, curriculum_level, stream
        2. Bulk creation: Provide academic_year, curriculum_levels (array), streams (array)
        """
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create classrooms'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Check if bulk creation
        curriculum_levels = request.data.get('curriculum_levels', [])
        streams = request.data.get('streams', [])

        if curriculum_levels and streams:
            # Bulk creation mode
            return self._bulk_create(request, branch, curriculum_levels, streams)
        else:
            # Single creation mode
            return self._single_create(request, branch)

    def _single_create(self, request, branch):
        """Create a single classroom."""
        data = request.data.copy()
        data['branch'] = branch.id

        serializer = ClassroomSerializer(data=data)

        if serializer.is_valid():
            classroom = serializer.save()

            return Response({
                'success': True,
                'message': 'Classroom created successfully',
                'classroom': ClassroomSerializer(classroom).data
            }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def _bulk_create(self, request, branch, curriculum_levels, streams):
        """Create multiple classrooms from combinations of levels and streams."""
        academic_year_id = request.data.get('academic_year')
        class_teacher_id = request.data.get('class_teacher')

        if not academic_year_id:
            return Response({
                'error': 'Academic year is required for bulk creation'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            academic_year = AcademicYear.objects.get(
                id=academic_year_id,
                branch=branch
            )
        except AcademicYear.DoesNotExist:
            return Response({
                'error': 'Academic year not found'
            }, status=status.HTTP_404_NOT_FOUND)

        # Get curriculum from academic year
        if not academic_year.curriculum:
            return Response({
                'error': 'Academic year must have a curriculum assigned'
            }, status=status.HTTP_400_BAD_REQUEST)

        curriculum = academic_year.curriculum

        # Validate levels
        level_objects = CurriculumLevel.objects.filter(
            id__in=curriculum_levels,
            curriculum=curriculum
        )

        if level_objects.count() != len(curriculum_levels):
            return Response({
                'error': 'Some curriculum levels are invalid or do not belong to the curriculum'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate streams
        stream_objects = Stream.objects.filter(
            id__in=streams,
            branch=branch
        )

        if stream_objects.count() != len(streams):
            return Response({
                'error': 'Some streams are invalid'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Create classrooms for each combination
        created_classrooms = []
        errors = []

        for level in level_objects:
            for stream in stream_objects:
                try:
                    # Check if classroom already exists
                    existing = Class.objects.filter(
                        branch=branch,
                        academic_year=academic_year,
                        curriculum_level=level,
                        stream=stream
                    ).first()

                    if existing:
                        errors.append(f"Classroom already exists: {existing.name}")
                        continue

                    # Prepare classroom data
                    classroom_data = {
                        'branch': branch,
                        'academic_year': academic_year,
                        'curriculum': curriculum,
                        'curriculum_level': level,
                        'stream': stream
                    }

                    # Add class teacher if provided
                    if class_teacher_id:
                        classroom_data['class_teacher_id'] = class_teacher_id

                    classroom = Class.objects.create(**classroom_data)
                    created_classrooms.append(classroom)

                except Exception as e:
                    errors.append(f"Error creating classroom for {level.name} {stream.name}: {str(e)}")

        if not created_classrooms and errors:
            return Response({
                'error': 'Failed to create any classrooms',
                'details': errors
            }, status=status.HTTP_400_BAD_REQUEST)

        return Response({
            'success': True,
            'message': f'Successfully created {len(created_classrooms)} classroom(s)',
            'classrooms': ClassroomSerializer(created_classrooms, many=True).data,
            'errors': errors if errors else None
        }, status=status.HTTP_201_CREATED)


class ClassroomDetailView(APIView):
    """Get, update, or delete a classroom."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, classroom_id):
        """Get classroom details."""
        try:
            classroom = Class.objects.select_related(
                'branch', 'academic_year', 'curriculum', 'curriculum_level',
                'stream', 'class_teacher'
            ).get(id=classroom_id, branch=request.active_branch)

            serializer = ClassroomSerializer(classroom)
            return Response(serializer.data)

        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def patch(self, request, classroom_id):
        """Update classroom."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update classrooms'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            classroom = Class.objects.get(
                id=classroom_id,
                branch=request.active_branch
            )
            
            serializer = ClassroomSerializer(classroom, data=request.data, partial=True)
            
            if serializer.is_valid():
                classroom = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Classroom updated successfully',
                    'classroom': ClassroomSerializer(classroom).data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, classroom_id):
        """Deactivate classroom (soft delete)."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete classrooms'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            classroom = Class.objects.get(
                id=classroom_id,
                branch=request.active_branch
            )
            
            # Soft delete
            classroom.is_active = False
            classroom.save()
            
            return Response({
                'success': True,
                'message': 'Classroom deactivated successfully'
            })
            
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ClassroomReactivateView(APIView):
    """Reactivate a deactivated classroom."""
    permission_classes = [IsAuthenticated]

    def post(self, request, classroom_id):
        """Reactivate a classroom that was accidentally deactivated."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can reactivate classrooms'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            # Get classroom without is_active filter
            classroom = Class.objects.get(
                id=classroom_id,
                branch=request.active_branch
            )

            if classroom.is_active:
                return Response({
                    'message': 'Classroom is already active'
                })

            classroom.is_active = True
            classroom.save()

            logger.info(f"✅ Reactivated classroom: {classroom.name} (ID: {classroom.id})")

            return Response({
                'success': True,
                'message': f'Classroom "{classroom.name}" has been reactivated'
            })

        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ClassroomDiagnosticsView(APIView):
    """Diagnostic view to check for deactivated classrooms."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Get all classrooms including deactivated ones for diagnostics."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can view diagnostics'
            }, status=status.HTTP_403_FORBIDDEN)

        # Get ALL classrooms including deactivated
        all_classrooms = Class.objects.filter(
            branch=request.active_branch
        ).select_related(
            'academic_year', 'curriculum_level', 'stream'
        ).order_by('-updated_at')

        active_count = all_classrooms.filter(is_active=True).count()
        inactive_count = all_classrooms.filter(is_active=False).count()

        classrooms_data = []
        for c in all_classrooms:
            classrooms_data.append({
                'id': c.id,
                'name': c.name,
                'code': c.code,
                'is_active': c.is_active,
                'academic_year': c.academic_year.name if c.academic_year else None,
                'level': c.curriculum_level.name if c.curriculum_level else None,
                'stream': c.stream.name if c.stream else None,
                'updated_at': c.updated_at.isoformat() if c.updated_at else None,
            })

        return Response({
            'total': all_classrooms.count(),
            'active': active_count,
            'inactive': inactive_count,
            'classrooms': classrooms_data
        })


class TermListView(APIView):
    """List all terms for an academic year."""
    permission_classes = [IsAuthenticated]

    def get(self, request, year_id):
        """Get all terms for academic year."""
        try:
            academic_year = AcademicYear.objects.get(
                id=year_id,
                branch=request.active_branch
            )

            terms = Term.objects.filter(
                academic_year=academic_year,
                is_active=True
            ).order_by('term_number')

            serializer = TermSerializer(terms, many=True)

            return Response({
                'terms': serializer.data,
                'count': terms.count()
            })

        except AcademicYear.DoesNotExist:
            return Response({
                'error': 'Academic year not found'
            }, status=status.HTTP_404_NOT_FOUND)


class TermCreateView(APIView):
    """Create term/session for academic year."""
    permission_classes = [IsAuthenticated]

    def post(self, request, year_id):
        """Create new term."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create terms'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            academic_year = AcademicYear.objects.get(
                id=year_id,
                branch=request.active_branch
            )

            data = request.data.copy()
            data['academic_year'] = academic_year.id

            serializer = TermSerializer(data=data)

            if serializer.is_valid():
                term = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Term created successfully',
                    'term': TermSerializer(term).data
                }, status=status.HTTP_201_CREATED)

            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except AcademicYear.DoesNotExist:
            return Response({
                'error': 'Academic year not found'
            }, status=status.HTTP_404_NOT_FOUND)


class TermDetailView(APIView):
    """Get, update, or delete a term."""
    permission_classes = [IsAuthenticated]

    def get(self, request, year_id, term_id):
        """Get term details."""
        try:
            term = Term.objects.get(
                id=term_id,
                academic_year_id=year_id,
                academic_year__branch=request.active_branch
            )
            serializer = TermSerializer(term)
            return Response(serializer.data)
        except Term.DoesNotExist:
            return Response({
                'error': 'Term not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def patch(self, request, year_id, term_id):
        """Update term."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update terms'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            term = Term.objects.get(
                id=term_id,
                academic_year_id=year_id,
                academic_year__branch=request.active_branch
            )

            serializer = TermSerializer(term, data=request.data, partial=True)

            if serializer.is_valid():
                term = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Term updated successfully',
                    'term': TermSerializer(term).data
                })

            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except Term.DoesNotExist:
            return Response({
                'error': 'Term not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def delete(self, request, year_id, term_id):
        """Delete term."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete terms'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            term = Term.objects.get(
                id=term_id,
                academic_year_id=year_id,
                academic_year__branch=request.active_branch
            )
            term.delete()

            return Response({
                'success': True,
                'message': 'Term deleted successfully'
            })

        except Term.DoesNotExist:
            return Response({
                'error': 'Term not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AcademicYearListView(APIView):
    """List all academic years for current branch."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        """Get all academic years filtered by active branch."""
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        academic_years = AcademicYear.objects.filter(
            branch=branch,
            is_active=True
        ).order_by('-start_date')
        
        serializer = AcademicYearSerializer(academic_years, many=True)
        
        return Response({
            'academic_years': serializer.data,
            'count': academic_years.count()
        })

class AcademicYearCreateView(APIView):
    """Create new academic year."""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Create new academic year."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create academic years'
            }, status=status.HTTP_403_FORBIDDEN)
        
        branch = getattr(request, 'active_branch', None)
        
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)
        
        data = request.data.copy()
        data['branch'] = branch.id
        
        serializer = AcademicYearSerializer(data=data)
        
        if serializer.is_valid():
            academic_year = serializer.save()
            
            return Response({
                'success': True,
                'message': 'Academic year created successfully',
                'academic_year': AcademicYearSerializer(academic_year).data
            }, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
class AcademicYearDetailView(APIView):
    """Get, update, or delete an academic year."""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, year_id):
        """Get academic year details."""
        try:
            academic_year = AcademicYear.objects.get(
                id=year_id,
                branch=request.active_branch
            )
            serializer = AcademicYearSerializer(academic_year)
            return Response(serializer.data)
        except AcademicYear.DoesNotExist:
            return Response({
                'error': 'Academic year not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def patch(self, request, year_id):
        """Update academic year."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update academic years'
            }, status=status.HTTP_403_FORBIDDEN)
        
        try:
            academic_year = AcademicYear.objects.get(
                id=year_id,
                branch=request.active_branch
            )
            
            serializer = AcademicYearSerializer(
                academic_year,
                data=request.data,
                partial=True
            )
            
            if serializer.is_valid():
                serializer.save()
                return Response({
                    'success': True,
                    'message': 'Academic year updated successfully',
                    'academic_year': serializer.data
                })
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except AcademicYear.DoesNotExist:
            return Response({
                'error': 'Academic year not found'
            }, status=status.HTTP_404_NOT_FOUND)
    
    def delete(self, request, year_id):
        """Delete academic year."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete academic years'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            academic_year = AcademicYear.objects.get(
                id=year_id,
                branch=request.active_branch
            )
            academic_year.delete()

            return Response({
                'success': True,
                'message': 'Academic year deleted successfully'
            })

        except AcademicYear.DoesNotExist:
            return Response({
                'error': 'Academic year not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            # Handle protected foreign key errors
            if 'ProtectedError' in str(type(e).__name__):
                return Response({
                    'error': 'Cannot delete this academic year because it is being used by fee structures, invoices, or other records. Please remove those references first.'
                }, status=status.HTTP_400_BAD_REQUEST)
            # Re-raise other exceptions
            raise


# ===== STREAM VIEWS =====

class StreamListView(APIView):
    """List all streams for current branch."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Get all streams filtered by active branch."""
        try:
            streams = Stream.objects.filter(
                branch=request.active_branch,
                is_active=True
            ).order_by('name')

            serializer = StreamSerializer(streams, many=True)

            return Response({
                'streams': serializer.data,
                'count': streams.count()
            })

        except Exception as e:
            logger.error(f"Error fetching streams: {str(e)}")
            return Response({
                'error': 'Error fetching streams'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class StreamCreateView(APIView):
    """Create new stream."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Create new stream."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create streams'
            }, status=status.HTTP_403_FORBIDDEN)

        data = request.data.copy()
        data['branch'] = request.active_branch.id

        serializer = StreamSerializer(data=data)

        if serializer.is_valid():
            stream = serializer.save()
            return Response({
                'success': True,
                'message': 'Stream created successfully',
                'stream': StreamSerializer(stream).data
            }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class StreamDetailView(APIView):
    """Get, update, or delete a stream."""
    permission_classes = [IsAuthenticated]

    def get(self, request, stream_id):
        """Get stream details."""
        try:
            stream = Stream.objects.get(
                id=stream_id,
                branch=request.active_branch
            )
            serializer = StreamSerializer(stream)
            return Response(serializer.data)
        except Stream.DoesNotExist:
            return Response({
                'error': 'Stream not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def patch(self, request, stream_id):
        """Update stream."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update streams'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            stream = Stream.objects.get(
                id=stream_id,
                branch=request.active_branch
            )

            serializer = StreamSerializer(stream, data=request.data, partial=True)

            if serializer.is_valid():
                stream = serializer.save()
                return Response({
                    'success': True,
                    'message': 'Stream updated successfully',
                    'stream': StreamSerializer(stream).data
                })

            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        except Stream.DoesNotExist:
            return Response({
                'error': 'Stream not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def delete(self, request, stream_id):
        """Delete stream."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete streams'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            stream = Stream.objects.get(
                id=stream_id,
                branch=request.active_branch
            )

            # Check if stream is being used by any classrooms
            classrooms_count = stream.classes.count()
            if classrooms_count > 0:
                return Response({
                    'error': f'Cannot delete this stream because it is being used by {classrooms_count} classroom(s). Please remove or reassign those classrooms first.'
                }, status=status.HTTP_400_BAD_REQUEST)

            stream.delete()

            return Response({
                'success': True,
                'message': 'Stream deleted successfully'
            })

        except Stream.DoesNotExist:
            return Response({
                'error': 'Stream not found'
            }, status=status.HTTP_404_NOT_FOUND)


# ===== CLASSROOM BATCH ACTIONS =====

def invalidate_students_cache(branch_id):
    """Invalidate all students list cache for a branch."""
    try:
        pattern = f'students_list_{branch_id}_*'
        # Delete all cache keys matching the pattern
        cache.delete_pattern(pattern)
        logger.info(f"✅ Invalidated students cache for branch {branch_id}")
    except AttributeError:
        # If delete_pattern is not available, clear specific common keys
        cache.delete(f'students_list_{branch_id}_')
        cache.delete(f'students_list_{branch_id}_classroom=*')
        logger.info(f"✅ Cleared specific students cache keys for branch {branch_id}")
    except Exception as e:
        logger.warning(f"⚠️  Cache invalidation failed: {e}")


class ClassroomRemoveStudentsView(APIView):
    """Remove students from a classroom."""
    permission_classes = [IsAuthenticated]

    def post(self, request, classroom_id):
        """Remove multiple students from classroom."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can remove students'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            classroom = Class.objects.get(
                id=classroom_id,
                branch=request.active_branch
            )

            student_ids = request.data.get('student_ids', [])

            if not student_ids:
                return Response({
                    'error': 'No students selected'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get students - check both current_class AND historical records
            students = Student.objects.filter(id__in=student_ids)

            count = students.count()

            # CRITICAL: This is the ONLY action that removes students from classroom records
            # 1. Delete StudentClassroom historical records for this classroom
            from .models import StudentClassroom
            deleted_count = StudentClassroom.objects.filter(
                student__in=students,
                classroom=classroom
            ).delete()[0]

            logger.info(f"Deleted {deleted_count} StudentClassroom records for {count} students")

            # 2. Set current_class to None for students whose current_class is this classroom
            updated_count = students.filter(current_class=classroom).update(current_class=None)

            logger.info(f"Set current_class=None for {updated_count} students")

            # Invalidate cache
            invalidate_students_cache(request.active_branch.id)

            logger.info(f"✅ Removed {count} students from classroom (deleted historical records)")

            return Response({
                'success': True,
                'message': f'Successfully removed {count} student(s) from classroom'
            })

        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ClassroomAllocateStudentsView(APIView):
    """Allocate students to another classroom (for promotion)."""
    permission_classes = [IsAuthenticated]

    def post(self, request, classroom_id):
        """Allocate students to this classroom."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can allocate students'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            classroom = Class.objects.get(
                id=classroom_id,
                branch=request.active_branch
            )

            student_ids = request.data.get('student_ids', [])
            set_as_current = request.data.get('set_as_current', False)

            if not student_ids:
                return Response({
                    'error': 'No students selected'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get students from current branch
            students = Student.objects.filter(
                id__in=student_ids,
                branch=request.active_branch
            )

            count = students.count()

            # CRITICAL: Create historical records for BOTH old and new classrooms
            # This ensures students NEVER disappear from their old classroom
            from .models import StudentClassroom

            already_assigned = []
            created_records = 0
            for student in students:
                # Check if student is already in this classroom
                exists = StudentClassroom.objects.filter(
                    student=student,
                    classroom=classroom,
                    academic_year=classroom.academic_year
                ).exists()

                if exists:
                    already_assigned.append(student.full_name)
                    logger.info(f"⚠️  Student {student.full_name} already in classroom {classroom.name}")
                    continue

                # 1. First, preserve the OLD classroom record (if they have one)
                if student.current_class and student.current_class != classroom:
                    old_record, old_created = StudentClassroom.objects.get_or_create(
                        student=student,
                        classroom=student.current_class,
                        academic_year=student.current_class.academic_year,
                        defaults={'assignment_type': 'initial'}
                    )
                    if old_created:
                        logger.info(f"📝 Created historical record for {student.full_name} in {student.current_class.name}")

                # 2. Then, create NEW classroom record (for promotion)
                new_record, new_created = StudentClassroom.objects.get_or_create(
                    student=student,
                    classroom=classroom,
                    academic_year=classroom.academic_year,
                    defaults={'assignment_type': 'promotion'}
                )
                if new_created:
                    created_records += 1
                    logger.info(f"✅ Created StudentClassroom: student={student.full_name}, classroom={classroom.name}, academic_year={classroom.academic_year.name}")
                else:
                    logger.info(f"⚠️  StudentClassroom already exists: student={student.full_name}, classroom={classroom.name}")

            # Return error if all students already assigned
            if already_assigned and len(already_assigned) == count:
                return Response({
                    'error': f'Student(s) already assigned to this classroom: {", ".join(already_assigned)}'
                }, status=status.HTTP_400_BAD_REQUEST)

            # CRITICAL: ALWAYS invalidate cache after creating StudentClassroom records
            # This ensures the classroom student list shows the newly allocated students
            invalidate_students_cache(request.active_branch.id)

            # If set_as_current is True, ALSO update current_class pointer
            # Otherwise, students are allocated for future but current_class doesn't change
            if set_as_current:
                students.update(current_class=classroom)

                # Clear student subjects ONLY when moving to a different academic level
                # If staying in same level (e.g., Form 2 A to Form 2 B), keep subjects
                from .models import StudentSubject
                for student in students:
                    old_level = student.current_class.curriculum_level if student.current_class else None
                    new_level = classroom.curriculum_level

                    if old_level and old_level != new_level:
                        # Moving to different academic level - clear subjects
                        StudentSubject.objects.filter(student=student).delete()
                        logger.info(f"🧹 Cleared subjects for {student.full_name} - moved from {old_level.name} to {new_level.name}")
                    else:
                        # Same level - keep subjects
                        # TODO: Send notification to admin asking if they want to change student's subjects
                        logger.info(f"ℹ️  Kept subjects for {student.full_name} - staying in {new_level.name}")

                if already_assigned:
                    message = f'Moved {count - len(already_assigned)} student(s) to {classroom.name}. Already assigned: {", ".join(already_assigned)}'
                else:
                    message = f'Successfully moved {count} student(s) to {classroom.name} (preserved in old classroom records)'
            else:
                # Students are allocated for promotion but current_class pointer doesn't change
                # They will appear in BOTH old and new classroom's records
                if already_assigned:
                    message = f'Allocated {count - len(already_assigned)} student(s). Already assigned: {", ".join(already_assigned)}'
                else:
                    message = f'Successfully allocated {count} student(s) to {classroom.name} (they appear in both classrooms)'

            logger.info(f"Allocated {count} students to classroom {classroom.name} (set_as_current={set_as_current})")

            return Response({
                'success': True,
                'message': message
            })

        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ClassroomCrossBranchAssignView(APIView):
    """Assign students to classroom across branches."""
    permission_classes = [IsAuthenticated]

    def post(self, request, classroom_id):
        """Assign students to this classroom from another branch."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can assign students across branches'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            # Note: We don't filter by branch here since it's cross-branch
            classroom = Class.objects.get(id=classroom_id)

            student_ids = request.data.get('student_ids', [])

            if not student_ids:
                return Response({
                    'error': 'No students selected'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get students from the current branch
            students = Student.objects.filter(
                id__in=student_ids,
                branch=request.active_branch
            )

            count = students.count()

            # Store old branch ID for cache invalidation
            old_branch_id = request.active_branch.id
            new_branch_id = classroom.branch.id

            # CRITICAL: Create historical records for BOTH old and new classrooms
            # This ensures students remain in old classroom records forever
            from .models import StudentClassroom

            already_assigned = []
            for student in students:
                # Check if student is already in this classroom
                exists = StudentClassroom.objects.filter(
                    student=student,
                    classroom=classroom,
                    academic_year=classroom.academic_year
                ).exists()

                if exists:
                    already_assigned.append(student.full_name)
                    continue

                # 1. First, preserve the OLD classroom record (if they have one)
                if student.current_class:
                    StudentClassroom.objects.get_or_create(
                        student=student,
                        classroom=student.current_class,
                        academic_year=student.current_class.academic_year,
                        defaults={'assignment_type': 'initial'}
                    )

                # 2. Then, create NEW classroom record (in new branch)
                StudentClassroom.objects.get_or_create(
                    student=student,
                    classroom=classroom,
                    academic_year=classroom.academic_year,
                    defaults={'assignment_type': 'cross_branch'}
                )

            # Return error if all students already assigned
            if already_assigned and len(already_assigned) == count:
                return Response({
                    'error': f'Student(s) already assigned to this classroom: {", ".join(already_assigned)}'
                }, status=status.HTTP_400_BAD_REQUEST)

            # 3. Update BOTH current_class AND branch
            # The student now belongs to the new branch's student list
            # But they remain in old classroom's historical records
            students.update(
                current_class=classroom,
                branch=classroom.branch
            )

            # Invalidate cache for both branches (source and destination)
            invalidate_students_cache(old_branch_id)
            if new_branch_id != old_branch_id:
                invalidate_students_cache(new_branch_id)

            logger.info(f"Assigned {count} students across branch to {classroom.name} (Branch: {classroom.branch.name}), preserved old records")

            return Response({
                'success': True,
                'message': f'Successfully assigned {count} student(s) across branch to {classroom.branch.name}'
            })

        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ClassroomAddSubjectsView(APIView):
    """Add subjects to students in a classroom."""
    permission_classes = [IsAuthenticated]

    def post(self, request, classroom_id):
        """Add subjects to multiple students."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can manage student subjects'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            classroom = Class.objects.get(
                id=classroom_id,
                branch=request.active_branch
            )

            student_ids = request.data.get('student_ids', [])
            subject_ids = request.data.get('subject_ids', [])

            if not student_ids:
                return Response({
                    'error': 'No students selected'
                }, status=status.HTTP_400_BAD_REQUEST)

            if not subject_ids:
                return Response({
                    'error': 'No subjects selected'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get students and subjects
            students = Student.objects.filter(id__in=student_ids)
            subjects = Subject.objects.filter(id__in=subject_ids)

            from .models import StudentSubject

            added_count = 0
            already_assigned_count = 0

            # Add subjects to each student
            for student in students:
                for subject in subjects:
                    _, created = StudentSubject.objects.get_or_create(
                        student=student,
                        subject=subject,
                        classroom=classroom,
                        defaults={'is_compulsory': False}
                    )
                    if created:
                        added_count += 1
                    else:
                        already_assigned_count += 1

            logger.info(f"✅ Added {added_count} subject assignments ({already_assigned_count} already existed)")

            return Response({
                'success': True,
                'message': f'Successfully added {added_count} subject assignment(s). {already_assigned_count} already existed.'
            })

        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ClassroomRemoveSubjectsView(APIView):
    """Remove subjects from students in a classroom."""
    permission_classes = [IsAuthenticated]

    def post(self, request, classroom_id):
        """Remove subjects from multiple students."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can manage student subjects'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            classroom = Class.objects.get(
                id=classroom_id,
                branch=request.active_branch
            )

            student_ids = request.data.get('student_ids', [])
            subject_ids = request.data.get('subject_ids', [])

            if not student_ids:
                return Response({
                    'error': 'No students selected'
                }, status=status.HTTP_400_BAD_REQUEST)

            if not subject_ids:
                return Response({
                    'error': 'No subjects selected'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Remove subject assignments for the selected students and subjects
            from .models import StudentSubject

            deleted_count = StudentSubject.objects.filter(
                student_id__in=student_ids,
                subject_id__in=subject_ids,
                classroom=classroom
            ).delete()[0]

            logger.info(f"✅ Removed {deleted_count} subject assignments")

            return Response({
                'success': True,
                'message': f'Successfully removed {deleted_count} subject assignment(s)'
            })

        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ClassroomPromoteAllView(APIView):
    """Promote all active students in a given academic year to the next level."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Promote all active students from the specified academic year."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can promote students'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            academic_year_id = request.data.get('academic_year')

            if not academic_year_id:
                return Response({
                    'error': 'Academic year is required'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get the academic year
            academic_year = AcademicYear.objects.get(id=academic_year_id)

            # Get all classrooms in this academic year for the current branch
            classrooms = Class.objects.filter(
                academic_year=academic_year,
                branch=request.active_branch,
                is_active=True
            )

            if not classrooms.exists():
                return Response({
                    'error': 'No classrooms found for the selected academic year'
                }, status=status.HTTP_404_NOT_FOUND)

            # Get all active students in these classrooms
            students = Student.objects.filter(
                current_class__in=classrooms,
                status='active',
                branch=request.active_branch
            )

            student_count = students.count()

            # TODO: Implement actual promotion logic
            # This would involve:
            # 1. Finding the next curriculum level for each student
            # 2. Creating or finding the corresponding classroom in the new academic year
            # 3. Updating student's current_class to the new classroom
            # For now, just log the promotion

            logger.info(f"Promotion requested for {student_count} students from academic year {academic_year.name}")

            return Response({
                'success': True,
                'message': f'Promotion prepared for {student_count} active student(s). Implementation pending.'
            })

        except AcademicYear.DoesNotExist:
            return Response({
                'error': 'Academic year not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ClassroomBatchAssignSubjectsView(APIView):
    """Batch assign subjects to multiple classrooms."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Assign subjects to multiple classrooms at once."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can assign subjects to classrooms'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            classroom_ids = request.data.get('classroom_ids', [])
            subject_ids = request.data.get('subject_ids', [])

            if not classroom_ids:
                return Response({
                    'error': 'No classrooms selected'
                }, status=status.HTTP_400_BAD_REQUEST)

            if not subject_ids:
                return Response({
                    'error': 'No subjects selected'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get classrooms and subjects
            classrooms = Class.objects.filter(
                id__in=classroom_ids,
                branch=request.active_branch
            )
            subjects = Subject.objects.filter(id__in=subject_ids)

            if not classrooms.exists():
                return Response({
                    'error': 'No valid classrooms found'
                }, status=status.HTTP_404_NOT_FOUND)

            if not subjects.exists():
                return Response({
                    'error': 'No valid subjects found'
                }, status=status.HTTP_404_NOT_FOUND)

            # Assign subjects to each classroom
            for classroom in classrooms:
                classroom.subjects.add(*subjects)

            return Response({
                'success': True,
                'message': f'Successfully assigned {subjects.count()} subject(s) to {classrooms.count()} classroom(s)'
            })

        except Exception as e:
            logger.error(f"Error in batch assign subjects: {str(e)}")
            return Response({
                'error': 'Failed to assign subjects to classrooms'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ClassroomBatchRemoveSubjectsView(APIView):
    """Batch remove subjects from multiple classrooms."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Remove subjects from multiple classrooms at once."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can remove subjects from classrooms'
            }, status=status.HTTP_403_FORBIDDEN)

        try:
            classroom_ids = request.data.get('classroom_ids', [])
            subject_ids = request.data.get('subject_ids', [])

            if not classroom_ids:
                return Response({
                    'error': 'No classrooms selected'
                }, status=status.HTTP_400_BAD_REQUEST)

            if not subject_ids:
                return Response({
                    'error': 'No subjects selected'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get classrooms and subjects
            classrooms = Class.objects.filter(
                id__in=classroom_ids,
                branch=request.active_branch
            )
            subjects = Subject.objects.filter(id__in=subject_ids)

            if not classrooms.exists():
                return Response({
                    'error': 'No valid classrooms found'
                }, status=status.HTTP_404_NOT_FOUND)

            if not subjects.exists():
                return Response({
                    'error': 'No valid subjects found'
                }, status=status.HTTP_404_NOT_FOUND)

            # Remove subjects from each classroom
            for classroom in classrooms:
                classroom.subjects.remove(*subjects)

            return Response({
                'success': True,
                'message': f'Successfully removed {subjects.count()} subject(s) from {classrooms.count()} classroom(s)'
            })

        except Exception as e:
            logger.error(f"Error in batch remove subjects: {str(e)}")
            return Response({
                'error': 'Failed to remove subjects from classrooms'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ===== ASSESSMENT VIEWS =====

class AssessmentListView(APIView):
    """List all assessments for current branch with optional filters."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Get all assessments filtered by active branch and optional filters."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Process any scheduled assessment closures/openings for this branch
        Assessment.process_all_scheduled()

        # Get all assessments for the branch's curricula
        assessments = Assessment.objects.filter(
            grading_preset__curriculum__branch=branch
        ).select_related(
            'academic_year', 'term', 'curriculum_level',
            'assessment_type', 'grading_preset'
        )

        # Apply filters
        assessment_type_id = request.query_params.get('assessment_type')
        status_filter = request.query_params.get('status')

        if assessment_type_id and assessment_type_id != 'all':
            assessments = assessments.filter(assessment_type_id=assessment_type_id)

        if status_filter and status_filter != 'all':
            if status_filter == 'open':
                assessments = assessments.filter(is_closed=False)
            elif status_filter == 'closed':
                assessments = assessments.filter(is_closed=True)

        serializer = AssessmentSerializer(assessments, many=True)
        # Pagination
        page = int(request.query_params.get('page', 1))
        page_size = int(request.query_params.get('page_size', 20))

        # Calculate total count
        total_count = assessments.count()

        # Apply pagination
        start = (page - 1) * page_size
        end = start + page_size
        assessments = assessments[start:end]

        serializer = AssessmentSerializer(assessments, many=True)
        return Response({
            'assessments': serializer.data,
            'total': total_count,
            'page': page,
            'page_size': page_size,
            'has_more': end < total_count
        })


class AssessmentCreateView(APIView):
    """Create a new assessment."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Create a new assessment."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can create assessments'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Verify grading preset belongs to branch
        grading_preset_id = request.data.get('grading_preset')
        if grading_preset_id:
            try:
                grading_preset = GradingPreset.objects.get(
                    id=grading_preset_id,
                    curriculum__branch=branch
                )
            except GradingPreset.DoesNotExist:
                return Response({
                    'error': 'Grading preset not found'
                }, status=status.HTTP_404_NOT_FOUND)

        serializer = AssessmentSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AssessmentDetailView(APIView):
    """Retrieve, update, or delete an assessment."""
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get a single assessment."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            assessment = Assessment.objects.select_related(
                'academic_year', 'term', 'curriculum_level',
                'assessment_type', 'grading_preset'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )
            # Check and process any scheduled close/open for this assessment
            assessment.check_and_process_scheduled_status()
            # Refresh from DB to get updated values
            assessment.refresh_from_db()
            serializer = AssessmentSerializer(assessment)
            return Response(serializer.data)
        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def patch(self, request, assessment_id):
        """Update an assessment."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can update assessments'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )
            serializer = AssessmentSerializer(assessment, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def delete(self, request, assessment_id):
        """Delete an assessment."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can delete assessments'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )
            assessment.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentDuplicateView(APIView):
    """Duplicate an assessment (settings only, no data)."""
    permission_classes = [IsAuthenticated]

    def post(self, request, assessment_id):
        """Create a copy of the assessment settings."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can duplicate assessments'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get the original assessment
            original = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Create a duplicate with the same settings
            duplicate = Assessment.objects.create(
                academic_year=original.academic_year,
                term=original.term,
                curriculum_level=original.curriculum_level,
                assessment_type=original.assessment_type,
                grading_preset=original.grading_preset,
                grading_option=original.grading_option,
                decimal_points=original.decimal_points,
                start_date=original.start_date,
                end_date=original.end_date,
                show_ranking=original.show_ranking,
                is_combined=False,  # Duplicates start as non-combined
                hide_parent_remarks=original.hide_parent_remarks,
                hide_paper_results=original.hide_paper_results,
                hide_previous_assessment=original.hide_previous_assessment,
                category='submission',  # Reset to submission
                status='pending',  # Reset to pending
                is_closed=False,  # Reset to open
            )

            serializer = AssessmentSerializer(duplicate)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentScheduleCloseView(APIView):
    """Schedule an assessment to close at a specific date/time."""
    permission_classes = [IsAuthenticated]

    def post(self, request, assessment_id):
        """Set the close_at datetime for an assessment."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can schedule assessment closure'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        close_at = request.data.get('close_at')
        if not close_at:
            return Response({
                'error': 'close_at datetime is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Parse and validate the datetime
            from django.utils import timezone
            from datetime import datetime

            # Parse the datetime string
            if isinstance(close_at, str):
                try:
                    close_at_dt = datetime.fromisoformat(close_at.replace('Z', '+00:00'))
                except ValueError:
                    return Response({
                        'error': 'Invalid datetime format. Use ISO 8601 format.'
                    }, status=status.HTTP_400_BAD_REQUEST)
            else:
                close_at_dt = close_at

            # Ensure the datetime is in the future
            if close_at_dt <= timezone.now():
                return Response({
                    'error': 'Scheduled close time must be in the future'
                }, status=status.HTTP_400_BAD_REQUEST)

            assessment.close_at = close_at_dt
            assessment.save()

            serializer = AssessmentSerializer(assessment)
            return Response(serializer.data)

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentScheduleOpenView(APIView):
    """Schedule an assessment to open at a specific date/time."""
    permission_classes = [IsAuthenticated]

    def post(self, request, assessment_id):
        """Set the open_at datetime for an assessment."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can schedule assessment opening'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        open_at = request.data.get('open_at')
        if not open_at:
            return Response({
                'error': 'open_at datetime is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Parse and validate the datetime
            from django.utils import timezone
            from datetime import datetime

            # Parse the datetime string
            if isinstance(open_at, str):
                try:
                    open_at_dt = datetime.fromisoformat(open_at.replace('Z', '+00:00'))
                except ValueError:
                    return Response({
                        'error': 'Invalid datetime format. Use ISO 8601 format.'
                    }, status=status.HTTP_400_BAD_REQUEST)
            else:
                open_at_dt = open_at

            # Ensure the datetime is in the future
            if open_at_dt <= timezone.now():
                return Response({
                    'error': 'Scheduled open time must be in the future'
                }, status=status.HTTP_400_BAD_REQUEST)

            assessment.open_at = open_at_dt
            # Clear close_at when scheduling open
            assessment.close_at = None
            assessment.save()

            serializer = AssessmentSerializer(assessment)
            return Response(serializer.data)

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentToggleCloseView(APIView):
    """Immediately close or open an assessment."""
    permission_classes = [IsAuthenticated]

    def post(self, request, assessment_id):
        """Toggle assessment closed status immediately."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can close/open assessments'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Toggle the is_closed status
            assessment.is_closed = not assessment.is_closed
            # Clear any scheduled close/open times
            assessment.close_at = None
            assessment.open_at = None
            assessment.save()

            serializer = AssessmentSerializer(assessment)
            return Response(serializer.data)

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentBatchUpdateView(APIView):
    """Batch update multiple assessments - currently supports scheduling close_at."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Batch update assessments."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can batch update assessments'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        assessment_ids = request.data.get('assessment_ids', [])
        field = request.data.get('field')
        value = request.data.get('value')

        if not assessment_ids:
            return Response({
                'error': 'No assessments selected'
            }, status=status.HTTP_400_BAD_REQUEST)

        if not field:
            return Response({
                'error': 'Field to update is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate field - currently only close_at is supported
        allowed_fields = ['close_at']
        if field not in allowed_fields:
            return Response({
                'error': f'Field "{field}" is not supported for batch update. Allowed fields: {", ".join(allowed_fields)}'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get all assessments that belong to this branch
            assessments = Assessment.objects.filter(
                id__in=assessment_ids,
                grading_preset__curriculum__branch=branch
            )

            if assessments.count() == 0:
                return Response({
                    'error': 'No valid assessments found'
                }, status=status.HTTP_404_NOT_FOUND)

            updated_count = 0

            if field == 'close_at':
                from django.utils import timezone
                from datetime import datetime

                if not value:
                    return Response({
                        'error': 'close_at datetime is required'
                    }, status=status.HTTP_400_BAD_REQUEST)

                # Parse the datetime string
                if isinstance(value, str):
                    try:
                        close_at_dt = datetime.fromisoformat(value.replace('Z', '+00:00'))
                    except ValueError:
                        return Response({
                            'error': 'Invalid datetime format. Use ISO 8601 format.'
                        }, status=status.HTTP_400_BAD_REQUEST)
                else:
                    close_at_dt = value

                # Check if datetime is in the future for scheduling
                is_future = close_at_dt > timezone.now()

                for assessment in assessments:
                    if is_future:
                        # Schedule for future close
                        assessment.close_at = close_at_dt
                        assessment.open_at = None
                    else:
                        # Close immediately
                        assessment.is_closed = True
                        assessment.close_at = None
                        assessment.open_at = None
                    assessment.save()
                    updated_count += 1

            return Response({
                'message': f'Successfully updated {updated_count} assessment(s)',
                'updated_count': updated_count
            })

        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error in batch update: {e}")
            return Response({
                'error': f'Failed to batch update assessments: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AssessmentRegradeView(APIView):
    """
    Recalculate all grades for an assessment.
    Re-saves all results triggering grade recalculation based on current paper configurations.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, assessment_id):
        """Recalculate all grades for the assessment."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can regrade assessments'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get all results for this assessment
            results = AssessmentResult.objects.filter(
                assessment_student__assessment=assessment
            ).select_related('assessment_student', 'assessment_paper')

            results_count = results.count()

            # Re-save each result to trigger grade recalculation
            for result in results:
                result.save()

            # Recalculate mean scores for all enrolled students
            enrolled_students = AssessmentStudent.objects.filter(assessment=assessment)
            for enrollment in enrolled_students:
                self._recalculate_student_mean(enrollment, assessment)

            # Update classroom statistics
            from apps.academics.models import AssessmentClassroom
            classrooms = AssessmentClassroom.objects.filter(assessment=assessment)
            for classroom in classrooms:
                classroom.recalculate_statistics()

            return Response({
                'message': 'Grades recalculated successfully',
                'results_processed': results_count,
                'students_updated': enrolled_students.count()
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error regrading assessment: {e}")
            return Response({
                'error': 'Failed to regrade assessment'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _recalculate_student_mean(self, enrollment, assessment):
        """Recalculate mean score and grade for a student."""
        from django.db.models import Sum, Avg
        from apps.academics.models import OverallGrading

        # Get all results for this student
        results = AssessmentResult.objects.filter(
            assessment_student=enrollment,
            score__isnull=False
        ).select_related('assessment_paper')

        if not results.exists():
            enrollment.mean_score = None
            enrollment.mean_grade = ''
            enrollment.status = 'pending'
            enrollment.save()
            return

        # Calculate weighted score based on paper percentage contributions
        total_weighted_score = 0
        total_weight = 0

        # Group by subject to handle multiple papers per subject correctly
        subjects_scores = {}
        for result in results:
            subject_id = result.assessment_paper.subject_id
            paper = result.assessment_paper

            if subject_id not in subjects_scores:
                subjects_scores[subject_id] = {'total_score': 0, 'total_max': 0}

            subjects_scores[subject_id]['total_score'] += float(result.score or 0)
            subjects_scores[subject_id]['total_max'] += paper.max_score

        # Calculate mean percentage across all subjects
        if subjects_scores:
            subject_percentages = []
            for subject_id, scores in subjects_scores.items():
                if scores['total_max'] > 0:
                    percentage = (scores['total_score'] / scores['total_max']) * 100
                    subject_percentages.append(percentage)

            if subject_percentages:
                mean_score = sum(subject_percentages) / len(subject_percentages)
                enrollment.mean_score = round(mean_score, 2)

                # Get grade from OverallGrading
                grading_preset = assessment.grading_preset
                overall_grading = OverallGrading.objects.filter(
                    grading_preset=grading_preset,
                    min_score__lte=mean_score,
                    max_score__gte=mean_score
                ).first()

                if overall_grading:
                    enrollment.mean_grade = overall_grading.grade
                else:
                    enrollment.mean_grade = '-'
            else:
                enrollment.mean_score = None
                enrollment.mean_grade = ''
        else:
            enrollment.mean_score = None
            enrollment.mean_grade = ''

        # Update status
        enrollment.status = 'complete' if enrollment.mean_score is not None else 'pending'
        enrollment.save()


class AssessmentRerankView(APIView):
    """
    Recalculate ranks for all students in an assessment.
    Updates both overall rank and stream/classroom rank.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, assessment_id):
        """Recalculate all ranks for the assessment."""
        if not request.user.is_staff:
            return Response({
                'error': 'Only school admins can rerank assessments'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)
        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get all enrolled students with mean scores, ordered by score descending
            enrolled_students = AssessmentStudent.objects.filter(
                assessment=assessment,
                mean_score__isnull=False
            ).order_by('-mean_score')

            # Calculate overall ranks
            students_list = list(enrolled_students)
            self._assign_ranks(students_list, 'overall_rank')

            # Calculate stream ranks (grouped by classroom)
            classroom_ids = set(s.classroom_id for s in students_list if s.classroom_id)
            for classroom_id in classroom_ids:
                classroom_students = [s for s in students_list if s.classroom_id == classroom_id]
                # Already sorted by mean_score from the queryset
                self._assign_ranks(classroom_students, 'stream_rank')

            # Clear ranks for students without scores
            AssessmentStudent.objects.filter(
                assessment=assessment,
                mean_score__isnull=True
            ).update(overall_rank=None, stream_rank=None)

            return Response({
                'message': 'Ranks recalculated successfully',
                'students_ranked': len(students_list)
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error reranking assessment: {e}")
            return Response({
                'error': 'Failed to rerank assessment'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _assign_ranks(self, students, rank_field):
        """
        Assign ranks to students, handling ties correctly.
        Students with same score get same rank, next rank skips appropriately.
        """
        if not students:
            return

        current_rank = 1
        previous_score = None
        same_score_count = 0

        for i, student in enumerate(students):
            if previous_score is not None and student.mean_score == previous_score:
                # Same score as previous student - same rank
                same_score_count += 1
            else:
                # Different score - advance rank
                current_rank = i + 1
                same_score_count = 0

            setattr(student, rank_field, current_rank)
            student.save(update_fields=[rank_field])
            previous_score = student.mean_score


# ===== ASSESSMENT PAPERS =====

class AssessmentPaperListView(APIView):
    """List all papers for an assessment."""
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get all papers for an assessment with subject percentage totals and status."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Verify assessment belongs to branch
            assessment = Assessment.objects.select_related(
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get all papers for this assessment
            papers = AssessmentPaper.objects.filter(
                assessment=assessment
            ).select_related('subject').order_by('subject', 'paper_number')

            # Calculate total percentage per subject
            subject_totals = {}
            for paper in papers:
                subj_id = paper.subject_id
                if subj_id not in subject_totals:
                    subject_totals[subj_id] = {
                        'total_percentage': 0,
                        'total_max_score': 0
                    }
                if paper.percentage_score:
                    subject_totals[subj_id]['total_percentage'] += float(paper.percentage_score)
                subject_totals[subj_id]['total_max_score'] += paper.max_score

            # Build response with subject percentage totals
            # Status is 'complete' if total percentage = 100, otherwise 'pending'
            papers_data = []
            for paper in papers:
                paper_data = AssessmentPaperSerializer(paper).data
                subj_id = paper.subject_id
                total_pct = subject_totals.get(subj_id, {}).get('total_percentage', 0)
                total_max = subject_totals.get(subj_id, {}).get('total_max_score', 0)

                # Subject status based on whether papers add up to 100%
                paper_data['subject_total_percentage'] = round(total_pct, 2)
                paper_data['subject_total_max_score'] = total_max
                paper_data['subject_status'] = 'complete' if abs(total_pct - 100) < 0.01 else 'pending'
                papers_data.append(paper_data)

            return Response({
                'papers': papers_data
            })
        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentPaperCreateView(APIView):
    """Create a new paper for an assessment."""
    permission_classes = [IsAuthenticated]

    def post(self, request, assessment_id):
        """Create a new paper."""
        if not request.user.is_staff:
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Verify assessment belongs to branch
            assessment = Assessment.objects.select_related(
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Add assessment to request data
            data = request.data.copy()
            data['assessment'] = assessment_id

            serializer = AssessmentPaperSerializer(data=data)
            if serializer.is_valid():
                paper = serializer.save()
                # Refresh from database to get updated percentage_score after recalculation
                paper.refresh_from_db()
                # Return fresh serialized data
                return Response(AssessmentPaperSerializer(paper).data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentPaperDetailView(APIView):
    """Retrieve, update, or delete an assessment paper."""
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id, paper_id):
        """Get a single paper."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            paper = AssessmentPaper.objects.select_related(
                'assessment__grading_preset__curriculum', 'subject'
            ).get(
                id=paper_id,
                assessment_id=assessment_id,
                assessment__grading_preset__curriculum__branch=branch
            )
            serializer = AssessmentPaperSerializer(paper)
            return Response(serializer.data)
        except AssessmentPaper.DoesNotExist:
            return Response({
                'error': 'Paper not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def patch(self, request, assessment_id, paper_id):
        """Update a paper."""
        if not request.user.is_staff:
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            paper = AssessmentPaper.objects.select_related(
                'assessment__grading_preset__curriculum'
            ).get(
                id=paper_id,
                assessment_id=assessment_id,
                assessment__grading_preset__curriculum__branch=branch
            )

            serializer = AssessmentPaperSerializer(paper, data=request.data, partial=True)
            if serializer.is_valid():
                updated_paper = serializer.save()
                # Refresh from database to get updated percentage_score after recalculation
                updated_paper.refresh_from_db()
                return Response(AssessmentPaperSerializer(updated_paper).data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except AssessmentPaper.DoesNotExist:
            return Response({
                'error': 'Paper not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def delete(self, request, assessment_id, paper_id):
        """Delete a paper."""
        if not request.user.is_staff:
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            paper = AssessmentPaper.objects.select_related(
                'assessment__grading_preset__curriculum'
            ).get(
                id=paper_id,
                assessment_id=assessment_id,
                assessment__grading_preset__curriculum__branch=branch
            )

            # Store assessment and subject info before deletion
            assessment = paper.assessment
            subject = paper.subject

            paper.delete()

            # Recalculate percentages for remaining papers of this subject
            remaining_papers = list(AssessmentPaper.objects.filter(
                assessment=assessment,
                subject=subject
            ))

            if remaining_papers:
                total_max_score = sum(float(p.max_score) for p in remaining_papers)
                if total_max_score > 0:
                    for p in remaining_papers:
                        if not p.percentage_manual:
                            new_percentage = (float(p.max_score) / total_max_score) * 100
                            AssessmentPaper.objects.filter(id=p.id).update(
                                percentage_score=round(new_percentage, 2)
                            )

            return Response(status=status.HTTP_204_NO_CONTENT)
        except AssessmentPaper.DoesNotExist:
            return Response({
                'error': 'Paper not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentSubjectsView(APIView):
    """Get available subjects for an assessment."""
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get subjects based on assessment's curriculum with grading status."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment with its curriculum
            assessment = Assessment.objects.select_related(
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get subjects for this curriculum with their grading status
            subjects = Subject.objects.filter(
                curriculum=assessment.grading_preset.curriculum
            ).order_by('name')

            # Build response with grading status
            subjects_data = []
            for subject in subjects:
                # Check if subject has grading configuration (has_grading)
                has_grading = SubjectGrading.objects.filter(
                    grading_preset=assessment.grading_preset,
                    subject=subject
                ).exists()

                subjects_data.append({
                    'id': subject.id,
                    'name': subject.name,
                    'code': subject.code,
                    'abbreviation': subject.abbreviation,
                    'has_grading': has_grading
                })

            return Response({
                'subjects': subjects_data
            })
        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


# ===== ASSESSMENT STUDENT ENROLLMENT =====

class AssessmentStudentListView(APIView):
    """List all enrolled students for an assessment."""
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get all enrolled students with their details."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Verify assessment belongs to branch
            assessment = Assessment.objects.select_related(
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get all enrolled students
            enrolled_students = AssessmentStudent.objects.filter(
                assessment=assessment
            ).select_related('student', 'classroom').order_by('student__first_name', 'student__last_name')

            serializer = AssessmentStudentSerializer(enrolled_students, many=True)
            return Response({
                'students': serializer.data,
                'total': enrolled_students.count()
            })
        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentStudentEnrollView(APIView):
    """Add or remove students from assessment."""
    permission_classes = [IsAuthenticated]

    def post(self, request, assessment_id):
        """Add or remove students from an assessment."""
        if not request.user.is_staff:
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Verify assessment belongs to branch
            assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            action = request.data.get('action')  # 'add' or 'remove'
            classroom_id = request.data.get('classroom')
            all_students = request.data.get('all_students', False)
            student_ids = request.data.get('student_ids', [])

            if action not in ['add', 'remove']:
                return Response({
                    'error': 'Invalid action. Must be "add" or "remove"'
                }, status=status.HTTP_400_BAD_REQUEST)

            if not classroom_id:
                return Response({
                    'error': 'Classroom is required'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get classroom
            from apps.academics.models import Class
            from apps.students.models import Student
            classroom = Class.objects.get(id=classroom_id, branch=branch)

            # Determine which students to process
            if all_students:
                # Get all students in the classroom
                from apps.academics.models import StudentClassroom
                student_classroom_records = StudentClassroom.objects.filter(
                    classroom=classroom,
                    academic_year=assessment.academic_year
                )
                students_to_process = [sc.student for sc in student_classroom_records]
            else:
                # Get specific students
                if not student_ids:
                    return Response({
                        'error': 'No students selected'
                    }, status=status.HTTP_400_BAD_REQUEST)
                students_to_process = Student.objects.filter(id__in=student_ids, branch=branch)

            # Perform action
            if action == 'add':
                enrolled_count = 0
                for student in students_to_process:
                    # Check if already enrolled
                    if not AssessmentStudent.objects.filter(
                        assessment=assessment,
                        student=student
                    ).exists():
                        AssessmentStudent.objects.create(
                            assessment=assessment,
                            student=student,
                            classroom=classroom
                        )
                        enrolled_count += 1

                # Create or update AssessmentClassroom record
                from apps.academics.models import AssessmentClassroom
                assessment_classroom, created = AssessmentClassroom.objects.get_or_create(
                    assessment=assessment,
                    classroom=classroom
                )
                assessment_classroom.update_statistics()

                return Response({
                    'message': f'Successfully enrolled {enrolled_count} student(s)',
                    'enrolled_count': enrolled_count
                })

            elif action == 'remove':
                removed_count = AssessmentStudent.objects.filter(
                    assessment=assessment,
                    student__in=students_to_process
                ).delete()[0]

                # Update or delete AssessmentClassroom record
                from apps.academics.models import AssessmentClassroom
                try:
                    assessment_classroom = AssessmentClassroom.objects.get(
                        assessment=assessment,
                        classroom=classroom
                    )

                    # Check if any students remain from this classroom
                    remaining_students = AssessmentStudent.objects.filter(
                        assessment=assessment,
                        classroom=classroom
                    ).count()

                    if remaining_students == 0:
                        # No students left - delete the classroom record
                        assessment_classroom.delete()
                    else:
                        # Update statistics
                        assessment_classroom.update_statistics()
                except AssessmentClassroom.DoesNotExist:
                    pass  # Classroom record doesn't exist, which is fine

                return Response({
                    'message': f'Successfully removed {removed_count} student(s)',
                    'removed_count': removed_count
                })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({
                'error': str(e)
            }, status=status.HTTP_400_BAD_REQUEST)


class AssessmentStudentRemoveView(APIView):
    """Remove a specific student from assessment."""
    permission_classes = [IsAuthenticated]

    def delete(self, request, assessment_id, student_id):
        """Remove a student from an assessment."""
        if not request.user.is_staff:
            return Response({
                'error': 'Permission denied'
            }, status=status.HTTP_403_FORBIDDEN)

        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get enrollment record
            enrollment = AssessmentStudent.objects.select_related(
                'assessment__grading_preset__curriculum',
                'classroom'
            ).get(
                assessment_id=assessment_id,
                student_id=student_id,
                assessment__grading_preset__curriculum__branch=branch
            )

            classroom = enrollment.classroom
            assessment = enrollment.assessment
            enrollment.delete()

            # Update or delete AssessmentClassroom record
            if classroom:
                from apps.academics.models import AssessmentClassroom
                try:
                    assessment_classroom = AssessmentClassroom.objects.get(
                        assessment=assessment,
                        classroom=classroom
                    )

                    # Check if any students remain from this classroom
                    remaining_students = AssessmentStudent.objects.filter(
                        assessment=assessment,
                        classroom=classroom
                    ).count()

                    if remaining_students == 0:
                        # No students left - delete the classroom record
                        assessment_classroom.delete()
                    else:
                        # Update statistics
                        assessment_classroom.update_statistics()
                except AssessmentClassroom.DoesNotExist:
                    pass

            return Response({
                'message': 'Student removed successfully'
            })
        except AssessmentStudent.DoesNotExist:
            return Response({
                'error': 'Student enrollment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ClassroomStudentsView(APIView):
    """Get students in a specific classroom."""
    permission_classes = [IsAuthenticated]

    def get(self, request, classroom_id):
        """Get all students in a classroom."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            from apps.academics.models import Class, StudentClassroom
            from apps.students.models import Student
            
            # Get classroom
            classroom = Class.objects.get(id=classroom_id, branch=branch)

            # Get students in this classroom
            student_classroom_records = StudentClassroom.objects.filter(
                classroom=classroom
            ).select_related('student')

            students_data = []
            for sc in student_classroom_records:
                students_data.append({
                    'id': sc.student.id,
                    'first_name': sc.student.first_name,
                    'last_name': sc.student.last_name,
                    'admission_number': sc.student.admission_number,
                    'full_name': f"{sc.student.first_name} {sc.student.last_name}"
                })

            return Response({
                'students': students_data
            })
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentClassroomsView(APIView):
    """Get classrooms for a specific assessment based on its academic year and level."""
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get all classrooms matching assessment's academic year and curriculum level."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment with its details
            assessment = Assessment.objects.select_related(
                'academic_year',
                'curriculum_level',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get classrooms matching the assessment's academic year and curriculum level
            from apps.academics.models import Class
            classrooms = Class.objects.filter(
                academic_year=assessment.academic_year,
                curriculum_level=assessment.curriculum_level,
                branch=branch
            ).select_related('academic_year', 'curriculum_level', 'stream').order_by('name')

            classrooms_data = []
            for classroom in classrooms:
                stream_name = classroom.stream.name if classroom.stream else ''
                classrooms_data.append({
                    'id': classroom.id,
                    'name': classroom.name,
                    'academic_year_name': classroom.academic_year.name,
                    'curriculum_level_name': classroom.curriculum_level.name,
                    'stream_name': stream_name,
                    'full_name': classroom.name  # classroom.name already contains: year + curriculum_code + level + stream
                })

            return Response({
                'classrooms': classrooms_data
            })
        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentClassroomStatsView(APIView):
    """Get classroom statistics for an assessment using AssessmentClassroom records."""
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get statistics for each classroom enrolled in the assessment."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.select_related(
                'academic_year',
                'curriculum_level',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get all AssessmentClassroom records for this assessment
            from apps.academics.models import AssessmentClassroom
            assessment_classrooms = AssessmentClassroom.objects.filter(
                assessment=assessment
            ).select_related('classroom', 'classroom__academic_year', 'classroom__curriculum_level')

            # DEBUG: Log count
            logger.info(f"Found {assessment_classrooms.count()} AssessmentClassroom records for assessment {assessment_id}")

            # DEBUG: Check if we have enrolled students but no classroom records
            enrolled_students_count = AssessmentStudent.objects.filter(assessment=assessment).count()
            logger.info(f"Total enrolled students: {enrolled_students_count}")

            if enrolled_students_count > 0 and assessment_classrooms.count() == 0:
                logger.warning(f"Assessment {assessment_id} has {enrolled_students_count} enrolled students but no AssessmentClassroom records. Run populate_assessment_classrooms command.")

            # Pre-load grading criteria for this assessment
            from apps.academics.models import GradingCriteria
            criteria_cache = []
            if assessment.grading_preset:
                criteria_list = GradingCriteria.objects.filter(
                    grading_preset=assessment.grading_preset
                ).prefetch_related('considered_subjects__subject').order_by('priority')
                for criteria in criteria_list:
                    subject_ids = [cs.subject.id for cs in criteria.considered_subjects.all()]
                    criteria_cache.append({
                        'best_pick': criteria.best_pick,
                        'subject_ids': subject_ids
                    })

            # Pre-load all OverallGrading entries
            overall_gradings = []
            if assessment.grading_preset:
                overall_gradings = list(OverallGrading.objects.filter(
                    grading_preset=assessment.grading_preset
                ).order_by('min_score'))

            def get_grade_from_score(score):
                """Get grade from pre-loaded OverallGrading entries."""
                for og in overall_gradings:
                    if og.min_score <= score <= og.max_score:
                        return og.grade
                return '-'

            def calculate_total_using_criteria(student_subject_scores):
                """Calculate total and count using grading criteria."""
                if not criteria_cache:
                    total = sum(student_subject_scores.values())
                    count = len(student_subject_scores)
                    return (total, count)

                selected_subject_ids = set()
                total_score = 0
                total_count = 0

                for criteria in criteria_cache:
                    available_scores = []
                    for subject_id in criteria['subject_ids']:
                        if subject_id not in selected_subject_ids and subject_id in student_subject_scores:
                            available_scores.append({
                                'subject_id': subject_id,
                                'score': student_subject_scores[subject_id]
                            })

                    available_scores.sort(key=lambda x: x['score'], reverse=True)
                    picks_to_make = min(criteria['best_pick'], len(available_scores))

                    for i in range(picks_to_make):
                        selected = available_scores[i]
                        selected_subject_ids.add(selected['subject_id'])
                        total_score += selected['score']
                        total_count += 1

                return (total_score, total_count)

            # Get all papers for this assessment to calculate max scores per subject
            all_papers = AssessmentPaper.objects.filter(
                assessment=assessment
            ).select_related('subject')

            subject_max_scores = {}
            for paper in all_papers:
                subject_id = paper.subject.id
                if subject_id not in subject_max_scores:
                    subject_max_scores[subject_id] = 0
                subject_max_scores[subject_id] += paper.max_score

            # Get all enrollments for this assessment grouped by classroom
            all_enrollments = list(AssessmentStudent.objects.filter(
                assessment=assessment
            ).select_related('student', 'classroom'))

            # Get all results for these enrollments
            enrollment_ids = [e.id for e in all_enrollments]
            all_results = AssessmentResult.objects.filter(
                assessment_student_id__in=enrollment_ids,
                status='present'
            ).select_related('assessment_paper__subject')

            # Build results by enrollment
            results_by_enrollment = {}
            for result in all_results:
                eid = result.assessment_student_id
                if eid not in results_by_enrollment:
                    results_by_enrollment[eid] = []
                results_by_enrollment[eid].append(result)

            # Calculate mean score for each classroom
            classroom_stats = {}  # {classroom_id: {'mean_scores': [], 'total_enrolled': 0, ...}}

            for enroll in all_enrollments:
                classroom_id = enroll.classroom_id
                if classroom_id not in classroom_stats:
                    classroom_stats[classroom_id] = {
                        'mean_scores': [],
                        'total_enrolled': 0,
                        'completed': 0,
                        'pending': 0
                    }

                classroom_stats[classroom_id]['total_enrolled'] += 1

                enroll_results = results_by_enrollment.get(enroll.id, [])

                if not enroll_results:
                    classroom_stats[classroom_id]['pending'] += 1
                    continue

                # Calculate raw totals per subject
                subject_raw_totals = {}
                for res in enroll_results:
                    if res.score is not None:
                        subj_id = res.assessment_paper.subject.id
                        if subj_id not in subject_raw_totals:
                            subject_raw_totals[subj_id] = 0
                        subject_raw_totals[subj_id] += float(res.score)

                # Convert to percentages
                subject_percentages = {}
                for subj_id, raw_total in subject_raw_totals.items():
                    max_score = subject_max_scores.get(subj_id, 0)
                    if max_score > 0:
                        subject_percentages[subj_id] = round((raw_total / max_score) * 100)
                    else:
                        subject_percentages[subj_id] = 0

                # Calculate mean using criteria
                total, count = calculate_total_using_criteria(subject_percentages)
                mean = total / count if count > 0 else 0

                classroom_stats[classroom_id]['mean_scores'].append(mean)
                classroom_stats[classroom_id]['completed'] += 1

            # Build classrooms data with calculated values
            classrooms_data = []
            all_mean_scores = []

            for ac in assessment_classrooms:
                classroom_id = ac.classroom.id
                stats = classroom_stats.get(classroom_id, {
                    'mean_scores': [],
                    'total_enrolled': ac.total_enrolled or 0,
                    'completed': ac.completed_count or 0,
                    'pending': ac.pending_count or 0
                })

                # Calculate classroom mean
                mean_scores = stats['mean_scores']
                if mean_scores:
                    classroom_mean = sum(mean_scores) / len(mean_scores)
                    all_mean_scores.extend(mean_scores)
                else:
                    classroom_mean = 0

                classroom_grade = get_grade_from_score(classroom_mean) if classroom_mean > 0 else '-'

                # Determine status
                total_enrolled = stats['total_enrolled']
                completed = stats['completed']
                pending = stats['pending']

                if completed == total_enrolled and total_enrolled > 0:
                    status = 'complete'
                elif completed > 0:
                    status = 'partial'
                else:
                    status = 'pending'

                classrooms_data.append({
                    'id': ac.classroom.id,
                    'name': ac.classroom.name,
                    'full_name': ac.classroom.name,
                    'mean_grade': classroom_grade,
                    'mean_score': round(classroom_mean, 2),
                    'average_total': round(classroom_mean, 2),
                    'status': status,
                    'total_enrolled': total_enrolled,
                    'completed': completed,
                    'pending': pending,
                })

            # Calculate overall statistics
            total_enrolled = sum(c['total_enrolled'] for c in classrooms_data)
            total_completed = sum(c['completed'] for c in classrooms_data)
            total_pending = sum(c['pending'] for c in classrooms_data)

            if all_mean_scores:
                avg_mean_score = sum(all_mean_scores) / len(all_mean_scores)
            else:
                avg_mean_score = 0

            # Determine overall status
            if total_completed == total_enrolled and total_enrolled > 0:
                overall_status = 'complete'
            elif total_completed > 0:
                overall_status = 'partial'
            else:
                overall_status = 'pending'

            # Calculate overall grade
            overall_grade = get_grade_from_score(avg_mean_score) if avg_mean_score > 0 else '-'

            overall_stats = {
                'mean_grade': overall_grade,
                'mean_score': round(avg_mean_score, 2),
                'average_total': round(avg_mean_score, 2),
                'status': overall_status,
                'total_enrolled': total_enrolled,
                'completed': total_completed,
                'pending': total_pending,
            }

            return Response({
                'classrooms': classrooms_data,
                'overall': overall_stats
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class ClassroomResultsView(APIView):
    """Get detailed results for all students in a classroom for an assessment."""
    permission_classes = [IsAuthenticated]

    def _calculate_total_using_criteria_with_xy(self, grading_preset, student_subject_scores, subject_grades, criteria_cache=None):
        """
        Calculate total and count of considered subjects using grading criteria,
        with proper handling of X (absent) and Y (irregularity) grades.

        X/Y Rules:
        1. If ANY subject has Y (irregularity) grade → final grade = 'Y'
        2. If Priority 1 subject has X (absent) grade → final grade = 'X'
        3. For Priority 2+, skip X subjects and use alternatives if available
        4. If not enough subjects can be selected due to X absences → final grade = 'X'

        Args:
            grading_preset: The GradingPreset instance
            student_subject_scores: Dict of {subject_id: percentage_score}
            subject_grades: Dict of {subject_id: grade_string} - to check for X/Y
            criteria_cache: Optional pre-loaded criteria data with priority info

        Returns:
            tuple: (total_score, subjects_count, special_grade)
            special_grade is 'X', 'Y', or None if normal calculation
        """
        # Check for Y (irregularity) in ANY subject - automatic Y grade
        for subject_id, grade in subject_grades.items():
            if grade == 'Y':
                return (0, 0, 'Y')

        # Use cached criteria if provided, otherwise fetch
        if criteria_cache is not None:
            criteria_data = criteria_cache
        else:
            from apps.academics.models import GradingCriteria
            criteria_list = GradingCriteria.objects.filter(
                grading_preset=grading_preset
            ).prefetch_related('considered_subjects__subject').order_by('priority')

            if not criteria_list.exists():
                # No criteria - use all subjects
                # Check if any X in subjects
                for subject_id, grade in subject_grades.items():
                    if grade == 'X':
                        return (0, 0, 'X')
                total = sum(student_subject_scores.values())
                count = len(student_subject_scores)
                return (total, count, None)

            # Build criteria data structure with priority
            criteria_data = []
            for criteria in criteria_list:
                subject_ids = [cs.subject.id for cs in criteria.considered_subjects.all()]
                criteria_data.append({
                    'priority': criteria.priority,
                    'best_pick': criteria.best_pick,
                    'subject_ids': subject_ids
                })

        # If no criteria defined, fall back to simple sum
        if not criteria_data:
            # Check if any X in subjects
            for subject_id, grade in subject_grades.items():
                if grade == 'X':
                    return (0, 0, 'X')
            total = sum(student_subject_scores.values())
            count = len(student_subject_scores)
            return (total, count, None)

        # Calculate total required subjects across all criteria
        total_required = sum(c['best_pick'] for c in criteria_data)

        selected_subject_ids = set()
        total_score = 0
        total_count = 0

        for criteria in criteria_data:
            priority = criteria.get('priority', 1)
            best_pick = criteria['best_pick']

            # Get available subjects (not already picked)
            available_scores = []
            has_x_in_priority = False

            for subject_id in criteria['subject_ids']:
                if subject_id in selected_subject_ids:
                    continue

                subject_grade = subject_grades.get(subject_id, '')

                # Check for X (absent) in this priority group
                if subject_grade == 'X':
                    has_x_in_priority = True
                    # For Priority 1, X means automatic X final grade
                    if priority == 1:
                        return (0, 0, 'X')
                    # For other priorities, skip this subject (try to use alternatives)
                    continue

                # Only include if student has a valid score
                if subject_id in student_subject_scores:
                    available_scores.append({
                        'subject_id': subject_id,
                        'score': student_subject_scores[subject_id]
                    })

            # Sort by score descending to get the best ones
            available_scores.sort(key=lambda x: x['score'], reverse=True)

            # Pick the best N (where N = best_pick)
            picks_to_make = min(best_pick, len(available_scores))

            # If we can't make enough picks for this priority and it's priority 1
            if picks_to_make < best_pick and priority == 1:
                return (0, 0, 'X')

            for i in range(picks_to_make):
                selected = available_scores[i]
                selected_subject_ids.add(selected['subject_id'])
                total_score += selected['score']
                total_count += 1

        # After processing all criteria, check if we selected enough subjects
        # If total selected is less than required, and it's due to X absences → X grade
        if total_count < total_required:
            return (0, 0, 'X')

        return (total_score, total_count, None)

    def _calculate_total_using_criteria(self, grading_preset, student_subject_scores, criteria_cache=None):
        """
        Calculate total and count of considered subjects using grading criteria.
        (Legacy method - does not handle X/Y grades)

        Logic:
        1. Get all grading criteria sorted by priority
        2. For each priority group, pick the best N subjects (where N = best_pick)
        3. A subject already picked in a higher priority won't be picked again
        4. Sum up the selected subjects' scores

        Args:
            grading_preset: The GradingPreset instance
            student_subject_scores: Dict of {subject_id: percentage_score}
            criteria_cache: Optional pre-loaded criteria data to avoid repeated queries

        Returns:
            tuple: (total_score, subjects_count)
        """
        # Use cached criteria if provided, otherwise fetch (for backward compatibility)
        if criteria_cache is not None:
            criteria_data = criteria_cache
        else:
            from apps.academics.models import GradingCriteria, GradingCriteriaSubject
            criteria_list = GradingCriteria.objects.filter(
                grading_preset=grading_preset
            ).prefetch_related('considered_subjects__subject').order_by('priority')

            if not criteria_list.exists():
                total = sum(student_subject_scores.values())
                count = len(student_subject_scores)
                return (total, count)

            # Build criteria data structure
            criteria_data = []
            for criteria in criteria_list:
                subject_ids = [cs.subject.id for cs in criteria.considered_subjects.all()]
                criteria_data.append({
                    'best_pick': criteria.best_pick,
                    'subject_ids': subject_ids
                })

        # If no criteria defined, fall back to simple sum of all subjects
        if not criteria_data:
            total = sum(student_subject_scores.values())
            count = len(student_subject_scores)
            return (total, count)

        selected_subject_ids = set()  # Track which subjects have been picked
        total_score = 0
        total_count = 0

        for criteria in criteria_data:
            # Get available subjects (not already picked) with their scores
            available_scores = []
            for subject_id in criteria['subject_ids']:
                # Only consider if not already picked AND student has a score for it
                if subject_id not in selected_subject_ids and subject_id in student_subject_scores:
                    available_scores.append({
                        'subject_id': subject_id,
                        'score': student_subject_scores[subject_id]
                    })

            # Sort by score descending to get the best ones
            available_scores.sort(key=lambda x: x['score'], reverse=True)

            # Pick the best N (where N = best_pick)
            picks_to_make = min(criteria['best_pick'], len(available_scores))

            for i in range(picks_to_make):
                selected = available_scores[i]
                selected_subject_ids.add(selected['subject_id'])
                total_score += selected['score']
                total_count += 1

        return (total_score, total_count)

    def get(self, request, assessment_id, classroom_id):
        """Get classroom results with all student scores, rankings, and averages."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.select_related(
                'academic_year',
                'term',
                'curriculum_level',
                'assessment_type',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get classroom
            classroom = Class.objects.select_related(
                'academic_year',
                'curriculum_level'
            ).get(
                id=classroom_id,
                curriculum_level__curriculum__branch=branch
            )

            # Get all subjects from this assessment's papers
            # All students in the classroom will see all these subjects
            papers = AssessmentPaper.objects.filter(
                assessment=assessment
            ).select_related('subject').order_by('subject__code')

            # Build unique subjects list (ordered by subject code)
            subjects = []
            seen_subjects = set()
            for paper in papers:
                if paper.subject.id not in seen_subjects:
                    subjects.append({
                        'id': paper.subject.id,
                        'code': paper.subject.code,
                        'name': paper.subject.name,
                        'abbreviation': paper.subject.abbreviation
                    })
                    seen_subjects.add(paper.subject.id)

            # Get all enrolled students for this classroom
            enrolled_students = AssessmentStudent.objects.filter(
                assessment=assessment,
                classroom=classroom
            ).select_related('student').order_by('student__first_name', 'student__last_name')

            # Pre-calculate max scores for each subject (sum of all paper max_scores)
            subject_max_scores = {}
            for paper in papers:
                subject_id = paper.subject.id
                if subject_id not in subject_max_scores:
                    subject_max_scores[subject_id] = 0
                subject_max_scores[subject_id] += paper.max_score

            # OPTIMIZATION: Prefetch ALL results for ALL students in one query
            enrollment_ids = [e.id for e in enrolled_students]
            all_results = AssessmentResult.objects.filter(
                assessment_student_id__in=enrollment_ids
            ).select_related('assessment_paper', 'assessment_paper__subject')

            # Build index of results by enrollment_id
            results_by_enrollment = {}
            for result in all_results:
                enrollment_id = result.assessment_student_id
                if enrollment_id not in results_by_enrollment:
                    results_by_enrollment[enrollment_id] = []
                results_by_enrollment[enrollment_id].append(result)

            # OPTIMIZATION: Pre-load grading criteria once (including priority for X/Y handling)
            from apps.academics.models import GradingCriteria
            criteria_cache = []
            if assessment.grading_preset:
                criteria_list = GradingCriteria.objects.filter(
                    grading_preset=assessment.grading_preset
                ).prefetch_related('considered_subjects__subject').order_by('priority')
                for criteria in criteria_list:
                    subject_ids = [cs.subject.id for cs in criteria.considered_subjects.all()]
                    criteria_cache.append({
                        'priority': criteria.priority,  # Include priority for X/Y handling
                        'best_pick': criteria.best_pick,
                        'subject_ids': subject_ids
                    })

            # OPTIMIZATION: Pre-load all OverallGrading entries once
            overall_gradings = []
            if assessment.grading_preset:
                overall_gradings = list(OverallGrading.objects.filter(
                    grading_preset=assessment.grading_preset
                ).order_by('min_score'))

            def get_grade_from_score(score):
                """Get grade from pre-loaded OverallGrading entries."""
                for og in overall_gradings:
                    if og.min_score <= score <= og.max_score:
                        return og.grade
                return '-'

            # Build students data with their results
            students_data = []
            for enrollment in enrolled_students:
                # Get results from pre-fetched data
                results = results_by_enrollment.get(enrollment.id, [])

                # Organize results by subject (combine papers within subject)
                # Store raw scores for proper percentage calculation
                subject_results = {}
                for result in results:
                    subject_id = result.assessment_paper.subject.id

                    if subject_id not in subject_results:
                        subject_results[subject_id] = {
                            'raw_total': 0,  # Sum of raw paper scores
                            'paper_count': 0,
                            'grades': [],
                            'points': [],
                            'has_retake': False,  # Track if any paper is a retake
                            'has_absent': False,  # Track if any paper is absent
                            'has_irregularity': False  # Track if any paper has irregularity
                        }

                    # Count scores for present and retake statuses
                    if result.score is not None and result.status in ['present', 'retake']:
                        subject_results[subject_id]['raw_total'] += float(result.score)
                        subject_results[subject_id]['paper_count'] += 1
                    if result.status == 'retake':
                        subject_results[subject_id]['has_retake'] = True
                    if result.status == 'absent':
                        subject_results[subject_id]['has_absent'] = True
                    if result.status == 'irregularity':
                        subject_results[subject_id]['has_irregularity'] = True
                    if result.grade and result.grade != '-':
                        subject_results[subject_id]['grades'].append(result.grade)
                    if result.points:
                        subject_results[subject_id]['points'].append(float(result.points))

                # Build subjects dict for ALL assessment subjects
                subjects_dict = {}
                student_subject_scores = {}  # Store {subject_id: percentage} for criteria calculation
                subject_grades = {}  # Store {subject_id: grade} for X/Y checking

                for subject in subjects:
                    subject_id = subject['id']
                    max_score = subject_max_scores.get(subject_id, 0)

                    if subject_id in subject_results:
                        data = subject_results[subject_id]

                        # Check for X (absent) or Y (irregularity) status
                        if data['has_irregularity']:
                            # Irregularity in subject - grade is Y
                            subject_grades[subject_id] = 'Y'
                            subjects_dict[subject_id] = {
                                'score': 0,
                                'grade': 'Y',
                                'is_assigned': True,
                                'is_retake': data['has_retake']
                            }
                        elif data['has_absent']:
                            # Absent in subject - grade is X
                            subject_grades[subject_id] = 'X'
                            subjects_dict[subject_id] = {
                                'score': 0,
                                'grade': 'X',
                                'is_assigned': True,
                                'is_retake': data['has_retake']
                            }
                        elif data['paper_count'] > 0:
                            # Student has valid results for this subject
                            raw_total = data['raw_total']

                            # Calculate percentage: (sum of paper scores / sum of max scores) * 100
                            if max_score > 0:
                                percentage = round((raw_total / max_score) * 100)
                            else:
                                percentage = 0

                            student_subject_scores[subject_id] = percentage

                            # Use most common grade or first grade
                            grade = data['grades'][0] if data['grades'] else '-'
                            subject_grades[subject_id] = grade

                            subjects_dict[subject_id] = {
                                'score': percentage,
                                'grade': grade,
                                'is_assigned': True,
                                'is_retake': data['has_retake']
                            }
                        else:
                            # No valid scores yet
                            subjects_dict[subject_id] = {
                                'score': None,
                                'grade': '-',
                                'is_assigned': True,
                                'is_retake': False
                            }
                    else:
                        # No results yet for this subject - show "-"
                        subjects_dict[subject_id] = {
                            'score': None,
                            'grade': '-',
                            'is_assigned': True,
                            'is_retake': False
                        }

                # Calculate total and mean using grading criteria with X/Y handling
                total_percentage, considered_count, special_grade = self._calculate_total_using_criteria_with_xy(
                    assessment.grading_preset,
                    student_subject_scores,
                    subject_grades,
                    criteria_cache=criteria_cache
                )

                # Determine final mean grade
                if special_grade:
                    # X or Y grade determined by criteria rules
                    mean_grade = special_grade
                    mean_score = 0
                    total_percentage = 0
                else:
                    # Calculate mean normally
                    mean_score = total_percentage / considered_count if considered_count > 0 else 0
                    # Get mean grade using cached OverallGrading
                    mean_grade = get_grade_from_score(mean_score) if mean_score > 0 else '-'

                students_data.append({
                    'enrollment_id': enrollment.id,
                    'student_id': enrollment.student.id,
                    'student_name': f"{enrollment.student.first_name} {enrollment.student.last_name}",
                    'admission_number': enrollment.student.admission_number,
                    'position': None,  # Will be calculated later if ranking is enabled
                    'subjects': subjects_dict,
                    'total': round(total_percentage),  # Sum of selected subject percentages (rounded to whole number)
                    'mean': round(mean_score),  # Mean of selected subjects (rounded to whole number)
                    'grade': mean_grade,
                    'subjects_considered': considered_count  # Number of subjects used in calculation
                })

            # Calculate rankings if enabled
            if assessment.show_ranking and students_data:
                # Separate students with X, Y, or XY grade (absent/irregular) from ranked students
                ranked_students = [s for s in students_data if s['grade'] not in ['X', 'Y', 'XY']]
                unranked_students = [s for s in students_data if s['grade'] in ['X', 'Y', 'XY']]

                # Sort ranked students by mean score descending (highest score = position 1)
                ranked_students = sorted(ranked_students, key=lambda x: x['mean'], reverse=True)

                # Assign positions only to ranked students
                for idx, student in enumerate(ranked_students):
                    student['position'] = idx + 1

                # Unranked students (X/Y/XY grade) get no position
                for student in unranked_students:
                    student['position'] = None

                # Combine: ranked students first, then unranked at the bottom
                students_data = ranked_students + unranked_students

            # Calculate subject averages
            subject_averages = []
            total_average = 0
            mean_average = 0
            total_students = len(students_data)

            for subject in subjects:
                subject_id = subject['id']
                scores = []
                grades = []

                for student in students_data:
                    subject_result = student['subjects'].get(subject_id)
                    # Only count students who are assigned to this subject and have scores
                    if subject_result and subject_result.get('is_assigned') and subject_result['score'] is not None:
                        scores.append(subject_result['score'])
                        if subject_result['grade'] not in ['-', '']:
                            grades.append(subject_result['grade'])

                avg_score = sum(scores) / len(scores) if scores else 0
                # Most common grade or first grade
                avg_grade = grades[0] if grades else '-'

                subject_averages.append({
                    'subject_id': subject_id,
                    'average_score': round(avg_score, 2) if avg_score > 0 else 0,
                    'average_grade': avg_grade
                })

            # Calculate overall averages
            if students_data:
                total_average = sum(s['total'] for s in students_data) / total_students
                mean_average = sum(s['mean'] for s in students_data) / total_students

                # Get grade average using cached OverallGrading
                grade_average = get_grade_from_score(mean_average) if mean_average > 0 else '-'
            else:
                grade_average = '-'

            # Get classroom mean from AssessmentClassroom if exists
            from apps.academics.models import AssessmentClassroom
            try:
                assessment_classroom = AssessmentClassroom.objects.get(
                    assessment=assessment,
                    classroom=classroom
                )
                classroom_mean_score = float(assessment_classroom.mean_score) if assessment_classroom.mean_score else mean_average
                classroom_mean_grade = assessment_classroom.mean_grade or grade_average
            except AssessmentClassroom.DoesNotExist:
                classroom_mean_score = mean_average
                classroom_mean_grade = grade_average

            return Response({
                'assessment': {
                    'id': assessment.id,
                    'academic_year_name': assessment.academic_year.name,
                    'term_name': assessment.term.name,
                    'level_name': assessment.curriculum_level.name,
                    'assessment_type_name': assessment.assessment_type.name if assessment.assessment_type else '',
                    'is_combined': assessment.is_combined,
                    'show_ranking': assessment.show_ranking
                },
                'classroom': {
                    'id': classroom.id,
                    'name': classroom.name,
                    'full_name': classroom.name,  # classroom.name already contains: year + curriculum_code + level + stream
                    'mean_score': round(classroom_mean_score, 2),
                    'mean_grade': classroom_mean_grade
                },
                'subjects': subjects,
                'students': students_data,
                'subject_averages': subject_averages,
                'total_average': round(total_average),
                'mean_average': round(mean_average),
                'grade_average': grade_average
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error fetching classroom results: {e}", exc_info=True)
            return Response({
                'error': 'Failed to fetch classroom results'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class OverallStudentResultsView(APIView):
    """Get overall results for all students enrolled in an assessment, ranked regardless of classroom."""
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get overall results with all student scores, rankings, and averages across all classrooms."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.select_related(
                'academic_year',
                'term',
                'curriculum_level',
                'assessment_type',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get all subjects from this assessment's papers (ordered by code)
            papers = AssessmentPaper.objects.filter(
                assessment=assessment
            ).select_related('subject').order_by('subject__code')

            # Build unique subjects list (ordered by code)
            subjects = []
            seen_subjects = set()
            for paper in papers:
                if paper.subject.id not in seen_subjects:
                    subjects.append({
                        'id': paper.subject.id,
                        'code': paper.subject.code,
                        'name': paper.subject.name,
                        'abbreviation': paper.subject.abbreviation
                    })
                    seen_subjects.add(paper.subject.id)

            # Pre-calculate max scores for each subject (sum of all paper max_scores)
            subject_max_scores = {}
            for paper in papers:
                subject_id = paper.subject.id
                if subject_id not in subject_max_scores:
                    subject_max_scores[subject_id] = 0
                subject_max_scores[subject_id] += paper.max_score

            # Pre-load grading criteria for this assessment (including priority for X/Y handling)
            from apps.academics.models import GradingCriteria
            criteria_cache = []
            if assessment.grading_preset:
                criteria_list = GradingCriteria.objects.filter(
                    grading_preset=assessment.grading_preset
                ).prefetch_related('considered_subjects__subject').order_by('priority')
                for criteria in criteria_list:
                    subject_ids = [cs.subject.id for cs in criteria.considered_subjects.all()]
                    criteria_cache.append({
                        'priority': criteria.priority,  # Include priority for X/Y handling
                        'best_pick': criteria.best_pick,
                        'subject_ids': subject_ids
                    })

            # Pre-load all OverallGrading entries
            overall_gradings = []
            if assessment.grading_preset:
                overall_gradings = list(OverallGrading.objects.filter(
                    grading_preset=assessment.grading_preset
                ).order_by('min_score'))

            def get_grade_from_score(score):
                """Get grade from pre-loaded OverallGrading entries."""
                for og in overall_gradings:
                    if og.min_score <= score <= og.max_score:
                        return og.grade
                return '-'

            def calculate_total_using_criteria_with_xy(student_subject_scores, subject_grades):
                """Calculate total and count using grading criteria with X/Y handling."""
                # Check for Y (irregularity) in ANY subject
                for subject_id, grade in subject_grades.items():
                    if grade == 'Y':
                        return (0, 0, 'Y')

                if not criteria_cache:
                    # No criteria - any X means automatic X
                    for subject_id, grade in subject_grades.items():
                        if grade == 'X':
                            return (0, 0, 'X')
                    total = sum(student_subject_scores.values())
                    count = len(student_subject_scores)
                    return (total, count, None)

                # Calculate total required subjects
                total_required = sum(c['best_pick'] for c in criteria_cache)

                selected_subject_ids = set()
                total_score = 0
                total_count = 0

                for criteria in criteria_cache:
                    priority = criteria.get('priority', 1)
                    best_pick = criteria['best_pick']
                    available_scores = []

                    for subject_id in criteria['subject_ids']:
                        if subject_id in selected_subject_ids:
                            continue

                        subject_grade = subject_grades.get(subject_id, '')

                        # Check for X (absent) in this priority group
                        if subject_grade == 'X':
                            # Priority 1 absent = automatic X final grade
                            if priority == 1:
                                return (0, 0, 'X')
                            continue  # Skip this subject for other priorities

                        if subject_id in student_subject_scores:
                            available_scores.append({
                                'subject_id': subject_id,
                                'score': student_subject_scores[subject_id]
                            })

                    available_scores.sort(key=lambda x: x['score'], reverse=True)
                    picks_to_make = min(best_pick, len(available_scores))

                    # If we can't make enough picks for priority 1
                    if picks_to_make < best_pick and priority == 1:
                        return (0, 0, 'X')

                    for i in range(picks_to_make):
                        selected = available_scores[i]
                        selected_subject_ids.add(selected['subject_id'])
                        total_score += selected['score']
                        total_count += 1

                # Check if enough subjects selected
                if total_count < total_required:
                    return (0, 0, 'X')

                return (total_score, total_count, None)

            # Get all enrolled students for this assessment (across all classrooms)
            enrolled_students = list(AssessmentStudent.objects.filter(
                assessment=assessment
            ).select_related('student', 'classroom').order_by('student__first_name', 'student__last_name'))

            # OPTIMIZATION: Prefetch ALL results for ALL students in one query
            enrollment_ids = [e.id for e in enrolled_students]
            all_results = AssessmentResult.objects.filter(
                assessment_student_id__in=enrollment_ids
            ).select_related('assessment_paper', 'assessment_paper__subject')

            # Build index of results by enrollment_id
            results_by_enrollment = {}
            for result in all_results:
                enrollment_id = result.assessment_student_id
                if enrollment_id not in results_by_enrollment:
                    results_by_enrollment[enrollment_id] = []
                results_by_enrollment[enrollment_id].append(result)

            # Build students data with their results
            students_data = []
            for enrollment in enrolled_students:
                # Get results from pre-fetched data
                results = results_by_enrollment.get(enrollment.id, [])

                # Organize results by subject - store raw scores and track X/Y statuses
                subject_results = {}
                for result in results:
                    subject_id = result.assessment_paper.subject.id

                    if subject_id not in subject_results:
                        subject_results[subject_id] = {
                            'raw_total': 0,
                            'paper_count': 0,
                            'grades': [],
                            'has_absent': False,
                            'has_irregularity': False
                        }

                    if result.score is not None and result.status in ['present', 'retake']:
                        subject_results[subject_id]['raw_total'] += float(result.score)
                        subject_results[subject_id]['paper_count'] += 1
                    if result.status == 'absent':
                        subject_results[subject_id]['has_absent'] = True
                    if result.status == 'irregularity':
                        subject_results[subject_id]['has_irregularity'] = True
                    if result.grade and result.grade != '-':
                        subject_results[subject_id]['grades'].append(result.grade)

                # Build subjects dict for ALL assessment subjects
                subjects_dict = {}
                subject_percentage_scores = {}  # For grading criteria calculation
                subject_grades = {}  # For X/Y checking

                for subject in subjects:
                    subject_id = subject['id']
                    max_score = subject_max_scores.get(subject_id, 0)

                    if subject_id in subject_results:
                        data = subject_results[subject_id]

                        # Check for X (absent) or Y (irregularity) status
                        if data['has_irregularity']:
                            subject_grades[subject_id] = 'Y'
                            subjects_dict[subject_id] = {
                                'score': 0,
                                'grade': 'Y',
                                'is_assigned': True
                            }
                        elif data['has_absent']:
                            subject_grades[subject_id] = 'X'
                            subjects_dict[subject_id] = {
                                'score': 0,
                                'grade': 'X',
                                'is_assigned': True
                            }
                        elif data['paper_count'] > 0:
                            raw_total = data['raw_total']

                            # Calculate percentage score
                            if max_score > 0:
                                percentage = round((raw_total / max_score) * 100)
                            else:
                                percentage = 0

                            subject_percentage_scores[subject_id] = percentage

                            # Use most common grade or first grade
                            grade = data['grades'][0] if data['grades'] else '-'
                            subject_grades[subject_id] = grade

                            subjects_dict[subject_id] = {
                                'score': percentage,
                                'grade': grade,
                                'is_assigned': True
                            }
                        else:
                            subjects_dict[subject_id] = {
                                'score': None,
                                'grade': '-',
                                'is_assigned': True
                            }
                    else:
                        # No results yet for this subject - show "-"
                        subjects_dict[subject_id] = {
                            'score': None,
                            'grade': '-',
                            'is_assigned': True
                        }

                # Calculate total and mean using grading criteria with X/Y handling
                total_score, subject_count, special_grade = calculate_total_using_criteria_with_xy(
                    subject_percentage_scores, subject_grades
                )

                # Determine final mean grade
                if special_grade:
                    mean_grade = special_grade
                    mean_score = 0
                    total_score = 0
                else:
                    mean_score = total_score / subject_count if subject_count > 0 else 0
                    mean_grade = get_grade_from_score(mean_score) if mean_score > 0 else '-'

                # Get classroom name
                classroom_name = ''
                if enrollment.classroom:
                    classroom_name = enrollment.classroom.name

                students_data.append({
                    'enrollment_id': enrollment.id,
                    'student_id': enrollment.student.id,
                    'student_name': f"{enrollment.student.first_name} {enrollment.student.last_name}",
                    'admission_number': enrollment.student.admission_number,
                    'classroom_name': classroom_name,
                    'position': None,  # Will be calculated later if ranking is enabled
                    'subjects': subjects_dict,
                    'total': round(total_score),  # Whole number
                    'mean': round(mean_score),    # Whole number
                    'grade': mean_grade
                })

            # Calculate rankings if enabled
            if assessment.show_ranking and students_data:
                # Separate students with X, Y, or XY grade (absent/irregular) from ranked students
                ranked_students = [s for s in students_data if s['grade'] not in ['X', 'Y', 'XY']]
                unranked_students = [s for s in students_data if s['grade'] in ['X', 'Y', 'XY']]

                # Sort ranked students by mean score descending (highest score = position 1)
                ranked_students = sorted(ranked_students, key=lambda x: x['mean'], reverse=True)

                # Assign positions only to ranked students
                for idx, student in enumerate(ranked_students):
                    student['position'] = idx + 1

                # Unranked students (X/Y/XY grade) get no position
                for student in unranked_students:
                    student['position'] = None

                # Combine: ranked students first, then unranked at the bottom
                students_data = ranked_students + unranked_students

            # Calculate subject averages
            subject_averages = []
            total_students = len(students_data)

            for subject in subjects:
                subject_id = subject['id']
                scores = []
                grades = []

                for student in students_data:
                    subject_result = student['subjects'].get(subject_id)
                    # Only count students who are assigned to this subject and have scores
                    if subject_result and subject_result.get('is_assigned') and subject_result['score'] is not None:
                        scores.append(subject_result['score'])
                        if subject_result['grade'] not in ['-', '']:
                            grades.append(subject_result['grade'])

                avg_score = sum(scores) / len(scores) if scores else 0
                # Most common grade or first grade
                avg_grade = grades[0] if grades else '-'

                subject_averages.append({
                    'subject_id': subject_id,
                    'average_score': round(avg_score, 2) if avg_score > 0 else 0,
                    'average_grade': avg_grade
                })

            # Calculate overall averages
            if students_data:
                total_average = sum(s['total'] for s in students_data) / total_students
                mean_average = sum(s['mean'] for s in students_data) / total_students

                # Get grade average using OverallGrading
                grade_average = get_grade_from_score(mean_average) if mean_average > 0 else '-'
            else:
                total_average = 0
                mean_average = 0
                grade_average = '-'

            return Response({
                'assessment': {
                    'id': assessment.id,
                    'academic_year_name': assessment.academic_year.name,
                    'term_name': assessment.term.name,
                    'level_name': assessment.curriculum_level.name,
                    'assessment_type_name': assessment.assessment_type.name if assessment.assessment_type else '',
                    'is_combined': assessment.is_combined,
                    'show_ranking': assessment.show_ranking
                },
                'subjects': subjects,
                'students': students_data,
                'subject_averages': subject_averages,
                'total_average': round(total_average),
                'mean_average': round(mean_average),
                'grade_average': grade_average,
                'total_students': total_students,
                'overall_mean_score': round(mean_average),
                'overall_mean_grade': grade_average
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error fetching overall results: {e}", exc_info=True)
            return Response({
                'error': 'Failed to fetch overall results'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class GradeDistributionView(APIView):
    """Get grade distribution for an assessment, optionally filtered by classroom and/or subject."""
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get grade distribution data."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        classroom_id = request.query_params.get('classroom_id')
        subject_id = request.query_params.get('subject_id')

        try:
            # Get assessment
            assessment = Assessment.objects.select_related(
                'academic_year',
                'term',
                'curriculum_level',
                'assessment_type',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get all papers for this assessment to calculate max scores per subject
            all_papers = AssessmentPaper.objects.filter(
                assessment=assessment
            ).select_related('subject')

            subject_max_scores = {}
            for paper in all_papers:
                subj_id = paper.subject.id
                if subj_id not in subject_max_scores:
                    subject_max_scores[subj_id] = 0
                subject_max_scores[subj_id] += paper.max_score

            # Pre-load grading criteria for this assessment
            from apps.academics.models import GradingCriteria
            criteria_cache = []
            if assessment.grading_preset:
                criteria_list = GradingCriteria.objects.filter(
                    grading_preset=assessment.grading_preset
                ).prefetch_related('considered_subjects__subject').order_by('priority')
                for criteria in criteria_list:
                    subj_ids = [cs.subject.id for cs in criteria.considered_subjects.all()]
                    criteria_cache.append({
                        'best_pick': criteria.best_pick,
                        'subject_ids': subj_ids
                    })

            # Pre-load all OverallGrading entries
            overall_gradings = []
            if assessment.grading_preset:
                overall_gradings = list(OverallGrading.objects.filter(
                    grading_preset=assessment.grading_preset
                ).order_by('min_score'))

            def get_grade_from_score(score):
                """Get grade from pre-loaded OverallGrading entries."""
                for og in overall_gradings:
                    if og.min_score <= score <= og.max_score:
                        return og.grade
                return '-'

            def calculate_total_using_criteria(student_subject_scores):
                """Calculate total and count using grading criteria."""
                if not criteria_cache:
                    total = sum(student_subject_scores.values())
                    count = len(student_subject_scores)
                    return (total, count)

                selected_subject_ids = set()
                total_score = 0
                total_count = 0

                for criteria in criteria_cache:
                    available_scores = []
                    for subj_id in criteria['subject_ids']:
                        if subj_id not in selected_subject_ids and subj_id in student_subject_scores:
                            available_scores.append({
                                'subject_id': subj_id,
                                'score': student_subject_scores[subj_id]
                            })

                    available_scores.sort(key=lambda x: x['score'], reverse=True)
                    picks_to_make = min(criteria['best_pick'], len(available_scores))

                    for i in range(picks_to_make):
                        selected = available_scores[i]
                        selected_subject_ids.add(selected['subject_id'])
                        total_score += selected['score']
                        total_count += 1

                return (total_score, total_count)

            # Base query for enrolled students
            enrolled_students = list(AssessmentStudent.objects.filter(
                assessment=assessment
            ).select_related('student', 'classroom'))

            # Filter by classroom if provided
            classroom = None
            if classroom_id:
                classroom = Class.objects.get(id=classroom_id, curriculum_level__curriculum__branch=branch)
                enrolled_students = [e for e in enrolled_students if e.classroom_id == int(classroom_id)]

            # Get subject if provided
            subject = None
            if subject_id:
                subject = Subject.objects.get(id=subject_id)

            # Prefetch all results for enrolled students
            enrollment_ids = [e.id for e in enrolled_students]
            all_results = AssessmentResult.objects.filter(
                assessment_student_id__in=enrollment_ids,
                status='present'
            ).select_related('assessment_paper', 'assessment_paper__subject')

            # Build results by enrollment
            results_by_enrollment = {}
            for result in all_results:
                eid = result.assessment_student_id
                if eid not in results_by_enrollment:
                    results_by_enrollment[eid] = []
                results_by_enrollment[eid].append(result)

            # Build grade distribution
            grade_distribution = {}
            total_students = 0
            all_mean_scores = []

            for enrollment in enrolled_students:
                results = results_by_enrollment.get(enrollment.id, [])

                if subject:
                    # For specific subject - calculate percentage for that subject
                    subject_raw_total = 0
                    subject_grades = []
                    for result in results:
                        if result.assessment_paper.subject_id == int(subject_id):
                            if result.score is not None:
                                subject_raw_total += float(result.score)
                            if result.grade and result.grade != '-':
                                subject_grades.append(result.grade)

                    max_score = subject_max_scores.get(int(subject_id), 0)
                    if max_score > 0 and subject_raw_total > 0:
                        percentage = round((subject_raw_total / max_score) * 100)
                        student_grade = get_grade_from_score(percentage)
                        all_mean_scores.append(percentage)
                    else:
                        continue
                else:
                    # For overall - use mean grade with grading criteria
                    subject_raw_totals = {}
                    for result in results:
                        subj_id = result.assessment_paper.subject.id
                        if subj_id not in subject_raw_totals:
                            subject_raw_totals[subj_id] = 0
                        if result.score is not None:
                            subject_raw_totals[subj_id] += float(result.score)

                    # Convert to percentages
                    subject_percentages = {}
                    for subj_id, raw_total in subject_raw_totals.items():
                        max_score = subject_max_scores.get(subj_id, 0)
                        if max_score > 0:
                            subject_percentages[subj_id] = round((raw_total / max_score) * 100)
                        else:
                            subject_percentages[subj_id] = 0

                    if not subject_percentages:
                        continue

                    # Calculate mean using criteria
                    total_score, subject_count = calculate_total_using_criteria(subject_percentages)
                    if subject_count == 0:
                        continue

                    mean_score = total_score / subject_count
                    student_grade = get_grade_from_score(mean_score)
                    all_mean_scores.append(mean_score)

                if student_grade == '-':
                    continue

                # Add to distribution
                if student_grade not in grade_distribution:
                    grade_distribution[student_grade] = []

                grade_distribution[student_grade].append({
                    'admission_number': enrollment.student.admission_number,
                    'name': f"{enrollment.student.first_name} {enrollment.student.last_name}"
                })
                total_students += 1

            # Calculate overall mean
            overall_mean_score = sum(all_mean_scores) / len(all_mean_scores) if all_mean_scores else 0
            overall_mean_grade = get_grade_from_score(overall_mean_score) if overall_mean_score > 0 else '-'

            # Convert to list format with percentages
            distribution_list = []
            for grade in sorted(grade_distribution.keys()):
                students = grade_distribution[grade]
                count = len(students)
                percentage = (count / total_students * 100) if total_students > 0 else 0
                distribution_list.append({
                    'grade': grade,
                    'count': count,
                    'percentage': round(percentage, 1),
                    'students': students
                })

            return Response({
                'assessment': {
                    'id': assessment.id,
                    'academic_year_name': assessment.academic_year.name,
                    'term_name': assessment.term.name,
                    'level_name': assessment.curriculum_level.name,
                    'assessment_type_name': assessment.assessment_type.name if assessment.assessment_type else '',
                    'is_combined': assessment.is_combined,
                },
                'classroom': {
                    'id': classroom.id,
                    'name': classroom.name,
                    'full_name': classroom.name
                } if classroom else None,
                'subject': {
                    'id': subject.id,
                    'code': subject.code,
                    'name': subject.name,
                    'abbreviation': subject.abbreviation
                } if subject else None,
                'distribution': distribution_list,
                'total_students': total_students,
                'mean_score': round(overall_mean_score),
                'mean_grade': overall_mean_grade
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Subject.DoesNotExist:
            return Response({
                'error': 'Subject not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error fetching grade distribution: {e}", exc_info=True)
            return Response({
                'error': 'Failed to fetch grade distribution'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SubjectRankingView(APIView):
    """Get subject ranking for students - overall or by classroom."""
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get subject ranking data."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        subject_id = request.query_params.get('subject_id')
        classroom_id = request.query_params.get('classroom_id')

        if not subject_id:
            return Response({
                'error': 'Subject ID is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.select_related(
                'academic_year',
                'term',
                'curriculum_level',
                'assessment_type',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get subject
            subject = Subject.objects.get(id=subject_id)

            # Calculate max score for this subject
            subject_papers = AssessmentPaper.objects.filter(
                assessment=assessment,
                subject=subject
            )
            subject_max_score = sum(p.max_score for p in subject_papers)

            # Pre-load all OverallGrading entries for grade lookup
            overall_gradings = []
            if assessment.grading_preset:
                overall_gradings = list(OverallGrading.objects.filter(
                    grading_preset=assessment.grading_preset
                ).order_by('min_score'))

            def get_grade_from_score(score):
                """Get grade from pre-loaded OverallGrading entries."""
                for og in overall_gradings:
                    if og.min_score <= score <= og.max_score:
                        return og.grade
                return '-'

            # Get classroom if specified
            classroom = None
            view_type = 'overall'
            if classroom_id:
                classroom = Class.objects.get(id=classroom_id, curriculum_level__curriculum__branch=branch)
                view_type = 'classroom'

            # Base query for enrolled students
            enrolled_students = list(AssessmentStudent.objects.filter(
                assessment=assessment
            ).select_related('student', 'classroom', 'classroom__stream'))

            # Filter by classroom if specified
            if classroom:
                enrolled_students = [e for e in enrolled_students if e.classroom_id == int(classroom_id)]

            # Prefetch all results for this subject
            enrollment_ids = [e.id for e in enrolled_students]
            all_results = AssessmentResult.objects.filter(
                assessment_student_id__in=enrollment_ids,
                assessment_paper__subject_id=int(subject_id),
                status='present'
            ).select_related('assessment_paper')

            # Build results by enrollment
            results_by_enrollment = {}
            for result in all_results:
                eid = result.assessment_student_id
                if eid not in results_by_enrollment:
                    results_by_enrollment[eid] = []
                results_by_enrollment[eid].append(result)

            # Build rankings list
            rankings = []
            all_scores = []

            for enrollment in enrolled_students:
                results = results_by_enrollment.get(enrollment.id, [])

                if not results:
                    continue

                # Calculate raw total for this subject
                raw_total = sum(float(r.score) for r in results if r.score is not None)

                if raw_total == 0:
                    continue

                # Calculate percentage score for grading
                if subject_max_score > 0:
                    percentage = round((raw_total / subject_max_score) * 100)
                else:
                    percentage = 0

                # Get grade from percentage
                student_grade = get_grade_from_score(percentage)

                all_scores.append(raw_total)

                # Get stream abbreviation or name for classroom display
                stream_display = ''
                if enrollment.classroom:
                    if enrollment.classroom.stream and enrollment.classroom.stream.abbreviation:
                        stream_display = enrollment.classroom.stream.abbreviation
                    elif enrollment.classroom.stream:
                        stream_display = enrollment.classroom.stream.name
                    else:
                        stream_display = enrollment.classroom.name

                rankings.append({
                    'student_id': enrollment.student.id,
                    'student_name': f"{enrollment.student.first_name} {enrollment.student.last_name}",
                    'admission_number': enrollment.student.admission_number,
                    'classroom_name': stream_display,
                    'score': raw_total,
                    'grade': student_grade
                })

            # Sort by score descending and assign ranks
            rankings = sorted(rankings, key=lambda x: x['score'], reverse=True)
            for idx, student in enumerate(rankings):
                student['rank'] = idx + 1

            # Calculate mean score (raw) and grade (from percentage)
            mean_score = sum(all_scores) / len(all_scores) if all_scores else 0
            # Calculate mean percentage for grade lookup
            mean_percentage = round((mean_score / subject_max_score) * 100) if subject_max_score > 0 and mean_score > 0 else 0
            mean_grade = get_grade_from_score(mean_percentage) if mean_percentage > 0 else '-'

            return Response({
                'assessment': {
                    'id': assessment.id,
                    'academic_year_name': assessment.academic_year.name,
                    'term_name': assessment.term.name,
                    'level_name': assessment.curriculum_level.name,
                    'assessment_type_name': assessment.assessment_type.name if assessment.assessment_type else '',
                    'is_combined': assessment.is_combined,
                },
                'subject': {
                    'id': subject.id,
                    'code': subject.code,
                    'name': subject.name,
                    'abbreviation': subject.abbreviation
                },
                'classroom': {
                    'id': classroom.id,
                    'name': classroom.name,
                    'full_name': classroom.name
                } if classroom else None,
                'view_type': view_type,
                'rankings': rankings,
                'total_students': len(rankings),
                'mean_score': round(mean_score),
                'mean_grade': mean_grade
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Subject.DoesNotExist:
            return Response({
                'error': 'Subject not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error fetching subject ranking: {e}", exc_info=True)
            return Response({
                'error': 'Failed to fetch subject ranking'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SubjectAnalysisView(APIView):
    """Get subject analysis with grade distribution breakdown."""
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get subject analysis data."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.select_related(
                'academic_year',
                'term',
                'curriculum_level',
                'assessment_type',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get classroom filter if specified
            classroom_id = request.query_params.get('classroom_id')
            classroom = None
            if classroom_id:
                classroom = Class.objects.select_related(
                    'academic_year',
                    'curriculum_level',
                    'stream'
                ).get(id=classroom_id, branch=branch)

            # Get all grades from the grading preset's curriculum (ordered by points descending)
            grades = Grade.objects.filter(
                curriculum=assessment.grading_preset.curriculum
            ).order_by('-points')

            # Build grades data using abbreviation
            grades_data = [{
                'abbreviation': grade.abbreviation,
                'name': grade.name,
                'points': grade.points
            } for grade in grades]

            # Get enrolled students based on classroom filter
            enrolled_query = AssessmentStudent.objects.filter(
                assessment=assessment
            ).select_related('student', 'classroom')

            if classroom:
                enrolled_query = enrolled_query.filter(classroom=classroom)

            enrolled_students = enrolled_query.all()

            # Get all subjects in the assessment, ordered by code
            assessment_subjects = Subject.objects.filter(
                assessment_papers__assessment=assessment
            ).distinct().order_by('code', 'name')

            # Pre-load OverallGrading entries for grade lookup (percentage-based)
            overall_gradings = []
            if assessment.grading_preset:
                overall_gradings = list(OverallGrading.objects.filter(
                    grading_preset=assessment.grading_preset
                ).order_by('min_score'))

            def get_grade_from_percentage(percentage):
                """Get grade from percentage using OverallGrading."""
                for og in overall_gradings:
                    if og.min_score <= percentage <= og.max_score:
                        return og.grade
                return '-'

            # Calculate subject statistics
            subjects_data = []
            total_grade_counts = {grade.abbreviation: 0 for grade in grades}
            all_percentages = []

            for subject in assessment_subjects:
                # Get papers for this subject and calculate max score
                subject_papers = list(AssessmentPaper.objects.filter(
                    assessment=assessment,
                    subject=subject
                ))

                if not subject_papers:
                    continue

                subject_max_score = sum(p.max_score for p in subject_papers)

                # Initialize grade counts using abbreviation
                grade_counts = {grade.abbreviation: 0 for grade in grades}
                subject_percentages = []

                # Process each enrolled student
                for enrollment in enrolled_students:
                    # Get results for this subject's papers
                    subject_results = AssessmentResult.objects.filter(
                        assessment_student=enrollment,
                        assessment_paper__in=subject_papers,
                        status='present'
                    )

                    if subject_results.exists():
                        # Calculate total raw score across all papers
                        raw_total = sum(float(r.score) for r in subject_results if r.score)

                        # Calculate percentage
                        if subject_max_score > 0:
                            percentage = round((raw_total / subject_max_score) * 100)
                        else:
                            percentage = 0

                        subject_percentages.append(percentage)
                        all_percentages.append(percentage)

                        # Find the appropriate grade using percentage
                        student_grade = get_grade_from_percentage(percentage)

                        # Increment grade count if valid grade found
                        if student_grade and student_grade in grade_counts:
                            grade_counts[student_grade] += 1
                            total_grade_counts[student_grade] += 1

                # Calculate mean percentage for this subject
                mean_percentage = sum(subject_percentages) / len(subject_percentages) if subject_percentages else 0
                mean_grade = get_grade_from_percentage(mean_percentage) if mean_percentage > 0 else '-'

                subjects_data.append({
                    'subject_id': subject.id,
                    'subject_name': subject.name,
                    'subject_code': subject.code,
                    'subject_abbreviation': subject.abbreviation,
                    'enrolled': len(subject_percentages),
                    'grade_counts': grade_counts,
                    'mean_score': round(mean_percentage),
                    'mean_grade': mean_grade
                })

            # Calculate overall statistics
            overall_mean_percentage = sum(all_percentages) / len(all_percentages) if all_percentages else 0
            overall_grade = get_grade_from_percentage(overall_mean_percentage) if overall_mean_percentage > 0 else '-'

            # Build response
            response_data = {
                'assessment': {
                    'id': assessment.id,
                    'academic_year_name': assessment.academic_year.name,
                    'term_name': assessment.term.name,
                    'level_name': assessment.curriculum_level.name,
                    'assessment_type_name': assessment.assessment_type.name,
                    'is_combined': assessment.is_combined
                },
                'classroom': {
                    'id': classroom.id,
                    'name': classroom.name,
                    'full_name': classroom.name  # classroom.name already contains: year + curriculum_code + level + stream
                } if classroom else None,
                'grades': grades_data,
                'subjects': subjects_data,
                'overall': {
                    'total_enrolled': len(enrolled_students),
                    'grade_counts': total_grade_counts,
                    'mean_score': round(overall_mean_percentage),
                    'mean_grade': overall_grade
                }
            }

            return Response(response_data, status=status.HTTP_200_OK)

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error fetching subject analysis: {e}", exc_info=True)
            return Response({
                'error': 'Failed to fetch subject analysis'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class MarkSheetsView(APIView):
    """Get mark sheets for all students in a classroom."""
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get mark sheets data for a classroom."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.select_related(
                'academic_year',
                'term',
                'curriculum_level',
                'assessment_type',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get classroom (required)
            classroom_id = request.query_params.get('classroom_id')
            if not classroom_id:
                return Response({
                    'error': 'classroom_id is required'
                }, status=status.HTTP_400_BAD_REQUEST)

            classroom = Class.objects.select_related(
                'academic_year',
                'curriculum_level',
                'stream'
            ).get(id=classroom_id, branch=branch)

            # Get all students enrolled in this assessment for this classroom
            enrolled_students = AssessmentStudent.objects.filter(
                assessment=assessment,
                classroom=classroom
            ).select_related('student', 'classroom__stream').order_by('student__first_name', 'student__last_name')

            # Get all papers in this assessment, ordered by subject code then paper name
            assessment_papers = list(AssessmentPaper.objects.filter(
                assessment=assessment
            ).select_related('subject').order_by('subject__code', 'subject__name', 'paper_name'))

            # Group papers by subject
            subjects_dict = {}
            for paper in assessment_papers:
                subj_id = paper.subject.id
                if subj_id not in subjects_dict:
                    subjects_dict[subj_id] = {
                        'subject_id': subj_id,
                        'subject_code': paper.subject.code,
                        'subject_name': paper.subject.name,
                        'subject_abbreviation': paper.subject.abbreviation,
                        'papers': [],
                        'max_score': 0
                    }
                subjects_dict[subj_id]['papers'].append({
                    'paper_id': paper.id,
                    'paper_name': paper.paper_name,
                    'max_score': paper.max_score
                })
                subjects_dict[subj_id]['max_score'] += paper.max_score

            # Convert to ordered list (by subject code)
            subjects_list = sorted(subjects_dict.values(), key=lambda x: x['subject_code'])

            # Pre-load OverallGrading entries for grade lookup (percentage-based)
            overall_gradings = []
            if assessment.grading_preset:
                overall_gradings = list(OverallGrading.objects.filter(
                    grading_preset=assessment.grading_preset
                ).order_by('min_score'))

            def get_grade_from_percentage(percentage):
                """Get grade from percentage using OverallGrading."""
                for og in overall_gradings:
                    if og.min_score <= percentage <= og.max_score:
                        return og.grade
                return '-'

            # Pre-load grading criteria for subject selection (best_pick logic)
            from apps.academics.models import GradingCriteria
            criteria_cache = []
            if assessment.grading_preset:
                criteria_list = GradingCriteria.objects.filter(
                    grading_preset=assessment.grading_preset
                ).prefetch_related('considered_subjects__subject').order_by('priority')
                for criteria in criteria_list:
                    subject_ids = [cs.subject.id for cs in criteria.considered_subjects.all()]
                    criteria_cache.append({
                        'best_pick': criteria.best_pick,
                        'subject_ids': subject_ids
                    })

            def calculate_total_using_criteria(student_subject_scores):
                """
                Calculate total and count using grading criteria (best_pick logic).

                Logic:
                1. Get all grading criteria sorted by priority
                2. For each priority group, pick the best N subjects (where N = best_pick)
                3. A subject already picked in higher priority won't be picked again
                4. Sum up the selected subjects' scores
                """
                if not criteria_cache:
                    # No criteria defined, sum all subjects
                    total = sum(student_subject_scores.values())
                    count = len(student_subject_scores)
                    return (total, count)

                selected_subject_ids = set()
                total_score = 0
                total_count = 0

                for criteria in criteria_cache:
                    # Get available subjects (not already picked) with their scores
                    available_scores = []
                    for subject_id in criteria['subject_ids']:
                        if subject_id not in selected_subject_ids and subject_id in student_subject_scores:
                            available_scores.append({
                                'subject_id': subject_id,
                                'score': student_subject_scores[subject_id]
                            })

                    # Sort by score descending to get the best ones
                    available_scores.sort(key=lambda x: x['score'], reverse=True)

                    # Pick the best N (where N = best_pick)
                    picks_to_make = min(criteria['best_pick'], len(available_scores))

                    for i in range(picks_to_make):
                        selected = available_scores[i]
                        selected_subject_ids.add(selected['subject_id'])
                        total_score += selected['score']
                        total_count += 1

                return (total_score, total_count)

            # Prefetch all results for all students
            enrollment_ids = [e.id for e in enrolled_students]
            all_results = AssessmentResult.objects.filter(
                assessment_student_id__in=enrollment_ids
            ).select_related('assessment_paper')

            # Build results lookup by enrollment and paper
            results_lookup = {}
            for result in all_results:
                key = (result.assessment_student_id, result.assessment_paper_id)
                results_lookup[key] = result

            # Build subject headers for the table
            subject_headers = []
            for subj in subjects_list:
                subject_headers.append({
                    'subject_id': subj['subject_id'],
                    'subject_code': subj['subject_code'],
                    'subject_abbreviation': subj['subject_abbreviation'],
                    'papers': [{'paper_id': p['paper_id'], 'paper_name': p['paper_name']} for p in subj['papers']]
                })

            # Build student mark sheets
            students_data = []

            for enrollment in enrolled_students:
                # Get scores for each subject with individual papers
                student_subjects = []
                student_subject_scores = {}  # {subject_id: percentage} for criteria calculation
                total_raw_score = 0

                for subj in subjects_list:
                    subject_papers_scores = []
                    subject_raw_total = 0
                    has_any_score = False

                    for paper_info in subj['papers']:
                        # Get result for this paper
                        result = results_lookup.get((enrollment.id, paper_info['paper_id']))

                        if result and result.score is not None and result.status == 'present':
                            score = float(result.score)
                            subject_raw_total += score
                            total_raw_score += score
                            has_any_score = True
                            # Format score
                            formatted_score = int(score) if score == int(score) else round(score, 1)
                        else:
                            formatted_score = '-'

                        subject_papers_scores.append({
                            'paper_id': paper_info['paper_id'],
                            'paper_name': paper_info['paper_name'],
                            'score': formatted_score
                        })

                    # Calculate percentage for this subject
                    subject_max = subj['max_score']
                    if has_any_score and subject_max > 0:
                        subject_percentage = round((subject_raw_total / subject_max) * 100)
                        student_subject_scores[subj['subject_id']] = subject_percentage
                    else:
                        subject_percentage = None

                    student_subjects.append({
                        'subject_id': subj['subject_id'],
                        'subject_code': subj['subject_code'],
                        'subject_name': subj['subject_name'],
                        'subject_abbreviation': subj['subject_abbreviation'],
                        'papers': subject_papers_scores,
                        'total': subject_percentage if subject_percentage is not None else '-'
                    })

                # Calculate total and mean using grading criteria (best_pick logic)
                total_percentage, considered_count = calculate_total_using_criteria(student_subject_scores)

                # Calculate mean (rounded to whole number)
                mean_score = round(total_percentage / considered_count) if considered_count > 0 else 0

                # Get grade from mean percentage
                grade = get_grade_from_percentage(mean_score) if mean_score > 0 else '-'

                students_data.append({
                    'admission_number': enrollment.student.admission_number,
                    'student_name': f"{enrollment.student.first_name} {enrollment.student.last_name}",
                    'gender': enrollment.student.gender,
                    'stream': classroom.stream.abbreviation if classroom.stream else '-',
                    'subjects': student_subjects,
                    'total': round(total_percentage),
                    'mean': mean_score,
                    'grade': grade,
                    'position': None  # Will be calculated after sorting
                })

            # Sort by mean (descending) and assign positions
            if assessment.show_ranking:
                students_data = sorted(students_data, key=lambda x: x['mean'], reverse=True)
                for idx, student in enumerate(students_data):
                    student['position'] = idx + 1
            else:
                # No ranking, keep alphabetical order
                for student in students_data:
                    student['position'] = '-'

            # Build response
            response_data = {
                'assessment': {
                    'id': assessment.id,
                    'academic_year_name': assessment.academic_year.name,
                    'term_name': assessment.term.name,
                    'level_name': assessment.curriculum_level.name,
                    'assessment_type_name': assessment.assessment_type.name,
                    'is_combined': assessment.is_combined
                },
                'classroom': {
                    'id': classroom.id,
                    'name': classroom.name,
                    'full_name': classroom.name  # classroom.name already contains: year + curriculum_code + level + stream
                },
                'subject_headers': subject_headers,
                'students': students_data
            }

            return Response(response_data, status=status.HTTP_200_OK)

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error fetching mark sheets: {e}", exc_info=True)
            return Response({
                'error': 'Failed to fetch mark sheets'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class TopBottomPerformersView(APIView):
    """Get top and bottom 5 performers for an assessment.

    Uses stored mean_score and mean_grade from AssessmentStudent.
    Includes subject-level percentage scores for display.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get top and bottom performers using stored results."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.select_related(
                'academic_year',
                'term',
                'curriculum_level',
                'assessment_type',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get classroom filter (optional)
            classroom_id = request.query_params.get('classroom_id')
            classroom = None
            view_type = 'overall'

            if classroom_id:
                classroom = Class.objects.select_related(
                    'academic_year',
                    'curriculum_level',
                    'stream'
                ).get(id=classroom_id, branch=branch)
                view_type = 'classroom'

            # Get unique subjects from assessment papers (ordered by code)
            papers = AssessmentPaper.objects.filter(
                assessment=assessment
            ).select_related('subject').order_by('subject__code')

            subjects = []
            seen_subjects = set()
            subject_max_scores = {}
            for paper in papers:
                subj_id = paper.subject.id
                if subj_id not in subject_max_scores:
                    subject_max_scores[subj_id] = 0
                subject_max_scores[subj_id] += paper.max_score

                if subj_id not in seen_subjects:
                    subjects.append({
                        'id': subj_id,
                        'code': paper.subject.code,
                        'name': paper.subject.name,
                        'abbreviation': paper.subject.abbreviation
                    })
                    seen_subjects.add(subj_id)

            # Get enrolled students with stored mean_score and mean_grade
            # Only include students with complete results
            # Exclude X, Y, XY (absent/irregular) students from rankings
            enrolled_query = AssessmentStudent.objects.filter(
                assessment=assessment,
                mean_score__isnull=False  # Only students with calculated results
            ).exclude(
                mean_grade__in=['X', 'Y', 'XY']  # Exclude absent/irregular students
            ).select_related('student', 'classroom', 'classroom__stream')

            if classroom:
                enrolled_query = enrolled_query.filter(classroom=classroom)

            # Order by mean_score descending to get rankings
            enrolled_students = list(enrolled_query.order_by('-mean_score'))

            # Prefetch ALL results in one query for subject scores
            enrollment_ids = [e.id for e in enrolled_students]
            all_results = AssessmentResult.objects.filter(
                assessment_student_id__in=enrollment_ids
            ).select_related('assessment_paper', 'assessment_paper__subject')

            # Build results index by enrollment
            results_by_enrollment = {}
            for result in all_results:
                eid = result.assessment_student_id
                if eid not in results_by_enrollment:
                    results_by_enrollment[eid] = []
                results_by_enrollment[eid].append(result)

            # Build student data using stored values
            students_data = []

            for idx, enrollment in enumerate(enrolled_students):
                # Use stored mean_score and mean_grade
                mean_score = round(float(enrollment.mean_score)) if enrollment.mean_score else 0
                mean_grade = enrollment.mean_grade or '-'

                # Get subject scores from results
                results = results_by_enrollment.get(enrollment.id, [])

                # Aggregate raw scores per subject
                subject_raw_totals = {}
                for result in results:
                    subj_id = result.assessment_paper.subject.id
                    if subj_id not in subject_raw_totals:
                        subject_raw_totals[subj_id] = 0
                    if result.score is not None and result.status == 'present':
                        subject_raw_totals[subj_id] += float(result.score)

                # Calculate percentage per subject
                subjects_dict = {}
                total_percentage = 0
                for subject in subjects:
                    subj_id = subject['id']
                    if subj_id in subject_raw_totals:
                        max_score = subject_max_scores.get(subj_id, 0)
                        if max_score > 0:
                            percentage = round((subject_raw_totals[subj_id] / max_score) * 100)
                            subjects_dict[subj_id] = {
                                'score': percentage,
                                'is_assigned': True
                            }
                            total_percentage += percentage
                        else:
                            subjects_dict[subj_id] = {'score': None, 'is_assigned': True}
                    else:
                        subjects_dict[subj_id] = {'score': None, 'is_assigned': True}

                # Get stream display
                stream_display = ''
                if enrollment.classroom:
                    if enrollment.classroom.stream and enrollment.classroom.stream.abbreviation:
                        stream_display = enrollment.classroom.stream.abbreviation
                    elif enrollment.classroom.stream:
                        stream_display = enrollment.classroom.stream.name

                students_data.append({
                    'student_id': enrollment.student.id,
                    'student_name': f"{enrollment.student.first_name} {enrollment.student.last_name}",
                    'admission_number': enrollment.student.admission_number,
                    'classroom_name': stream_display,
                    'position': idx + 1,  # Position based on sorted order
                    'subjects': subjects_dict,
                    'total': round(total_percentage),
                    'mean': mean_score,
                    'grade': mean_grade
                })

            # Get top 5 and bottom 5
            top_5 = students_data[:5]
            bottom_5 = students_data[-5:] if len(students_data) > 5 else []

            # Build response
            response_data = {
                'assessment': {
                    'id': assessment.id,
                    'academic_year_name': assessment.academic_year.name,
                    'term_name': assessment.term.name,
                    'level_name': assessment.curriculum_level.name,
                    'assessment_type_name': assessment.assessment_type.name,
                    'is_combined': assessment.is_combined,
                    'show_ranking': assessment.show_ranking
                },
                'classroom': {
                    'id': classroom.id,
                    'name': classroom.name,
                    'full_name': classroom.name
                } if classroom else None,
                'subjects': subjects,  # List of subjects for table headers
                'view_type': view_type,
                'total_students': len(students_data),
                'top_performers': top_5,
                'bottom_performers': bottom_5
            }

            return Response(response_data, status=status.HTTP_200_OK)

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error fetching top/bottom performers: {e}", exc_info=True)
            return Response({
                'error': 'Failed to fetch performers'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SubjectTopBottomView(APIView):
    """Get top 5 and bottom 5 performers for each subject in an assessment.

    Uses existing AssessmentResult data - no recalculation needed.
    Returns top/bottom performers per subject, optionally filtered by classroom.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get top and bottom 5 performers for each subject."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.select_related(
                'academic_year',
                'term',
                'curriculum_level',
                'assessment_type',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get classroom filter (optional)
            classroom_id = request.query_params.get('classroom_id')
            classroom = None
            view_type = 'overall'

            if classroom_id:
                classroom = Class.objects.select_related(
                    'stream'
                ).get(id=classroom_id, curriculum_level__curriculum__branch=branch)
                view_type = 'classroom'

            # Get all unique subjects from assessment papers (sorted by code)
            papers = AssessmentPaper.objects.filter(
                assessment=assessment
            ).select_related('subject').order_by('subject__code')

            subjects = []
            seen_subjects = set()
            subject_max_scores = {}

            for paper in papers:
                subj_id = paper.subject.id
                if subj_id not in subject_max_scores:
                    subject_max_scores[subj_id] = 0
                subject_max_scores[subj_id] += paper.max_score

                if subj_id not in seen_subjects:
                    subjects.append({
                        'id': subj_id,
                        'code': paper.subject.code,
                        'name': paper.subject.name,
                        'abbreviation': paper.subject.abbreviation
                    })
                    seen_subjects.add(subj_id)

            # Pre-load OverallGrading for grade lookup
            overall_gradings = []
            if assessment.grading_preset:
                overall_gradings = list(OverallGrading.objects.filter(
                    grading_preset=assessment.grading_preset
                ).order_by('min_score'))

            def get_grade_from_score(score):
                for og in overall_gradings:
                    if og.min_score <= score <= og.max_score:
                        return og.grade
                return '-'

            # Get enrolled students
            enrolled_query = AssessmentStudent.objects.filter(
                assessment=assessment
            ).select_related('student', 'classroom', 'classroom__stream')

            if classroom:
                enrolled_query = enrolled_query.filter(classroom=classroom)

            enrolled_students = list(enrolled_query)
            enrollment_ids = [e.id for e in enrolled_students]

            # Build enrollment lookup for quick access
            enrollment_lookup = {e.id: e for e in enrolled_students}

            # Prefetch ALL results in one query
            all_results = AssessmentResult.objects.filter(
                assessment_student_id__in=enrollment_ids,
                status='present'
            ).select_related('assessment_paper', 'assessment_paper__subject')

            # Build results by subject and enrollment
            # Structure: {subject_id: {enrollment_id: raw_total}}
            results_by_subject = {}
            for result in all_results:
                subj_id = result.assessment_paper.subject_id
                eid = result.assessment_student_id

                if subj_id not in results_by_subject:
                    results_by_subject[subj_id] = {}

                if eid not in results_by_subject[subj_id]:
                    results_by_subject[subj_id][eid] = 0

                if result.score is not None:
                    results_by_subject[subj_id][eid] += float(result.score)

            # Build top/bottom for each subject
            subject_rankings = []

            for subject in subjects:
                subj_id = subject['id']
                max_score = subject_max_scores.get(subj_id, 0)
                subject_results = results_by_subject.get(subj_id, {})

                # Build student rankings for this subject
                rankings = []
                for eid, raw_total in subject_results.items():
                    if raw_total == 0:
                        continue

                    enrollment = enrollment_lookup.get(eid)
                    if not enrollment:
                        continue

                    # Calculate percentage
                    percentage = round((raw_total / max_score) * 100) if max_score > 0 else 0
                    grade = get_grade_from_score(percentage)

                    # Get stream display
                    stream_display = ''
                    if enrollment.classroom:
                        if enrollment.classroom.stream and enrollment.classroom.stream.abbreviation:
                            stream_display = enrollment.classroom.stream.abbreviation
                        elif enrollment.classroom.stream:
                            stream_display = enrollment.classroom.stream.name

                    rankings.append({
                        'student_id': enrollment.student.id,
                        'student_name': f"{enrollment.student.first_name} {enrollment.student.last_name}",
                        'admission_number': enrollment.student.admission_number,
                        'classroom_name': stream_display,
                        'score': percentage,
                        'grade': grade
                    })

                # Sort by score descending and assign ranks
                rankings = sorted(rankings, key=lambda x: x['score'], reverse=True)
                for idx, student in enumerate(rankings):
                    student['rank'] = idx + 1

                # Get top 5 and bottom 5
                top_5 = rankings[:5]
                bottom_5 = rankings[-5:] if len(rankings) > 5 else []

                # Only include subjects with results
                if rankings:
                    subject_rankings.append({
                        'subject': subject,
                        'total_students': len(rankings),
                        'top_performers': top_5,
                        'bottom_performers': bottom_5
                    })

            # Build response
            response_data = {
                'assessment': {
                    'id': assessment.id,
                    'academic_year_name': assessment.academic_year.name,
                    'term_name': assessment.term.name,
                    'level_name': assessment.curriculum_level.name,
                    'assessment_type_name': assessment.assessment_type.name if assessment.assessment_type else '',
                    'is_combined': assessment.is_combined,
                    'show_ranking': assessment.show_ranking
                },
                'classroom': {
                    'id': classroom.id,
                    'name': classroom.name,
                    'full_name': classroom.name
                } if classroom else None,
                'view_type': view_type,
                'total_students': len(enrolled_students),
                'subject_rankings': subject_rankings
            }

            return Response(response_data, status=status.HTTP_200_OK)

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error fetching subject top/bottom performers: {e}", exc_info=True)
            return Response({
                'error': 'Failed to fetch subject performers'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class DeviationRankingView(APIView):
    """Get deviation ranking comparing current assessment to previous assessment.

    Uses stored mean_score from AssessmentStudent to calculate deviation.
    Shows most improved and most dropped students.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get deviation ranking data."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get current assessment
            assessment = Assessment.objects.select_related(
                'academic_year',
                'term',
                'curriculum_level',
                'assessment_type',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get classroom filter (optional)
            classroom_id = request.query_params.get('classroom_id')
            classroom = None
            view_type = 'overall'

            if classroom_id:
                classroom = Class.objects.select_related(
                    'stream'
                ).get(id=classroom_id, curriculum_level__curriculum__branch=branch)
                view_type = 'classroom'

            # Find the previous assessment (same curriculum_level, earlier created_at)
            previous_assessment = Assessment.objects.filter(
                curriculum_level=assessment.curriculum_level,
                academic_year=assessment.academic_year,
                grading_preset__curriculum__branch=branch,
                created_at__lt=assessment.created_at
            ).select_related(
                'academic_year', 'term', 'curriculum_level', 'assessment_type'
            ).order_by('-created_at').first()

            if not previous_assessment:
                return Response({
                    'assessment': {
                        'id': assessment.id,
                        'academic_year_name': assessment.academic_year.name,
                        'term_name': assessment.term.name,
                        'level_name': assessment.curriculum_level.name,
                        'assessment_type_name': assessment.assessment_type.name if assessment.assessment_type else '',
                        'is_combined': assessment.is_combined,
                        'show_ranking': assessment.show_ranking
                    },
                    'previous_assessment': None,
                    'classroom': {
                        'id': classroom.id,
                        'name': classroom.name,
                        'full_name': classroom.name
                    } if classroom else None,
                    'view_type': view_type,
                    'total_students': 0,
                    'message': 'No previous assessment found for comparison',
                    'most_improved': [],
                    'most_dropped': []
                }, status=status.HTTP_200_OK)

            # Get current assessment enrollments with stored mean_score
            current_enrollments = AssessmentStudent.objects.filter(
                assessment=assessment,
                mean_score__isnull=False
            ).select_related('student', 'classroom', 'classroom__stream')

            if classroom:
                current_enrollments = current_enrollments.filter(classroom=classroom)

            current_enrollments = list(current_enrollments)

            # Get student IDs from current assessment
            current_student_ids = [e.student_id for e in current_enrollments]

            # Get previous assessment enrollments for the same students
            previous_enrollments = AssessmentStudent.objects.filter(
                assessment=previous_assessment,
                student_id__in=current_student_ids,
                mean_score__isnull=False
            ).select_related('student')

            # Build lookup of previous mean_score by student_id
            previous_scores = {e.student_id: float(e.mean_score) for e in previous_enrollments}

            # Calculate deviations
            deviations = []
            for enrollment in current_enrollments:
                student_id = enrollment.student_id
                current_score = float(enrollment.mean_score) if enrollment.mean_score else 0

                # Skip X, Y, XY (absent/irregular) students from deviation ranking
                if enrollment.mean_grade in ['X', 'Y', 'XY']:
                    continue

                # Get previous score
                previous_score = previous_scores.get(student_id)

                if previous_score is None:
                    # Student wasn't in previous assessment, skip
                    continue

                deviation = round(current_score - previous_score)

                # Get stream display
                stream_display = ''
                if enrollment.classroom:
                    if enrollment.classroom.stream and enrollment.classroom.stream.abbreviation:
                        stream_display = enrollment.classroom.stream.abbreviation
                    elif enrollment.classroom.stream:
                        stream_display = enrollment.classroom.stream.name

                deviations.append({
                    'student_id': enrollment.student.id,
                    'student_name': f"{enrollment.student.first_name} {enrollment.student.last_name}",
                    'admission_number': enrollment.student.admission_number,
                    'classroom_name': stream_display,
                    'current_score': round(current_score),
                    'previous_score': round(previous_score),
                    'deviation': deviation,
                    'current_grade': enrollment.mean_grade or '-'
                })

            # Sort by deviation
            # Most improved: highest positive deviation (sorted descending)
            # Most dropped: highest negative deviation (sorted ascending)
            deviations_sorted = sorted(deviations, key=lambda x: x['deviation'], reverse=True)

            # Assign deviation ranks
            for idx, student in enumerate(deviations_sorted):
                student['deviation_rank'] = idx + 1

            # Get top 5 most improved (highest positive deviations)
            most_improved = [d for d in deviations_sorted if d['deviation'] > 0][:5]

            # Get top 5 most dropped (highest negative deviations)
            most_dropped = [d for d in deviations_sorted if d['deviation'] < 0][-5:]
            most_dropped.reverse()  # Show worst drop first

            # Build previous assessment name
            prev_name = f"{previous_assessment.term.name} {'Combined' if previous_assessment.is_combined else (previous_assessment.assessment_type.name if previous_assessment.assessment_type else '')}"

            # Build response
            response_data = {
                'assessment': {
                    'id': assessment.id,
                    'academic_year_name': assessment.academic_year.name,
                    'term_name': assessment.term.name,
                    'level_name': assessment.curriculum_level.name,
                    'assessment_type_name': assessment.assessment_type.name if assessment.assessment_type else '',
                    'is_combined': assessment.is_combined,
                    'show_ranking': assessment.show_ranking
                },
                'previous_assessment': {
                    'id': previous_assessment.id,
                    'name': prev_name,
                    'term_name': previous_assessment.term.name,
                    'assessment_type_name': previous_assessment.assessment_type.name if previous_assessment.assessment_type else '',
                    'is_combined': previous_assessment.is_combined
                },
                'classroom': {
                    'id': classroom.id,
                    'name': classroom.name,
                    'full_name': classroom.name
                } if classroom else None,
                'view_type': view_type,
                'total_students': len(deviations),
                'all_deviations': deviations_sorted,
                'most_improved': most_improved,
                'most_dropped': most_dropped
            }

            return Response(response_data, status=status.HTTP_200_OK)

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Class.DoesNotExist:
            return Response({
                'error': 'Classroom not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error fetching deviation ranking: {e}", exc_info=True)
            return Response({
                'error': 'Failed to fetch deviation ranking'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class StudentAssessmentReportView(APIView):
    """Get comprehensive assessment report for a specific student."""
    permission_classes = [IsAuthenticated]

    def _calculate_total_using_criteria(self, grading_preset, student_subject_scores, criteria_cache=None):
        """
        Calculate total and count of considered subjects using grading criteria.
        Same logic as ClassroomResultsView.
        """
        # Use cached criteria if provided
        if criteria_cache is not None:
            criteria_data = criteria_cache
        else:
            from apps.academics.models import GradingCriteria
            criteria_list = GradingCriteria.objects.filter(
                grading_preset=grading_preset
            ).prefetch_related('considered_subjects__subject').order_by('priority')

            if not criteria_list.exists():
                total = sum(student_subject_scores.values())
                count = len(student_subject_scores)
                return (total, count)

            criteria_data = []
            for criteria in criteria_list:
                subject_ids = [cs.subject.id for cs in criteria.considered_subjects.all()]
                criteria_data.append({
                    'priority': criteria.priority,
                    'best_pick': criteria.best_pick,
                    'subject_ids': subject_ids
                })

        if not criteria_data:
            total = sum(student_subject_scores.values())
            count = len(student_subject_scores)
            return (total, count)

        selected_subject_ids = set()
        total_score = 0
        total_count = 0

        for criteria in criteria_data:
            available_scores = []
            for subject_id in criteria['subject_ids']:
                if subject_id not in selected_subject_ids and subject_id in student_subject_scores:
                    available_scores.append({
                        'subject_id': subject_id,
                        'score': student_subject_scores[subject_id]
                    })

            available_scores.sort(key=lambda x: x['score'], reverse=True)
            picks_to_make = min(criteria['best_pick'], len(available_scores))

            for i in range(picks_to_make):
                selected = available_scores[i]
                selected_subject_ids.add(selected['subject_id'])
                total_score += selected['score']
                total_count += 1

        return (total_score, total_count)

    def _calculate_total_using_criteria_with_xy(self, grading_preset, student_subject_scores, subject_grades, criteria_cache=None):
        """
        Calculate total and count using grading criteria with X/Y handling.

        X/Y Rules:
        1. If ANY subject has Y (irregularity) → final grade = 'Y'
        2. If Priority 1 subject has X (absent) → final grade = 'X'
        3. For Priority 2+, skip X subjects and use alternatives if available
        4. If not enough subjects can be selected due to X absences → final grade = 'X'

        Returns: (total_score, subjects_count, special_grade)
        special_grade is 'X', 'Y', or None if normal calculation
        """
        # Check for Y (irregularity) in ANY subject
        for subject_id, grade in subject_grades.items():
            if grade == 'Y':
                return (0, 0, 'Y')

        # Use cached criteria if provided
        if criteria_cache is not None:
            criteria_data = criteria_cache
        else:
            from apps.academics.models import GradingCriteria
            criteria_list = GradingCriteria.objects.filter(
                grading_preset=grading_preset
            ).prefetch_related('considered_subjects__subject').order_by('priority')

            if not criteria_list.exists():
                # No criteria - any X means automatic X
                for subject_id, grade in subject_grades.items():
                    if grade == 'X':
                        return (0, 0, 'X')
                total = sum(student_subject_scores.values())
                count = len(student_subject_scores)
                return (total, count, None)

            criteria_data = []
            for criteria in criteria_list:
                subject_ids = [cs.subject.id for cs in criteria.considered_subjects.all()]
                criteria_data.append({
                    'priority': criteria.priority,
                    'best_pick': criteria.best_pick,
                    'subject_ids': subject_ids
                })

        if not criteria_data:
            # No criteria - any X means automatic X
            for subject_id, grade in subject_grades.items():
                if grade == 'X':
                    return (0, 0, 'X')
            total = sum(student_subject_scores.values())
            count = len(student_subject_scores)
            return (total, count, None)

        # Calculate total required subjects
        total_required = sum(c['best_pick'] for c in criteria_data)

        selected_subject_ids = set()
        total_score = 0
        total_count = 0

        for criteria in criteria_data:
            priority = criteria.get('priority', 1)
            best_pick = criteria['best_pick']
            available_scores = []

            for subject_id in criteria['subject_ids']:
                if subject_id in selected_subject_ids:
                    continue

                subject_grade = subject_grades.get(subject_id, '')

                # Check for X (absent) in this priority group
                if subject_grade == 'X':
                    # Priority 1 absent = automatic X final grade
                    if priority == 1:
                        return (0, 0, 'X')
                    continue  # Skip this subject for other priorities

                if subject_id in student_subject_scores:
                    available_scores.append({
                        'subject_id': subject_id,
                        'score': student_subject_scores[subject_id]
                    })

            available_scores.sort(key=lambda x: x['score'], reverse=True)
            picks_to_make = min(best_pick, len(available_scores))

            # If we can't make enough picks for priority 1
            if picks_to_make < best_pick and priority == 1:
                return (0, 0, 'X')

            for i in range(picks_to_make):
                selected = available_scores[i]
                selected_subject_ids.add(selected['subject_id'])
                total_score += selected['score']
                total_count += 1

        # Check if enough subjects selected
        if total_count < total_required:
            return (0, 0, 'X')

        return (total_score, total_count, None)

    def _calculate_total_using_criteria_with_points(self, grading_preset, student_subject_scores, subject_points_dict, subject_grades, criteria_cache=None):
        """
        Calculate total, count, and total points using grading criteria with X/Y handling.
        Returns (total_score, subjects_count, total_points, special_grade)
        special_grade is 'X', 'Y', or None if normal calculation
        """
        # Check for Y (irregularity) in ANY subject
        for subject_id, grade in subject_grades.items():
            if grade == 'Y':
                return (0, 0, 0, 'Y')

        # Use cached criteria if provided
        if criteria_cache is not None:
            criteria_data = criteria_cache
        else:
            from apps.academics.models import GradingCriteria
            criteria_list = GradingCriteria.objects.filter(
                grading_preset=grading_preset
            ).prefetch_related('considered_subjects__subject').order_by('priority')

            if not criteria_list.exists():
                # No criteria - any X means automatic X
                for subject_id, grade in subject_grades.items():
                    if grade == 'X':
                        return (0, 0, 0, 'X')
                total = sum(student_subject_scores.values())
                count = len(student_subject_scores)
                points = sum(subject_points_dict.values())
                return (total, count, points, None)

            criteria_data = []
            for criteria in criteria_list:
                subject_ids = [cs.subject.id for cs in criteria.considered_subjects.all()]
                criteria_data.append({
                    'priority': criteria.priority,
                    'best_pick': criteria.best_pick,
                    'subject_ids': subject_ids
                })

        if not criteria_data:
            # No criteria - any X means automatic X
            for subject_id, grade in subject_grades.items():
                if grade == 'X':
                    return (0, 0, 0, 'X')
            total = sum(student_subject_scores.values())
            count = len(student_subject_scores)
            points = sum(subject_points_dict.values())
            return (total, count, points, None)

        # Calculate total required subjects
        total_required = sum(c['best_pick'] for c in criteria_data)

        selected_subject_ids = set()
        total_score = 0
        total_count = 0
        total_points = 0

        for criteria in criteria_data:
            priority = criteria.get('priority', 1)
            best_pick = criteria['best_pick']
            available_scores = []

            for subject_id in criteria['subject_ids']:
                if subject_id in selected_subject_ids:
                    continue

                subject_grade = subject_grades.get(subject_id, '')

                # Check for X (absent) in this priority group
                if subject_grade == 'X':
                    # Priority 1 absent = automatic X final grade
                    if priority == 1:
                        return (0, 0, 0, 'X')
                    continue  # Skip this subject for other priorities

                if subject_id in student_subject_scores:
                    available_scores.append({
                        'subject_id': subject_id,
                        'score': student_subject_scores[subject_id],
                        'points': subject_points_dict.get(subject_id, 0)
                    })

            available_scores.sort(key=lambda x: x['score'], reverse=True)
            picks_to_make = min(best_pick, len(available_scores))

            # If we can't make enough picks for priority 1
            if picks_to_make < best_pick and priority == 1:
                return (0, 0, 0, 'X')

            for i in range(picks_to_make):
                selected = available_scores[i]
                selected_subject_ids.add(selected['subject_id'])
                total_score += selected['score']
                total_points += selected['points']
                total_count += 1

        # Check if enough subjects selected
        if total_count < total_required:
            return (0, 0, 0, 'X')

        return (total_score, total_count, total_points, None)

    def get(self, request, assessment_id, student_id):
        """Get student's complete assessment report data."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.select_related(
                'academic_year',
                'term',
                'curriculum_level',
                'assessment_type',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get student
            from apps.students.models import Student
            student = Student.objects.select_related(
                'branch',
                'current_class'
            ).get(
                id=student_id,
                branch=branch
            )

            # Get student's enrollment in this assessment
            try:
                enrollment = AssessmentStudent.objects.get(
                    assessment=assessment,
                    student=student
                )
            except AssessmentStudent.DoesNotExist:
                return Response({
                    'error': 'Student not enrolled in this assessment'
                }, status=status.HTTP_404_NOT_FOUND)

            # Get branch information
            branch_data = {
                'id': branch.id,
                'name': branch.name,
                'address': branch.address or '',
                'phone': branch.phone or '',
                'email': branch.email or '',
                'logo_url': branch.logo.url if hasattr(branch, 'logo') and branch.logo else None,
                'currency': branch.currency if hasattr(branch, 'currency') else 'KES',
            }

            # Get classroom name (Class.name already contains: year + curriculum_code + level + stream)
            classroom_name = ''
            if student.current_class:
                classroom_name = student.current_class.name

            # Get fee balance
            fee_balance = 0
            if hasattr(student, 'fee_balance'):
                fee_balance = float(student.fee_balance) if student.fee_balance else 0

            # Calculate current performance
            # Get all results for this student in this assessment
            results = AssessmentResult.objects.filter(
                assessment_student=enrollment
            ).select_related('assessment_paper', 'assessment_paper__subject')

            # Get all papers for this assessment to calculate max scores per subject
            all_papers = AssessmentPaper.objects.filter(
                assessment=assessment
            ).select_related('subject')

            # Calculate max score per subject
            subject_max_scores = {}
            for paper in all_papers:
                subject_id = paper.subject.id
                if subject_id not in subject_max_scores:
                    subject_max_scores[subject_id] = 0
                subject_max_scores[subject_id] += paper.max_score

            # Group by subject and calculate raw totals for percentage calculation
            # Also track X/Y status per subject
            subject_scores = {}
            for result in results:
                subject_id = result.assessment_paper.subject.id
                if subject_id not in subject_scores:
                    subject_scores[subject_id] = {
                        'raw_total': 0,
                        'paper_count': 0,
                        'grades': [],
                        'has_retake': False,
                        'has_absent': False,
                        'has_irregularity': False
                    }

                if result.status in ['present', 'retake'] and result.score is not None:
                    subject_scores[subject_id]['raw_total'] += float(result.score)
                    subject_scores[subject_id]['paper_count'] += 1
                if result.status == 'retake':
                    subject_scores[subject_id]['has_retake'] = True
                if result.status == 'absent':
                    subject_scores[subject_id]['has_absent'] = True
                if result.status == 'irregularity':
                    subject_scores[subject_id]['has_irregularity'] = True
                if result.grade and result.grade != '-':
                    subject_scores[subject_id]['grades'].append(result.grade)

            # OPTIMIZATION: Pre-load Grade model entries for points lookup
            from apps.academics.models import Grade, GradingCriteria
            grade_points_map = {}  # {abbreviation: points}
            if assessment.grading_preset and assessment.grading_preset.curriculum:
                grades = Grade.objects.filter(curriculum=assessment.grading_preset.curriculum)
                for g in grades:
                    grade_points_map[g.abbreviation] = g.points

            # OPTIMIZATION: Pre-load grading criteria once (including priority for X/Y handling)
            criteria_cache = []
            if assessment.grading_preset:
                criteria_list = GradingCriteria.objects.filter(
                    grading_preset=assessment.grading_preset
                ).prefetch_related('considered_subjects__subject').order_by('priority')
                for criteria in criteria_list:
                    subject_ids = [cs.subject.id for cs in criteria.considered_subjects.all()]
                    criteria_cache.append({
                        'priority': criteria.priority,  # Include priority for X/Y handling
                        'best_pick': criteria.best_pick,
                        'subject_ids': subject_ids
                    })

            # OPTIMIZATION: Pre-load all OverallGrading entries once
            overall_gradings = []
            if assessment.grading_preset:
                overall_gradings = list(OverallGrading.objects.filter(
                    grading_preset=assessment.grading_preset
                ).order_by('min_score'))

            def get_grade_from_score(score):
                """Get grade from pre-loaded OverallGrading entries."""
                for og in overall_gradings:
                    if og.min_score <= score <= og.max_score:
                        return og.grade
                return '-'

            def get_overall_grading_entry(score):
                """Get full OverallGrading entry from pre-loaded data."""
                for og in overall_gradings:
                    if og.min_score <= score <= og.max_score:
                        return og
                return None

            # Calculate percentage scores for each subject and get points from Grade model
            # Also track subject grades for X/Y handling
            subject_percentage_scores = {}  # {subject_id: percentage}
            subject_points_dict = {}  # {subject_id: points}
            subject_grades_dict = {}  # {subject_id: grade} for X/Y checking

            for subject_id, subject_data in subject_scores.items():
                max_score = subject_max_scores.get(subject_id, 0)

                # Check for X (absent) or Y (irregularity) status first
                if subject_data['has_irregularity']:
                    subject_grades_dict[subject_id] = 'Y'
                    # Don't add to percentage scores (excluded from calculation)
                elif subject_data['has_absent']:
                    subject_grades_dict[subject_id] = 'X'
                    # Don't add to percentage scores (excluded from calculation)
                elif subject_data['paper_count'] > 0:
                    if max_score > 0:
                        percentage = round((subject_data['raw_total'] / max_score) * 100)
                    else:
                        percentage = 0
                    subject_percentage_scores[subject_id] = percentage

                    # Get points from cached Grade model data
                    subject_grade = subject_data['grades'][0] if subject_data['grades'] else '-'
                    subject_grades_dict[subject_id] = subject_grade
                    subject_points = grade_points_map.get(subject_grade, 0) if subject_grade != '-' else 0
                    subject_points_dict[subject_id] = subject_points

            # Use grading criteria to calculate total, mean, and mean_points with X/Y handling
            total_score, considered_count, total_points, special_grade = self._calculate_total_using_criteria_with_points(
                assessment.grading_preset,
                subject_percentage_scores,
                subject_points_dict,
                subject_grades_dict,
                criteria_cache=criteria_cache
            )

            # Determine final mean grade
            if special_grade:
                # X or Y grade determined by criteria rules
                mean_grade = special_grade
                mean_score = 0
                mean_points = 0
                total_score = 0
                overall_grading_entry = None
            else:
                mean_score = total_score / considered_count if considered_count > 0 else 0
                mean_points = total_points / considered_count if considered_count > 0 else 0
                # Determine mean grade using cached OverallGrading
                mean_grade = get_grade_from_score(mean_score) if mean_score > 0 else '-'
                overall_grading_entry = get_overall_grading_entry(mean_score) if mean_score > 0 else None

            # Calculate class position (within student's classroom/stream) and overall position (all streams in level)
            # OPTIMIZATION: Get all students and their results in bulk
            all_enrollments = list(AssessmentStudent.objects.filter(
                assessment=assessment
            ).select_related('student', 'classroom'))

            # Prefetch ALL results for ALL students in this assessment at once
            enrollment_ids = [e.id for e in all_enrollments]
            all_results = AssessmentResult.objects.filter(
                assessment_student_id__in=enrollment_ids
            ).select_related('assessment_paper__subject')

            # Build index of results by enrollment_id
            results_by_enrollment = {}
            for result in all_results:
                enroll_id = result.assessment_student_id
                if enroll_id not in results_by_enrollment:
                    results_by_enrollment[enroll_id] = []
                results_by_enrollment[enroll_id].append(result)

            # Calculate mean scores for all students using same logic with X/Y handling
            student_scores_list = []
            for enroll in all_enrollments:
                # Get results from prefetched data
                enroll_results = results_by_enrollment.get(enroll.id, [])

                # Group by subject and calculate raw totals, tracking X/Y status
                enroll_subject_data = {}
                for res in enroll_results:
                    subj_id = res.assessment_paper.subject.id
                    if subj_id not in enroll_subject_data:
                        enroll_subject_data[subj_id] = {
                            'raw_total': 0,
                            'paper_count': 0,
                            'has_absent': False,
                            'has_irregularity': False
                        }
                    if res.score is not None and res.status in ['present', 'retake']:
                        enroll_subject_data[subj_id]['raw_total'] += float(res.score)
                        enroll_subject_data[subj_id]['paper_count'] += 1
                    if res.status == 'absent':
                        enroll_subject_data[subj_id]['has_absent'] = True
                    if res.status == 'irregularity':
                        enroll_subject_data[subj_id]['has_irregularity'] = True

                # Convert to percentages and track X/Y grades
                enroll_subject_percentages = {}
                enroll_subject_grades = {}
                for subj_id, subj_data in enroll_subject_data.items():
                    if subj_data['has_irregularity']:
                        enroll_subject_grades[subj_id] = 'Y'
                    elif subj_data['has_absent']:
                        enroll_subject_grades[subj_id] = 'X'
                    elif subj_data['paper_count'] > 0:
                        max_score = subject_max_scores.get(subj_id, 0)
                        if max_score > 0:
                            enroll_subject_percentages[subj_id] = round((subj_data['raw_total'] / max_score) * 100)
                        else:
                            enroll_subject_percentages[subj_id] = 0
                        enroll_subject_grades[subj_id] = ''  # Normal grade

                # Use grading criteria to get total with X/Y handling
                enroll_total, enroll_count, enroll_special_grade = self._calculate_total_using_criteria_with_xy(
                    assessment.grading_preset,
                    enroll_subject_percentages,
                    enroll_subject_grades,
                    criteria_cache=criteria_cache
                )

                if enroll_special_grade:
                    enroll_mean = 0
                    enroll_mean_grade = enroll_special_grade
                else:
                    enroll_mean = enroll_total / enroll_count if enroll_count > 0 else 0
                    enroll_mean_grade = get_grade_from_score(enroll_mean) if enroll_mean > 0 else '-'

                student_scores_list.append({
                    'student_id': enroll.student.id,
                    'classroom_id': enroll.classroom.id if enroll.classroom else None,
                    'mean_score': enroll_mean,
                    'mean_grade': enroll_mean_grade
                })

            # Find current student's classroom
            current_classroom_id = enrollment.classroom.id if enrollment.classroom else None

            # Check if current student has X, Y, or XY grade (absent/irregular) - should not have position
            current_student_is_xy = mean_grade in ['X', 'Y', 'XY']

            if current_student_is_xy:
                # X/Y/XY students don't get ranked
                overall_position = '-'
                class_position = '-'
            else:
                # Filter out X, Y, XY students from ranking
                rankable_students = [s for s in student_scores_list if s['mean_grade'] not in ['X', 'Y', 'XY']]

                # Sort by mean score descending (highest first)
                rankable_students.sort(key=lambda x: x['mean_score'], reverse=True)

                # Calculate overall position (all students in level, excluding X/Y/XY)
                overall_rank = 1
                overall_total = len(rankable_students)
                for idx, s in enumerate(rankable_students):
                    if s['student_id'] == student.id:
                        overall_rank = idx + 1
                        break
                overall_position = f"{overall_rank}/{overall_total}"

                # Calculate class position (students in same classroom only, excluding X/Y/XY)
                class_students = [s for s in rankable_students if s['classroom_id'] == current_classroom_id]
                class_rank = 1
                class_total = len(class_students)
                for idx, s in enumerate(class_students):
                    if s['student_id'] == student.id:
                        class_rank = idx + 1
                        break
                class_position = f"{class_rank}/{class_total}"

            # Build current assessment name
            current_assessment_name = f"{assessment.academic_year.name} {assessment.curriculum_level.name} {assessment.term.name} {'Combined' if assessment.is_combined else (assessment.assessment_type.name if assessment.assessment_type else '')}"

            current_performance = {
                'assessment_name': current_assessment_name,
                'total_score': round(total_score),  # Whole number
                'mean_score': round(mean_score),  # Whole number
                'mean_points': round(mean_points, 2),  # Points from Grade model
                'mean_grade': mean_grade,
                'class_position': class_position,
                'overall_position': overall_position,
            }

            # Get previous assessment performance
            # Find the most recent assessment before this one for the same student, level, and academic year
            previous_performance = None
            previous_enrollment = AssessmentStudent.objects.filter(
                student=student,
                assessment__academic_year=assessment.academic_year,
                assessment__curriculum_level=assessment.curriculum_level,
                assessment__created_at__lt=assessment.created_at
            ).select_related(
                'assessment', 'assessment__academic_year', 'assessment__term',
                'assessment__curriculum_level', 'assessment__assessment_type'
            ).order_by('-assessment__created_at').first()

            if previous_enrollment:
                prev_assessment = previous_enrollment.assessment

                # Calculate previous performance
                prev_results = AssessmentResult.objects.filter(
                    assessment_student=previous_enrollment,
                    status__in=['present', 'retake']
                ).select_related('assessment_paper', 'assessment_paper__subject')

                prev_subject_scores = {}
                for res in prev_results:
                    if res.score:
                        subj_id = res.assessment_paper.subject.id
                        if subj_id not in prev_subject_scores:
                            prev_subject_scores[subj_id] = {'scores': [], 'points': [], 'grades': []}
                        prev_subject_scores[subj_id]['scores'].append(float(res.score))
                        if res.points:
                            prev_subject_scores[subj_id]['points'].append(float(res.points))
                        if res.grade and res.grade != '-':
                            prev_subject_scores[subj_id]['grades'].append(res.grade)

                prev_total = 0
                prev_points = 0
                prev_subject_count = 0
                for subj_data in prev_subject_scores.values():
                    if subj_data['scores']:
                        avg_score = sum(subj_data['scores']) / len(subj_data['scores'])
                        prev_total += avg_score
                        prev_subject_count += 1
                        if subj_data['points']:
                            avg_points = sum(subj_data['points']) / len(subj_data['points'])
                            prev_points += avg_points

                prev_mean_score = prev_total / prev_subject_count if prev_subject_count > 0 else 0
                prev_mean_points = prev_points / prev_subject_count if prev_subject_count > 0 else 0

                # Determine previous mean grade
                prev_mean_grade = '-'
                if prev_assessment.grading_preset:
                    prev_overall_grading = OverallGrading.objects.filter(
                        grading_preset=prev_assessment.grading_preset,
                        min_score__lte=prev_mean_score,
                        max_score__gte=prev_mean_score
                    ).first()
                    if prev_overall_grading:
                        prev_mean_grade = prev_overall_grading.grade

                # Build previous assessment name
                prev_assessment_name = f"{prev_assessment.academic_year.name} {prev_assessment.curriculum_level.name} {prev_assessment.term.name} {'Combined' if prev_assessment.is_combined else (prev_assessment.assessment_type.name if prev_assessment.assessment_type else '')}"

                # Calculate positions for previous assessment
                prev_all_enrollments = AssessmentStudent.objects.filter(
                    assessment=prev_assessment
                ).select_related('student', 'classroom')

                prev_student_scores = []
                for prev_enroll in prev_all_enrollments:
                    prev_enroll_results = AssessmentResult.objects.filter(
                        assessment_student=prev_enroll,
                        status__in=['present', 'retake']
                    ).select_related('assessment_paper__subject')

                    prev_enroll_subject_scores = {}
                    for res in prev_enroll_results:
                        if res.score:
                            subj_id = res.assessment_paper.subject.id
                            if subj_id not in prev_enroll_subject_scores:
                                prev_enroll_subject_scores[subj_id] = []
                            prev_enroll_subject_scores[subj_id].append(float(res.score))

                    prev_enroll_total = 0
                    for scores_list in prev_enroll_subject_scores.values():
                        if scores_list:
                            prev_enroll_total += sum(scores_list) / len(scores_list)

                    prev_student_scores.append({
                        'student_id': prev_enroll.student.id,
                        'classroom_id': prev_enroll.classroom.id if prev_enroll.classroom else None,
                        'total_score': prev_enroll_total
                    })

                prev_student_scores.sort(key=lambda x: x['total_score'], reverse=True)

                # Get student's classroom in previous assessment
                prev_classroom_id = previous_enrollment.classroom.id if previous_enrollment.classroom else None

                # Calculate previous overall position
                prev_overall_rank = 1
                prev_overall_total = len(prev_student_scores)
                for idx, s in enumerate(prev_student_scores):
                    if s['student_id'] == student.id:
                        prev_overall_rank = idx + 1
                        break
                prev_overall_position = f"{prev_overall_rank}/{prev_overall_total}"

                # Calculate previous class position
                prev_class_students = [s for s in prev_student_scores if s['classroom_id'] == prev_classroom_id]
                prev_class_rank = 1
                prev_class_total = len(prev_class_students)
                for idx, s in enumerate(prev_class_students):
                    if s['student_id'] == student.id:
                        prev_class_rank = idx + 1
                        break
                prev_class_position = f"{prev_class_rank}/{prev_class_total}"

                previous_performance = {
                    'assessment_name': prev_assessment_name,
                    'total_score': round(prev_total, 2),
                    'mean_score': round(prev_mean_score, 2),
                    'mean_points': round(prev_mean_points, 2),
                    'mean_grade': prev_mean_grade,
                    'class_position': prev_class_position,
                    'overall_position': prev_overall_position,
                }

            # OPTIMIZATION: Pre-load all subjects at once
            from apps.academics.models import Subject, SubjectGrading
            subject_ids_in_scores = list(subject_scores.keys())
            subjects_map = {s.id: s for s in Subject.objects.filter(id__in=subject_ids_in_scores)}

            # OPTIMIZATION: Pre-load all subject gradings at once
            subject_gradings_map = {}  # {(subject_id, grade): remarks}
            if assessment.grading_preset:
                subject_gradings = SubjectGrading.objects.filter(
                    grading_preset=assessment.grading_preset,
                    subject_id__in=subject_ids_in_scores
                )
                for sg in subject_gradings:
                    subject_gradings_map[(sg.subject_id, sg.grade)] = sg.remarks

            # OPTIMIZATION: Pre-load all staff assignments at once
            from apps.employees.models import StaffSubject
            staff_assignments_map = {}  # {subject_id: initials}
            if student.current_class:
                staff_assignments = StaffSubject.objects.filter(
                    subject_id__in=subject_ids_in_scores,
                    classroom=student.current_class,
                    academic_year=assessment.academic_year
                ).select_related('employee')
                for sa in staff_assignments:
                    if sa.employee:
                        first_initial = sa.employee.first_name[0].upper() if sa.employee.first_name else ''
                        last_initial = sa.employee.last_name[0].upper() if sa.employee.last_name else ''
                        staff_assignments_map[sa.subject_id] = f"{first_initial}{last_initial}"

            # OPTIMIZATION: Build papers by subject from all_papers we already have
            papers_by_subject = {}
            for paper in all_papers:
                subj_id = paper.subject.id
                if subj_id not in papers_by_subject:
                    papers_by_subject[subj_id] = []
                papers_by_subject[subj_id].append(paper)

            # OPTIMIZATION: Build results by paper for quick lookup
            results_by_paper = {}
            for result in results:
                results_by_paper[result.assessment_paper_id] = result

            # OPTIMIZATION: Pre-calculate subject scores for all students using prefetched data
            # This computes {subject_id: [{student_id, percentage}, ...]}
            subject_all_scores = {}  # {subject_id: list of {student_id, percentage}}
            for enroll in all_enrollments:
                enroll_results = results_by_enrollment.get(enroll.id, [])
                # Group results by subject
                enroll_subject_raw = {}
                for res in enroll_results:
                    if res.score is not None:
                        subj_id = res.assessment_paper.subject.id
                        if subj_id not in enroll_subject_raw:
                            enroll_subject_raw[subj_id] = 0
                        enroll_subject_raw[subj_id] += float(res.score)

                # Add to subject_all_scores
                for subj_id, raw_total in enroll_subject_raw.items():
                    if subj_id not in subject_all_scores:
                        subject_all_scores[subj_id] = []
                    max_score = subject_max_scores.get(subj_id, 0)
                    if max_score > 0:
                        pct = round((raw_total / max_score) * 100)
                    else:
                        pct = 0
                    subject_all_scores[subj_id].append({
                        'student_id': enroll.student.id,
                        'percentage': pct
                    })

            # Sort subject scores and build ranking lookup
            subject_rankings = {}  # {subject_id: {student_id: position_string}}
            for subj_id, scores_list in subject_all_scores.items():
                scores_list.sort(key=lambda x: x['percentage'], reverse=True)
                total_students = len(scores_list)
                subject_rankings[subj_id] = {}
                for idx, s in enumerate(scores_list):
                    subject_rankings[subj_id][s['student_id']] = f"{idx + 1}/{total_students}"

            # Build subject results
            subject_results = []
            for subject_id, subject_data in subject_scores.items():
                subject = subjects_map.get(subject_id)
                if not subject:
                    continue

                # Get papers for this subject from pre-loaded data
                papers_data = []
                subject_papers = papers_by_subject.get(subject_id, [])
                # Sort by paper_number
                subject_papers.sort(key=lambda p: p.paper_number or 0)

                for paper in subject_papers:
                    paper_result = results_by_paper.get(paper.id)
                    if paper_result and paper_result.status in ['present', 'retake']:
                        papers_data.append({
                            'paper_code': paper.abbreviation,
                            'score': float(paper_result.score) if paper_result.score else 0,
                            'max_score': paper.max_score,
                        })

                # Calculate subject percentage score and get grade
                subject_percentage = subject_percentage_scores.get(subject_id, 0)
                subject_grade = subject_data['grades'][0] if subject_data['grades'] else '-'

                # Get points from cached Grade model data
                subject_points = grade_points_map.get(subject_grade, 0) if subject_grade != '-' else 0

                # Get position from pre-calculated rankings
                subject_position = subject_rankings.get(subject_id, {}).get(student.id, "1/1")

                # Get remarks from pre-loaded subject gradings
                subject_remarks = subject_gradings_map.get((subject_id, subject_grade), '')

                # Get teacher initials from pre-loaded staff assignments
                teacher_initials = staff_assignments_map.get(subject_id, "")

                subject_results.append({
                    'subject_code': subject.code,
                    'subject_name': subject.name,
                    'papers': papers_data,
                    'total_score': subject_percentage,  # Percentage score (whole number)
                    'grade': subject_grade,
                    'points': subject_points,  # Integer points from Grade model
                    'position': subject_position,
                    'remarks': subject_remarks,
                    'teacher_initials': teacher_initials,
                    'is_retake': subject_data.get('has_retake', False),  # Track if any paper was retake
                })

            # Sort subject results by subject code
            subject_results.sort(key=lambda x: x['subject_code'] or '')

            # Generate results overview - flat list of all assessments in chronological order
            # Each assessment will have: level_abbr, assessment_abbr, total, mean_grade, position
            results_overview = []

            # Get all assessments the student has been enrolled in, ordered chronologically
            import re
            student_enrollments = list(AssessmentStudent.objects.filter(
                student=student
            ).select_related(
                'assessment', 'assessment__curriculum_level', 'assessment__term',
                'assessment__assessment_type', 'assessment__academic_year',
                'assessment__grading_preset', 'classroom'
            ).order_by(
                'assessment__curriculum_level__level_number',
                'assessment__academic_year__start_date',
                'assessment__term__term_number',
                'assessment__created_at'
            ))

            if student_enrollments:
                # OPTIMIZATION: Get all assessment IDs and enrollment IDs
                overview_assessment_ids = [e.assessment_id for e in student_enrollments]
                overview_enrollment_ids = [e.id for e in student_enrollments]

                # OPTIMIZATION: Prefetch all results for this student's enrollments
                overview_student_results = AssessmentResult.objects.filter(
                    assessment_student_id__in=overview_enrollment_ids,
                    status__in=['present', 'retake']
                ).select_related('assessment_paper', 'assessment_paper__subject')

                overview_results_by_enrollment = {}
                for res in overview_student_results:
                    eid = res.assessment_student_id
                    if eid not in overview_results_by_enrollment:
                        overview_results_by_enrollment[eid] = []
                    overview_results_by_enrollment[eid].append(res)

                # OPTIMIZATION: Prefetch all papers for all assessments
                overview_papers = AssessmentPaper.objects.filter(
                    assessment_id__in=overview_assessment_ids
                ).select_related('subject')

                overview_papers_by_assessment = {}
                for paper in overview_papers:
                    aid = paper.assessment_id
                    if aid not in overview_papers_by_assessment:
                        overview_papers_by_assessment[aid] = []
                    overview_papers_by_assessment[aid].append(paper)

                # OPTIMIZATION: Prefetch all enrollments for all assessments
                overview_all_enrollments = AssessmentStudent.objects.filter(
                    assessment_id__in=overview_assessment_ids
                ).select_related('student')

                overview_enrollments_by_assessment = {}
                for enroll in overview_all_enrollments:
                    aid = enroll.assessment_id
                    if aid not in overview_enrollments_by_assessment:
                        overview_enrollments_by_assessment[aid] = []
                    overview_enrollments_by_assessment[aid].append(enroll)

                # OPTIMIZATION: Prefetch ALL results for ALL enrollments in these assessments
                all_overview_enrollment_ids = [e.id for e in overview_all_enrollments]
                all_overview_results = AssessmentResult.objects.filter(
                    assessment_student_id__in=all_overview_enrollment_ids,
                    status__in=['present', 'retake']
                ).select_related('assessment_paper__subject')

                all_overview_results_by_enrollment = {}
                for res in all_overview_results:
                    eid = res.assessment_student_id
                    if eid not in all_overview_results_by_enrollment:
                        all_overview_results_by_enrollment[eid] = []
                    all_overview_results_by_enrollment[eid].append(res)

                # OPTIMIZATION: Prefetch grading criteria for all grading presets
                overview_grading_preset_ids = list(set(
                    e.assessment.grading_preset_id for e in student_enrollments
                    if e.assessment.grading_preset_id
                ))

                overview_criteria_cache = {}  # {preset_id: criteria_data}
                if overview_grading_preset_ids:
                    overview_criteria = GradingCriteria.objects.filter(
                        grading_preset_id__in=overview_grading_preset_ids
                    ).prefetch_related('considered_subjects__subject').order_by('grading_preset_id', 'priority')

                    for crit in overview_criteria:
                        pid = crit.grading_preset_id
                        if pid not in overview_criteria_cache:
                            overview_criteria_cache[pid] = []
                        subject_ids = [cs.subject.id for cs in crit.considered_subjects.all()]
                        overview_criteria_cache[pid].append({
                            'priority': crit.priority,  # Include priority for X/Y handling
                            'best_pick': crit.best_pick,
                            'subject_ids': subject_ids
                        })

                # OPTIMIZATION: Prefetch all OverallGrading entries
                overview_overall_gradings = {}  # {preset_id: list of gradings}
                if overview_grading_preset_ids:
                    ogs = OverallGrading.objects.filter(
                        grading_preset_id__in=overview_grading_preset_ids
                    ).order_by('min_score')
                    for og in ogs:
                        pid = og.grading_preset_id
                        if pid not in overview_overall_gradings:
                            overview_overall_gradings[pid] = []
                        overview_overall_gradings[pid].append(og)

                def get_overview_grade(preset_id, score):
                    """Get grade from pre-loaded OverallGrading entries."""
                    gradings = overview_overall_gradings.get(preset_id, [])
                    for og in gradings:
                        if og.min_score <= score <= og.max_score:
                            return og.grade
                    return '-'

                for enrollment_item in student_enrollments:
                    assess = enrollment_item.assessment

                    # Get level abbreviation (e.g., F1, F2, G1, G2)
                    level_abbr = assess.curriculum_level.abbreviation if assess.curriculum_level.abbreviation else assess.curriculum_level.name[:2]

                    # Get assessment abbreviation (e.g., T2 END, T3 MID, T1 OPEN)
                    term_abbr = ""
                    if assess.term:
                        if assess.term.term_number:
                            term_abbr = f"T{assess.term.term_number}"
                        else:
                            match = re.search(r'(\d+)', assess.term.name)
                            if match:
                                term_abbr = f"T{match.group(1)}"
                            else:
                                term_abbr = assess.term.name[:2].upper()

                    # Get assessment type abbreviation
                    if assess.is_combined:
                        type_abbr = "COMB"
                    elif assess.assessment_type:
                        type_name = assess.assessment_type.name.upper()
                        if 'OPENER' in type_name or 'OPENING' in type_name or 'OPEN' in type_name:
                            type_abbr = "OPN"
                        elif 'MID' in type_name:
                            type_abbr = "MID"
                        elif 'END' in type_name or 'FINAL' in type_name:
                            type_abbr = "END"
                        elif 'CAT' in type_name:
                            type_abbr = type_name[:4]
                        else:
                            type_abbr = type_name[:3]
                    else:
                        type_abbr = "EXM"

                    assessment_abbr = f"{term_abbr} {type_abbr}"

                    # Get performance for this assessment from prefetched data
                    assess_results = overview_results_by_enrollment.get(enrollment_item.id, [])

                    # Calculate subject max scores from prefetched papers
                    assess_papers = overview_papers_by_assessment.get(assess.id, [])
                    assess_subject_max_scores = {}
                    for paper in assess_papers:
                        subj_id = paper.subject.id
                        if subj_id not in assess_subject_max_scores:
                            assess_subject_max_scores[subj_id] = 0
                        assess_subject_max_scores[subj_id] += paper.max_score

                    # Calculate raw totals per subject and track X/Y status
                    assess_subject_data = {}
                    for res in assess_results:
                        subj_id = res.assessment_paper.subject.id
                        if subj_id not in assess_subject_data:
                            assess_subject_data[subj_id] = {
                                'raw_total': 0,
                                'paper_count': 0,
                                'has_absent': False,
                                'has_irregularity': False
                            }
                        if res.score is not None and res.status in ['present', 'retake']:
                            assess_subject_data[subj_id]['raw_total'] += float(res.score)
                            assess_subject_data[subj_id]['paper_count'] += 1
                        if res.status == 'absent':
                            assess_subject_data[subj_id]['has_absent'] = True
                        if res.status == 'irregularity':
                            assess_subject_data[subj_id]['has_irregularity'] = True

                    # Calculate percentage scores for each subject and track X/Y grades
                    assess_subject_percentage_scores = {}
                    assess_subject_grades = {}
                    for subj_id, subj_data in assess_subject_data.items():
                        if subj_data['has_irregularity']:
                            assess_subject_grades[subj_id] = 'Y'
                        elif subj_data['has_absent']:
                            assess_subject_grades[subj_id] = 'X'
                        elif subj_data['paper_count'] > 0:
                            max_score = assess_subject_max_scores.get(subj_id, 0)
                            if max_score > 0:
                                percentage = round((subj_data['raw_total'] / max_score) * 100)
                            else:
                                percentage = 0
                            assess_subject_percentage_scores[subj_id] = percentage
                            assess_subject_grades[subj_id] = ''

                    # Use grading criteria to calculate total and count with X/Y handling
                    assess_criteria = overview_criteria_cache.get(assess.grading_preset_id, [])
                    assess_total, assess_subject_count, assess_special_grade = self._calculate_total_using_criteria_with_xy(
                        assess.grading_preset,
                        assess_subject_percentage_scores,
                        assess_subject_grades,
                        criteria_cache=assess_criteria
                    )

                    # Determine mean grade
                    if assess_special_grade:
                        assess_mean_grade = assess_special_grade
                        assess_mean_score = 0
                        assess_total = 0
                    else:
                        assess_mean_score = assess_total / assess_subject_count if assess_subject_count > 0 else 0
                        assess_mean_grade = get_overview_grade(assess.grading_preset_id, assess_mean_score) if assess_mean_score > 0 else '-'

                    # Calculate position using prefetched enrollments and results
                    assess_all_enrollments = overview_enrollments_by_assessment.get(assess.id, [])

                    assess_student_scores = []
                    for enroll in assess_all_enrollments:
                        enroll_results = all_overview_results_by_enrollment.get(enroll.id, [])

                        # Calculate raw totals per subject for this enrollment with X/Y tracking
                        enroll_subject_data = {}
                        for res in enroll_results:
                            subj_id = res.assessment_paper.subject.id
                            if subj_id not in enroll_subject_data:
                                enroll_subject_data[subj_id] = {
                                    'raw_total': 0,
                                    'paper_count': 0,
                                    'has_absent': False,
                                    'has_irregularity': False
                                }
                            if res.score is not None and res.status in ['present', 'retake']:
                                enroll_subject_data[subj_id]['raw_total'] += float(res.score)
                                enroll_subject_data[subj_id]['paper_count'] += 1
                            if res.status == 'absent':
                                enroll_subject_data[subj_id]['has_absent'] = True
                            if res.status == 'irregularity':
                                enroll_subject_data[subj_id]['has_irregularity'] = True

                        # Calculate percentage scores and track X/Y grades
                        enroll_subject_percentage_scores = {}
                        enroll_subject_grades = {}
                        for subj_id, subj_data in enroll_subject_data.items():
                            if subj_data['has_irregularity']:
                                enroll_subject_grades[subj_id] = 'Y'
                            elif subj_data['has_absent']:
                                enroll_subject_grades[subj_id] = 'X'
                            elif subj_data['paper_count'] > 0:
                                max_score = assess_subject_max_scores.get(subj_id, 0)
                                if max_score > 0:
                                    percentage = round((subj_data['raw_total'] / max_score) * 100)
                                else:
                                    percentage = 0
                                enroll_subject_percentage_scores[subj_id] = percentage
                                enroll_subject_grades[subj_id] = ''

                        # Use grading criteria with X/Y handling
                        enroll_total, enroll_count, enroll_special_grade = self._calculate_total_using_criteria_with_xy(
                            assess.grading_preset,
                            enroll_subject_percentage_scores,
                            enroll_subject_grades,
                            criteria_cache=assess_criteria
                        )

                        # Determine mean grade for ranking exclusion
                        if enroll_special_grade:
                            enroll_mean_grade = enroll_special_grade
                        else:
                            enroll_mean = enroll_total / enroll_count if enroll_count > 0 else 0
                            enroll_mean_grade = get_overview_grade(assess.grading_preset_id, enroll_mean) if enroll_mean > 0 else '-'

                        assess_student_scores.append({
                            'student_id': enroll.student.id,
                            'total_score': enroll_total,
                            'mean_grade': enroll_mean_grade
                        })

                    # Filter out X/Y/XY students from ranking
                    rankable_scores = [s for s in assess_student_scores if s['mean_grade'] not in ['X', 'Y', 'XY']]
                    rankable_scores.sort(key=lambda x: x['total_score'], reverse=True)

                    # Find position (or '-' if current student has X/Y/XY)
                    if assess_mean_grade in ['X', 'Y', 'XY']:
                        assess_rank = '-'
                        assess_total_students = len(rankable_scores)
                    else:
                        assess_rank = 1
                        assess_total_students = len(rankable_scores)
                        for idx, s in enumerate(rankable_scores):
                            if s['student_id'] == student.id:
                                assess_rank = idx + 1
                                break

                    results_overview.append({
                        'level_abbr': level_abbr,
                        'assessment_abbr': assessment_abbr,
                        'total': round(assess_total),
                        'mean_grade': assess_mean_grade,
                        'position': assess_rank,
                        'total_students': assess_total_students,
                    })

            # Keep level_overviews for backward compatibility but also add results_overview
            level_overviews = []
            level_dict = {}
            for item in results_overview:
                level_name = item['level_abbr']
                if level_name not in level_dict:
                    level_dict[level_name] = []
                level_dict[level_name].append({
                    'assessment_name': item['assessment_abbr'],
                    'total': item['total'],
                    'mean_grade': item['mean_grade'],
                    'position': f"{item['position']}/{item['total_students']}",
                })
            for level_name, assessments in level_dict.items():
                level_overviews.append({
                    'level_name': level_name,
                    'assessments': assessments
                })

            # Get class teacher and head teacher remarks from OverallGrading
            class_teacher_remarks = ''
            principal_remarks = ''

            if overall_grading_entry:
                # Use the remarks from OverallGrading entry that matches the mean score
                class_teacher_remarks = overall_grading_entry.class_teacher_remarks or ''
                principal_remarks = overall_grading_entry.head_teacher_remarks or ''

            # Fallback to generic remarks if OverallGrading doesn't have remarks
            if not class_teacher_remarks or not principal_remarks:
                def generate_fallback_remarks(mean_points):
                    """Generate fallback remarks based on performance."""
                    if mean_points >= 10:
                        category = 'excellent'
                    elif mean_points >= 7:
                        category = 'good'
                    elif mean_points >= 5:
                        category = 'fair'
                    else:
                        category = 'poor'

                    teacher_remarks = {
                        'excellent': "Excellent work! Keep up the outstanding performance.",
                        'good': "Good performance. Keep working hard to maintain and improve.",
                        'fair': "Fair performance. You can do better with more effort and focus.",
                        'poor': "More effort needed. Please work harder to improve your grades."
                    }
                    principal_remarks_dict = {
                        'excellent': "Congratulations on your excellent performance. Continue excelling!",
                        'good': "Well done. Keep up the good work and aim even higher.",
                        'fair': "You have potential. Focus more on your studies to improve.",
                        'poor': "You need to work much harder. Seek help from teachers when needed."
                    }
                    return teacher_remarks.get(category, ''), principal_remarks_dict.get(category, '')

                fallback_teacher, fallback_principal = generate_fallback_remarks(current_performance['mean_points'])
                if not class_teacher_remarks:
                    class_teacher_remarks = fallback_teacher
                if not principal_remarks:
                    principal_remarks = fallback_principal

            return Response({
                'assessment': {
                    'id': assessment.id,
                    'academic_year_name': assessment.academic_year.name,
                    'term_name': assessment.term.name,
                    'level_name': assessment.curriculum_level.name,
                    'assessment_type_name': assessment.assessment_type.name if assessment.assessment_type else '',
                    'is_combined': assessment.is_combined,
                    'show_ranking': assessment.show_ranking,
                    'hide_parent_remarks': assessment.hide_parent_remarks,
                    'hide_paper_results': assessment.hide_paper_results,
                    'hide_previous_assessment': assessment.hide_previous_assessment,
                },
                'student': {
                    'id': student.id,
                    'first_name': student.first_name,
                    'last_name': student.last_name,
                    'full_name': f"{student.first_name} {student.last_name}",
                    'admission_number': student.admission_number,
                    'profile_picture': student.profile_picture if student.profile_picture else None,
                    'classroom_name': classroom_name,
                    'fee_balance': fee_balance,
                },
                'branch': branch_data,
                'current_performance': current_performance,
                'previous_performance': previous_performance,
                'subject_results': subject_results,
                'level_overviews': level_overviews,
                'results_overview': results_overview,
                'class_teacher_remarks': class_teacher_remarks,
                'principal_remarks': principal_remarks,
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error fetching student report: {e}", exc_info=True)
            return Response({
                'error': 'Failed to fetch student report'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class StudentAssessmentReportPDFView(APIView):
    """Generate and download PDF assessment report for a specific student using Playwright."""
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id, student_id):
        """Generate pixel-perfect PDF report by capturing the frontend page."""
        from apps.academics.pdf_utils import generate_pdf_from_url
        from django.conf import settings

        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Verify assessment exists and belongs to branch
            assessment = Assessment.objects.select_related(
                'academic_year',
                'term',
                'curriculum_level',
                'assessment_type',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Verify student exists and belongs to branch
            from apps.students.models import Student
            student = Student.objects.select_related(
                'branch',
                'current_class'
            ).get(
                id=student_id,
                branch=branch
            )

            # Verify student is enrolled in this assessment
            try:
                AssessmentStudent.objects.get(
                    assessment=assessment,
                    student=student
                )
            except AssessmentStudent.DoesNotExist:
                return Response({
                    'error': 'Student not enrolled in this assessment'
                }, status=status.HTTP_404_NOT_FOUND)

            # Get auth token from request
            auth_token = None
            auth_header = request.META.get('HTTP_AUTHORIZATION', '')
            if auth_header.startswith('Token '):
                auth_token = auth_header[6:]

            # Get tenant from request
            tenant = request.META.get('HTTP_X_TENANT', '')

            # Get branch ID
            branch_id = str(branch.id) if branch else None

            # Construct the frontend URL for the report page
            # Use the frontend URL from settings or construct from tenant
            frontend_base_url = getattr(settings, 'FRONTEND_URL', None)
            if not frontend_base_url:
                # Construct from tenant
                if tenant:
                    frontend_base_url = f"http://{tenant}.localhost:3000"
                else:
                    frontend_base_url = "http://localhost:3000"

            report_url = f"{frontend_base_url}/school/academics/assessments/{assessment_id}/students/{student_id}"

            # Generate PDF using Playwright (captures exact page rendering)
            pdf_bytes = generate_pdf_from_url(
                url=report_url,
                auth_token=auth_token,
                tenant=tenant,
                branch_id=branch_id,
                wait_for_selector='#printable-report',
                timeout=60000,  # 60 seconds timeout
            )

            # Generate filename
            safe_name = ''.join(c if c.isalnum() or c in ' _-' else '_' for c in student.first_name + '_' + student.last_name)
            filename = f"{student.admission_number}_{safe_name}_{assessment.academic_year.name}_{assessment.term.name}_{assessment.assessment_type.name if assessment.assessment_type else 'Combined'}"
            filename = filename.replace(' ', '_')

            # Return PDF response
            response = HttpResponse(pdf_bytes, content_type='application/pdf')
            response['Content-Disposition'] = f'attachment; filename="{filename}.pdf"'
            return response

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Student.DoesNotExist:
            return Response({
                'error': 'Student not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error generating student report PDF: {e}", exc_info=True)
            return Response({
                'error': f'Failed to generate PDF: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AssessmentResultsOverviewView(APIView):
    """
    Get overview of results submission for an assessment.
    Lists subjects (grouped) with classroom combinations and submission status.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get results overview showing subject-classroom combinations (grouped by subject)."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.select_related(
                'academic_year',
                'curriculum_level',
                'grading_preset__curriculum'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get all papers for this assessment, grouped by subject
            papers = AssessmentPaper.objects.filter(
                assessment=assessment
            ).select_related('subject').order_by('subject__name', 'paper_number')

            # Group papers by subject
            subjects_map = {}
            for paper in papers:
                subject_id = paper.subject.id
                if subject_id not in subjects_map:
                    subjects_map[subject_id] = {
                        'subject': paper.subject,
                        'papers': [],
                        'total_max_score': 0,
                    }
                subjects_map[subject_id]['papers'].append(paper)
                subjects_map[subject_id]['total_max_score'] += paper.max_score

            # Get unique classrooms from enrolled students (not from AssessmentClassroom)
            enrolled_classrooms = AssessmentStudent.objects.filter(
                assessment=assessment,
                classroom__isnull=False
            ).values_list('classroom', flat=True).distinct()

            # Use set to ensure uniqueness
            classroom_ids = list(set(enrolled_classrooms))
            classrooms = Class.objects.filter(id__in=classroom_ids)
            classrooms_map = {c.id: c for c in classrooms}

            # Debug logging
            import logging
            logger = logging.getLogger(__name__)
            logger.info(f"Assessment {assessment_id}: Found {len(classroom_ids)} unique classrooms: {classroom_ids}")
            logger.info(f"Assessment {assessment_id}: Found {len(subjects_map)} unique subjects")

            # Build subject-classroom combinations
            results_data = []

            for subject_id, subject_data in subjects_map.items():
                subject = subject_data['subject']
                subject_papers = subject_data['papers']
                total_max_score = subject_data['total_max_score']
                paper_count = len(subject_papers)

                for classroom_id in classroom_ids:
                    classroom = classrooms_map.get(classroom_id)
                    if not classroom:
                        continue

                    # Count students enrolled in this assessment for this classroom
                    enrolled_students = AssessmentStudent.objects.filter(
                        assessment=assessment,
                        classroom_id=classroom_id
                    ).count()

                    if enrolled_students == 0:
                        continue  # Skip if no students enrolled in this classroom

                    # Count submitted results across ALL papers for this subject
                    # A student is "submitted" if they have scores for ALL papers of the subject
                    # OR if they have absent/irregularity status (which counts as submitted)
                    total_paper_results = 0
                    for paper in subject_papers:
                        paper_submitted = AssessmentResult.objects.filter(
                            assessment_paper=paper,
                            assessment_student__classroom_id=classroom_id,
                            assessment_student__assessment=assessment
                        ).filter(
                            # Either has a score OR has absent/irregularity status
                            Q(score__isnull=False) | Q(status__in=['absent', 'irregularity'])
                        ).count()
                        total_paper_results += paper_submitted

                    # Expected total = students * papers
                    expected_total = enrolled_students * paper_count

                    # Calculate how many students are fully submitted (all papers)
                    # For simplicity, we'll show paper completion ratio
                    submitted_students = total_paper_results // paper_count if paper_count > 0 else 0

                    # Determine status
                    if total_paper_results == 0:
                        submission_status = 'pending'
                    elif total_paper_results < expected_total:
                        submission_status = 'partial'
                    else:
                        submission_status = 'complete'

                    results_data.append({
                        'subject_id': subject.id,
                        'subject_code': subject.code,
                        'subject_name': subject.name,
                        'paper_count': paper_count,
                        'total_max_score': float(total_max_score),
                        'classroom_id': classroom.id,
                        'classroom_name': classroom.name,
                        'classroom_full_name': classroom.name,  # classroom.name already contains: year + curriculum_code + level + stream
                        'total_students': enrolled_students,
                        'submitted_count': submitted_students,
                        'status': submission_status,
                    })

            # Sort by subject code, then classroom
            results_data.sort(key=lambda x: (x['subject_code'] or '', x['classroom_name']))

            # Deduplicate by subject_id + classroom_id (keep first occurrence)
            seen = set()
            unique_results = []
            for item in results_data:
                key = (item['subject_id'], item['classroom_id'])
                if key not in seen:
                    seen.add(key)
                    unique_results.append(item)

            logger.info(f"Assessment {assessment_id}: Returning {len(unique_results)} unique subject-classroom combinations (from {len(results_data)} total)")

            return Response({
                'results': unique_results
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentResultsSubmissionView(APIView):
    """
    Handle results submission for a specific paper-classroom combination.
    GET: Retrieve existing results or empty form for students
    POST: Submit/update results for students
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id, paper_id):
        """Get results form for a specific paper-classroom combination."""
        branch = getattr(request, 'active_branch', None)
        classroom_id = request.query_params.get('classroom')

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        if not classroom_id:
            return Response({
                'error': 'Classroom ID is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment and paper
            assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )
            
            paper = AssessmentPaper.objects.select_related('subject').get(
                id=paper_id,
                assessment=assessment
            )
            
            classroom = Class.objects.get(id=classroom_id, branch=branch)

            # Get all students in this classroom who take this subject
            from apps.academics.models import StudentSubject
            student_subjects = StudentSubject.objects.filter(
                classroom=classroom,
                subject=paper.subject
            ).select_related('student')

            # Get enrolled students in assessment from this classroom
            enrolled_students = AssessmentStudent.objects.filter(
                assessment=assessment,
                classroom=classroom,
                student__in=[ss.student for ss in student_subjects]
            ).select_related('student')

            # Build results data
            results_data = []
            for enrollment in enrolled_students:
                # Check if result already exists
                existing_result = AssessmentResult.objects.filter(
                    assessment_student=enrollment,
                    assessment_paper=paper
                ).first()

                results_data.append({
                    'enrollment_id': enrollment.id,
                    'student_id': enrollment.student.id,
                    'student_name': f"{enrollment.student.first_name} {enrollment.student.last_name}",
                    'admission_number': enrollment.student.admission_number,
                    'result_id': existing_result.id if existing_result else None,
                    'score': str(existing_result.score) if existing_result and existing_result.score is not None else None,
                    'grade': existing_result.grade if existing_result else '',
                    'points': float(existing_result.points) if existing_result and existing_result.points else None,
                    'status': existing_result.status if existing_result else 'present',
                    'remarks': existing_result.remarks if existing_result else '',
                })

            return Response({
                'assessment': {
                    'id': assessment.id,
                    'academic_year_name': assessment.academic_year.name,
                    'term_name': assessment.term.name,
                    'level_name': assessment.curriculum_level.name,
                    'assessment_type_name': assessment.assessment_type.name,
                },
                'paper': {
                    'id': paper.id,
                    'paper_code': paper.code,
                    'paper_name': paper.paper_name,
                    'max_marks': paper.max_score,
                    'subject_name': paper.subject.name,
                },
                'classroom': {
                    'id': classroom.id,
                    'name': classroom.name,
                    'full_name': classroom.name,  # classroom.name already contains: year + curriculum_code + level + stream
                },
                'results': results_data
            })

        except (Assessment.DoesNotExist, AssessmentPaper.DoesNotExist, Class.DoesNotExist) as e:
            return Response({
                'error': str(e)
            }, status=status.HTTP_404_NOT_FOUND)

    def post(self, request, assessment_id, paper_id):
        """Submit/update results for students."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment and paper
            assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )
            
            paper = AssessmentPaper.objects.get(
                id=paper_id,
                assessment=assessment
            )

            # Check if assessment is closed
            if assessment.is_closed:
                return Response({
                    'error': 'This assessment is closed. No changes can be made.'
                }, status=status.HTTP_403_FORBIDDEN)

            # Get teacher (submitted_by)
            teacher = None
            if request.user.is_staff and hasattr(request.user, 'employee_profile'):
                teacher = request.user.employee_profile

            # Get results data from request
            results = request.data.get('results', [])

            if not results:
                return Response({
                    'error': 'No results data provided'
                }, status=status.HTTP_400_BAD_REQUEST)

            updated_count = 0
            created_count = 0

            # Process each result
            for result_data in results:
                enrollment_id = result_data.get('enrollment_id')
                score = result_data.get('score')
                result_status = result_data.get('status', 'present')
                remarks = result_data.get('remarks', '')

                try:
                    enrollment = AssessmentStudent.objects.get(id=enrollment_id)

                    # Parse score properly - handle empty strings and None
                    parsed_score = None
                    if score is not None and score != '' and score != 'null':
                        try:
                            from decimal import Decimal
                            parsed_score = Decimal(str(score))

                            # Validate score doesn't exceed paper's max_score
                            if parsed_score > paper.max_score:
                                parsed_score = Decimal(str(paper.max_score))
                            elif parsed_score < 0:
                                parsed_score = Decimal('0')
                        except (ValueError, TypeError):
                            parsed_score = None

                    # Create or update result
                    result, created = AssessmentResult.objects.update_or_create(
                        assessment_student=enrollment,
                        assessment_paper=paper,
                        defaults={
                            'score': parsed_score,
                            'status': result_status,
                            'remarks': remarks,
                            'submitted_by': teacher,
                        }
                    )

                    # IMPORTANT: update_or_create doesn't persist the grade calculated in save()
                    # We need to call save() again to persist the grade for updates
                    # This is because save() modifies self.grade AFTER update_or_create determines what to save
                    if not created:
                        # For updates, force another save to persist the calculated grade
                        result.save()

                    if created:
                        created_count += 1
                    else:
                        updated_count += 1

                except AssessmentStudent.DoesNotExist:
                    continue

            return Response({
                'message': f'Successfully saved results. Created: {created_count}, Updated: {updated_count}',
                'created': created_count,
                'updated': updated_count
            })

        except (Assessment.DoesNotExist, AssessmentPaper.DoesNotExist) as e:
            return Response({
                'error': str(e)
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentResultsCalculateGradeView(APIView):
    """
    Calculate grade in real-time without saving to database.
    Used for instant grade feedback as user enters scores.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, assessment_id, paper_id):
        """
        Calculate grade for a given score.

        Expects:
        {
            "enrollment_id": 123,
            "score": 45.5
        }

        Returns:
        {
            "grade": "B+",
            "points": 10,
            "remarks": "GOOD",
            "percentage": 63.89
        }
        """
        try:
            enrollment_id = request.data.get('enrollment_id')
            score = request.data.get('score')

            if not enrollment_id or score is None:
                return Response({
                    'error': 'enrollment_id and score are required'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get enrollment and paper
            enrollment = AssessmentStudent.objects.get(id=enrollment_id)
            paper = AssessmentPaper.objects.get(id=paper_id)
            assessment = Assessment.objects.get(id=assessment_id)

            # Calculate percentage based ONLY on this specific paper
            # NOT combined with other papers - that happens later in reports
            total_score = float(score)
            total_max = paper.max_score

            # Calculate percentage
            if total_max == 0:
                return Response({
                    'grade': '-',
                    'points': None,
                    'remarks': '',
                    'percentage': 0
                })

            percentage = (total_score / total_max) * 100

            # Get subject grading configuration
            from apps.academics.models import SubjectGrading, Grade

            subject_gradings = SubjectGrading.objects.filter(
                grading_preset=assessment.grading_preset,
                subject=paper.subject
            ).order_by('-min_score')

            if not subject_gradings.exists():
                return Response({
                    'grade': '-',
                    'points': None,
                    'remarks': 'No grading configuration',
                    'percentage': round(percentage, 2)
                })

            # Find matching grade
            matched_grading = None
            for sg in subject_gradings:
                min_score = float(sg.min_score)
                max_score = float(sg.max_score)
                if min_score <= percentage <= max_score:
                    matched_grading = sg
                    break

            if not matched_grading:
                return Response({
                    'grade': '-',
                    'points': None,
                    'remarks': 'No matching grade',
                    'percentage': round(percentage, 2)
                })

            # Get points from Grade model
            grade_obj = Grade.objects.filter(
                curriculum=assessment.grading_preset.curriculum,
                name=matched_grading.grade
            ).first()

            points = float(grade_obj.points) if grade_obj and grade_obj.points else None

            return Response({
                'grade': matched_grading.grade,
                'points': points,
                'remarks': matched_grading.remarks,
                'percentage': round(percentage, 2)
            })

        except (AssessmentStudent.DoesNotExist, AssessmentPaper.DoesNotExist, Assessment.DoesNotExist) as e:
            return Response({
                'error': str(e)
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error calculating grade: {e}")
            return Response({
                'error': 'Failed to calculate grade'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SubjectResultsSubmissionView(APIView):
    """
    Subject-based results submission.
    Groups all papers for a subject and allows entering all scores at once.
    Calculates total score and grade automatically.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id, subject_id):
        """
        Get results form for a subject with all its papers.
        Returns students with columns for each paper.
        """
        branch = getattr(request, 'active_branch', None)
        classroom_id = request.query_params.get('classroom')

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        if not classroom_id:
            return Response({
                'error': 'Classroom ID is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.select_related(
                'grading_preset', 'academic_year', 'term', 'curriculum_level', 'assessment_type'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get subject
            subject = Subject.objects.get(id=subject_id)

            # Get all papers for this subject in this assessment (ordered by paper_number)
            papers = AssessmentPaper.objects.filter(
                assessment=assessment,
                subject=subject
            ).order_by('paper_number')

            if not papers.exists():
                return Response({
                    'error': 'No papers found for this subject in this assessment'
                }, status=status.HTTP_404_NOT_FOUND)

            classroom = Class.objects.get(id=classroom_id, branch=branch)

            # Get students who take this subject in this classroom
            from apps.academics.models import StudentSubject
            student_subjects = StudentSubject.objects.filter(
                classroom=classroom,
                subject=subject
            ).select_related('student')

            # Get enrolled students in assessment from this classroom
            enrolled_students = AssessmentStudent.objects.filter(
                assessment=assessment,
                classroom=classroom,
                student__in=[ss.student for ss in student_subjects]
            ).select_related('student').order_by('student__admission_number')

            # Calculate total max score for the subject
            total_max_score = sum(p.max_score for p in papers)

            # Build papers info
            papers_info = [{
                'id': p.id,
                'paper_number': p.paper_number,
                'code': p.code,
                'name': p.paper_name,
                'abbreviation': p.abbreviation,
                'max_score': float(p.max_score),
            } for p in papers]

            # Build results data for each student
            results_data = []
            for enrollment in enrolled_students:
                student_data = {
                    'enrollment_id': enrollment.id,
                    'student_id': enrollment.student.id,
                    'student_name': f"{enrollment.student.first_name} {enrollment.student.last_name}",
                    'admission_number': enrollment.student.admission_number,
                    'papers': {},
                    'total_score': None,
                    'total_grade': '',
                    'total_points': None,
                    'status': 'present',
                }

                # Get results for each paper
                total_score = 0
                all_papers_entered = True

                for paper in papers:
                    existing_result = AssessmentResult.objects.filter(
                        assessment_student=enrollment,
                        assessment_paper=paper
                    ).first()

                    if existing_result:
                        student_data['papers'][paper.id] = {
                            'score': float(existing_result.score) if existing_result.score is not None else None,
                            'grade': existing_result.grade,
                            'status': existing_result.status,
                        }
                        if existing_result.score is not None and existing_result.status == 'present':
                            total_score += float(existing_result.score)
                        if existing_result.status in ['absent', 'irregularity']:
                            student_data['status'] = existing_result.status
                        if existing_result.score is None and existing_result.status == 'present':
                            all_papers_entered = False
                    else:
                        student_data['papers'][paper.id] = {
                            'score': None,
                            'grade': '',
                            'status': 'present',
                        }
                        all_papers_entered = False

                # Determine total grade based on overall status
                if student_data['status'] == 'absent':
                    student_data['total_score'] = 0
                    student_data['total_grade'] = 'X'
                    student_data['total_points'] = 0
                elif student_data['status'] == 'irregularity':
                    student_data['total_score'] = 0
                    student_data['total_grade'] = 'Y'
                    student_data['total_points'] = 0
                elif all_papers_entered:
                    # Calculate percentage and get grade
                    percentage = (total_score / total_max_score) * 100 if total_max_score > 0 else 0
                    student_data['total_score'] = round(percentage)  # Store percentage, not raw total
                    grade_info = self._get_grade_for_percentage(assessment, subject, percentage)
                    student_data['total_grade'] = grade_info.get('grade', '')
                    student_data['total_points'] = grade_info.get('points')

                results_data.append(student_data)

            return Response({
                'assessment': {
                    'id': assessment.id,
                    'academic_year_name': assessment.academic_year.name,
                    'term_name': assessment.term.name,
                    'level_name': assessment.curriculum_level.name,
                    'assessment_type_name': assessment.assessment_type.name,
                    'is_closed': assessment.is_closed,
                },
                'subject': {
                    'id': subject.id,
                    'name': subject.name,
                    'code': subject.code,
                    'abbreviation': subject.abbreviation,
                },
                'papers': papers_info,
                'total_max_score': float(total_max_score),
                'classroom': {
                    'id': classroom.id,
                    'name': classroom.name,
                },
                'results': results_data
            })

        except (Assessment.DoesNotExist, Subject.DoesNotExist, Class.DoesNotExist) as e:
            return Response({
                'error': str(e)
            }, status=status.HTTP_404_NOT_FOUND)

    def _get_grade_for_percentage(self, assessment, subject, percentage):
        """Get grade info for a percentage score."""
        try:
            grading = SubjectGrading.objects.filter(
                grading_preset=assessment.grading_preset,
                subject=subject,
                min_score__lte=percentage,
                max_score__gte=percentage
            ).first()

            if grading:
                # Get points from Grade model
                grade_obj = Grade.objects.filter(
                    curriculum=assessment.grading_preset.curriculum,
                    abbreviation=grading.grade
                ).first()

                return {
                    'grade': grading.grade,
                    'points': grade_obj.points if grade_obj else 0,
                    'remarks': grading.remarks
                }
        except Exception:
            pass

        return {'grade': '', 'points': None, 'remarks': ''}

    def post(self, request, assessment_id, subject_id):
        """
        Submit results for all papers of a subject at once.

        Expects:
        {
            "results": [
                {
                    "enrollment_id": 123,
                    "papers": {
                        "paper_id_1": {"score": 10, "status": "present"},
                        "paper_id_2": {"score": 23, "status": "present"},
                        "paper_id_3": {"score": 35, "status": "present"}
                    },
                    "remarks": "optional"
                }
            ]
        }
        """
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Check if assessment is closed
            if assessment.is_closed:
                return Response({
                    'error': 'This assessment is closed. No changes can be made.'
                }, status=status.HTTP_403_FORBIDDEN)

            # Get subject
            subject = Subject.objects.get(id=subject_id)

            # Get all papers for this subject
            papers = {
                str(p.id): p for p in AssessmentPaper.objects.filter(
                    assessment=assessment,
                    subject=subject
                )
            }

            if not papers:
                return Response({
                    'error': 'No papers found for this subject'
                }, status=status.HTTP_404_NOT_FOUND)

            # Get teacher
            teacher = None
            if request.user.is_staff and hasattr(request.user, 'employee_profile'):
                teacher = request.user.employee_profile

            results_data = request.data.get('results', [])
            if not results_data:
                return Response({
                    'error': 'No results data provided'
                }, status=status.HTTP_400_BAD_REQUEST)

            total_created = 0
            total_updated = 0

            for result_entry in results_data:
                enrollment_id = result_entry.get('enrollment_id')
                papers_scores = result_entry.get('papers', {})
                remarks = result_entry.get('remarks', '')

                try:
                    enrollment = AssessmentStudent.objects.get(id=enrollment_id)

                    # Save each paper's score
                    for paper_id_str, paper_data in papers_scores.items():
                        paper = papers.get(paper_id_str)
                        if not paper:
                            continue

                        score = paper_data.get('score')
                        result_status = paper_data.get('status', 'present')

                        # Parse score
                        parsed_score = None
                        if score is not None and score != '' and score != 'null':
                            try:
                                from decimal import Decimal
                                parsed_score = Decimal(str(score))
                                if parsed_score > paper.max_score:
                                    parsed_score = Decimal(str(paper.max_score))
                                elif parsed_score < 0:
                                    parsed_score = Decimal('0')
                            except (ValueError, TypeError):
                                parsed_score = None

                        # Create or update result
                        result, created = AssessmentResult.objects.update_or_create(
                            assessment_student=enrollment,
                            assessment_paper=paper,
                            defaults={
                                'score': parsed_score,
                                'status': result_status,
                                'remarks': remarks,
                                'submitted_by': teacher,
                            }
                        )

                        if not created:
                            result.save()  # Recalculate grade

                        if created:
                            total_created += 1
                        else:
                            total_updated += 1

                except AssessmentStudent.DoesNotExist:
                    continue

            return Response({
                'message': f'Successfully saved results. Created: {total_created}, Updated: {total_updated}',
                'created': total_created,
                'updated': total_updated
            })

        except (Assessment.DoesNotExist, Subject.DoesNotExist) as e:
            return Response({
                'error': str(e)
            }, status=status.HTTP_404_NOT_FOUND)


class SubjectGradeCalculationView(APIView):
    """
    Calculate grade for a subject based on total score across all papers.
    Used for real-time grade calculation in the frontend.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, assessment_id, subject_id):
        """Calculate grade for a total score."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.select_related(
                'grading_preset'
            ).get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get subject
            subject = Subject.objects.get(id=subject_id)

            # Get total score from request
            total_score = request.data.get('total_score')
            if total_score is None:
                return Response({
                    'error': 'total_score is required'
                }, status=status.HTTP_400_BAD_REQUEST)

            try:
                total_score = float(total_score)
            except (ValueError, TypeError):
                return Response({
                    'error': 'Invalid total_score value'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get total max score for this subject in the assessment
            from django.db.models import Sum
            total_max_score = AssessmentPaper.objects.filter(
                assessment=assessment,
                subject=subject
            ).aggregate(total=Sum('max_score'))['total'] or 0

            if total_max_score == 0:
                return Response({
                    'grade': '',
                    'points': None,
                    'remarks': ''
                })

            # Calculate percentage
            percentage = (total_score / float(total_max_score)) * 100

            # Get grade from SubjectGrading
            grading = SubjectGrading.objects.filter(
                grading_preset=assessment.grading_preset,
                subject=subject,
                min_score__lte=percentage,
                max_score__gte=percentage
            ).first()

            if grading:
                # Get points from Grade model
                grade_obj = Grade.objects.filter(
                    curriculum=assessment.grading_preset.curriculum,
                    abbreviation=grading.grade
                ).first()

                return Response({
                    'grade': grading.grade,
                    'points': grade_obj.points if grade_obj else 0,
                    'remarks': grading.remarks or ''
                })

            return Response({
                'grade': '',
                'points': None,
                'remarks': ''
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Subject.DoesNotExist:
            return Response({
                'error': 'Subject not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentStatisticsView(APIView):
    """
    Get comprehensive statistics for an assessment dashboard.

    Returns:
    - Grading progress (percentage graded)
    - Students enrolled vs graded
    - Grade distribution (performance chart)
    - Mean grade
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        """Get assessment statistics."""
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get assessment
            assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch
            )

            # Get total enrolled students
            total_enrolled = AssessmentStudent.objects.filter(
                assessment=assessment
            ).count()

            # Get all papers for this assessment
            papers = AssessmentPaper.objects.filter(assessment=assessment)
            total_papers = papers.count()

            if total_papers == 0:
                return Response({
                    'total_enrolled': total_enrolled,
                    'total_graded': 0,
                    'grading_percentage': 0,
                    'mean_grade': '-',
                    'grade_distribution': [],
                    'message': 'No papers configured yet'
                })

            # Calculate grading progress
            # A student is "fully graded" if all their papers have results
            enrolled_students = AssessmentStudent.objects.filter(assessment=assessment)

            fully_graded_count = 0
            partially_graded_count = 0
            grade_counts = {}  # {grade: count}
            grade_scores = {}  # {grade: [scores]} for calculating mean
            total_points = 0
            students_with_points = 0
            all_student_scores = []  # All scores for overall mean

            for student_enrollment in enrolled_students:
                # Get all results for this student
                student_results = AssessmentResult.objects.filter(
                    assessment_student=student_enrollment
                )

                # Check if student has results for all papers
                results_count = student_results.count()

                # Student is fully graded if they have results for all papers
                if results_count == total_papers:
                    fully_graded_count += 1

                    # Calculate student's mean grade for grade distribution
                    # Get all grades and scores for this student (excluding absent/irregularity)
                    valid_results = student_results.exclude(
                        status__in=['absent', 'irregularity']
                    )

                    # Count most common grade (or use mean grade logic)
                    for result in valid_results:
                        if result.grade and result.grade != '-':
                            grade_counts[result.grade] = grade_counts.get(result.grade, 0) + 1

                            # Track scores for this grade
                            if result.grade not in grade_scores:
                                grade_scores[result.grade] = []
                            if result.score:
                                grade_scores[result.grade].append(float(result.score))
                                all_student_scores.append(float(result.score))

                    # Calculate mean points
                    student_points = student_results.filter(
                        points__isnull=False
                    ).aggregate(
                        avg_points=Avg('points')
                    )['avg_points']

                    if student_points:
                        total_points += student_points
                        students_with_points += 1
                elif results_count > 0:
                    # Student has some results but not all papers graded yet
                    partially_graded_count += 1

            # Calculate grading percentage
            grading_percentage = (fully_graded_count / total_enrolled * 100) if total_enrolled > 0 else 0

            # Calculate mean grade
            mean_points = (total_points / students_with_points) if students_with_points > 0 else 0

            # Convert mean points to grade using grading preset
            mean_grade = '-'
            if mean_points > 0:
                grades = Grade.objects.filter(
                    curriculum=assessment.grading_preset.curriculum
                ).order_by('-points')

                for grade in grades:
                    if grade.points and mean_points >= grade.points:
                        mean_grade = grade.name
                        break

            # Group grades by main letter (A, B, C, D, E) and calculate mean scores
            # This groups A+, A, A- into "A" with combined count and mean score
            grade_groups = {}  # {main_letter: {'count': x, 'scores': [...]}}

            for grade, count in grade_counts.items():
                # Extract main letter (first character)
                main_letter = grade[0] if grade else grade

                if main_letter not in grade_groups:
                    grade_groups[main_letter] = {'count': 0, 'scores': []}

                grade_groups[main_letter]['count'] += count

                # Add scores for this grade variant to the group
                if grade in grade_scores:
                    grade_groups[main_letter]['scores'].extend(grade_scores[grade])

            # Prepare grade distribution for chart with mean scores
            grade_distribution = []
            for grade_letter, data in sorted(grade_groups.items()):
                mean_score = sum(data['scores']) / len(data['scores']) if data['scores'] else 0
                grade_distribution.append({
                    'grade': grade_letter,
                    'count': data['count'],
                    'mean_score': round(mean_score, 2)
                })

            # Calculate overall mean score
            overall_mean_score = sum(all_student_scores) / len(all_student_scores) if all_student_scores else 0

            return Response({
                'total_enrolled': total_enrolled,
                'total_graded': fully_graded_count,
                'partially_graded': partially_graded_count,
                'grading_percentage': round(grading_percentage, 1),
                'mean_grade': mean_grade,
                'mean_points': round(mean_points, 2) if mean_points > 0 else 0,
                'grade_distribution': grade_distribution,
                'overall_mean_score': round(overall_mean_score, 2),
                'total_papers': total_papers,
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error fetching assessment statistics: {e}")
            return Response({
                'error': 'Failed to fetch statistics'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AssessmentCombinationListView(APIView):
    """
    List all assessments added to a combined assessment with their statistics.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get the combined assessment
            assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch,
                is_combined=True
            )

            # Get all combination items
            combinations = AssessmentCombination.objects.filter(
                combined_assessment=assessment
            ).select_related(
                'source_assessment',
                'source_assessment__assessment_type',
                'source_assessment__academic_year',
                'source_assessment__term',
                'source_assessment__curriculum_level'
            ).order_by('order', 'created_at')

            # Build response data with statistics for each source assessment
            combination_data = []
            total_percentage = 0

            for combo in combinations:
                source = combo.source_assessment

                # Get grading statistics for source assessment
                enrolled_count = AssessmentStudent.objects.filter(assessment=source).count()
                graded_count = AssessmentStudent.objects.filter(
                    assessment=source,
                    results__isnull=False
                ).distinct().count()

                grading_status = 'complete' if graded_count > 0 and graded_count == enrolled_count else 'pending'

                # Calculate mean grade and points
                mean_grade = '-'
                mean_points = 0

                if graded_count > 0:
                    # Get all results for this assessment
                    results = AssessmentResult.objects.filter(
                        assessment_student__assessment=source,
                        status='present',
                        points__isnull=False
                    )
                    if results.exists():
                        avg_points = results.aggregate(avg=Avg('points'))['avg'] or 0
                        mean_points = round(float(avg_points), 2)

                        # Get grade from overall grading based on mean score
                        avg_score_result = results.aggregate(avg=Avg('score'))
                        if avg_score_result['avg']:
                            avg_score = float(avg_score_result['avg'])
                            overall_grading = OverallGrading.objects.filter(
                                grading_preset=source.grading_preset,
                                min_score__lte=avg_score,
                                max_score__gte=avg_score
                            ).first()
                            if overall_grading:
                                mean_grade = overall_grading.grade

                combination_data.append({
                    'id': combo.id,
                    'source_assessment_id': source.id,
                    'name': f"{source.academic_year.name} {source.curriculum_level.name} {source.term.name} {source.assessment_type.name}",
                    'assessment_type_name': source.assessment_type.name,
                    'mean_grade': mean_grade,
                    'mean_points': mean_points,
                    'grading_status': grading_status,
                    'percentage': float(combo.percentage_contribution),
                    'order': combo.order,
                })

                total_percentage += float(combo.percentage_contribution)

            # Calculate deficit
            deficit = max(0, 100 - total_percentage)
            contribution_status = 'complete' if total_percentage == 100 else 'incomplete'

            return Response({
                'combinations': combination_data,
                'total_percentage': round(total_percentage, 2),
                'deficit': round(deficit, 2),
                'contribution_status': contribution_status,
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Combined assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error fetching combinations: {e}")
            return Response({
                'error': f'Failed to load combinations: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class AssessmentCombinationAddView(APIView):
    """
    Add a source assessment to a combined assessment.
    Auto-adjusts percentages if total exceeds 100%.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, assessment_id):
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get the combined assessment
            combined_assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch,
                is_combined=True
            )

            source_assessment_id = request.data.get('source_assessment_id')
            percentage = request.data.get('percentage_contribution', 0)

            if not source_assessment_id:
                return Response({
                    'error': 'Source assessment ID is required'
                }, status=status.HTTP_400_BAD_REQUEST)

            try:
                percentage = float(percentage)
                if percentage <= 0 or percentage > 100:
                    return Response({
                        'error': 'Percentage must be between 0 and 100'
                    }, status=status.HTTP_400_BAD_REQUEST)
            except (ValueError, TypeError):
                return Response({
                    'error': 'Invalid percentage value'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get the source assessment
            source_assessment = Assessment.objects.get(
                id=source_assessment_id,
                grading_preset__curriculum__branch=branch,
                is_combined=False  # Source must not be a combined assessment
            )

            # Check if already added
            if AssessmentCombination.objects.filter(
                combined_assessment=combined_assessment,
                source_assessment=source_assessment
            ).exists():
                return Response({
                    'error': 'This assessment is already added to the combination'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Auto-adjust percentages if needed
            AssessmentCombination.auto_adjust_percentages(combined_assessment, percentage)

            # Get the next order number
            max_order = AssessmentCombination.objects.filter(
                combined_assessment=combined_assessment
            ).aggregate(max_order=Max('order'))['max_order'] or 0

            # Create the combination
            combination = AssessmentCombination.objects.create(
                combined_assessment=combined_assessment,
                source_assessment=source_assessment,
                percentage_contribution=percentage,
                order=max_order + 1
            )

            return Response({
                'id': combination.id,
                'source_assessment_id': source_assessment.id,
                'name': f"{source_assessment.academic_year.name} {source_assessment.curriculum_level.name} {source_assessment.term.name} {source_assessment.assessment_type.name}",
                'percentage': float(combination.percentage_contribution),
                'message': 'Assessment added to combination successfully'
            }, status=status.HTTP_201_CREATED)

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentCombinationDetailView(APIView):
    """
    Get, update or delete a specific combination item.
    """
    permission_classes = [IsAuthenticated]

    def delete(self, request, assessment_id, combination_id):
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Verify the combined assessment exists and belongs to this branch
            Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch,
                is_combined=True
            )

            # Get and delete the combination
            combination = AssessmentCombination.objects.get(
                id=combination_id,
                combined_assessment_id=assessment_id
            )
            combination.delete()

            return Response({
                'message': 'Assessment removed from combination successfully'
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Combined assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except AssessmentCombination.DoesNotExist:
            return Response({
                'error': 'Combination item not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AvailableAssessmentsForCombinationView(APIView):
    """
    Get assessments available to be added to a combined assessment.
    Excludes already added assessments and other combined assessments.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, assessment_id):
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get the combined assessment
            combined_assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch,
                is_combined=True
            )

            # Get IDs of already added assessments
            already_added_ids = AssessmentCombination.objects.filter(
                combined_assessment=combined_assessment
            ).values_list('source_assessment_id', flat=True)

            # Get available assessments (same level, term, year - not combined, not already added)
            available = Assessment.objects.filter(
                grading_preset__curriculum__branch=branch,
                academic_year=combined_assessment.academic_year,
                term=combined_assessment.term,
                curriculum_level=combined_assessment.curriculum_level,
                is_combined=False
            ).exclude(
                id__in=already_added_ids
            ).exclude(
                id=assessment_id  # Exclude itself
            ).select_related(
                'assessment_type',
                'academic_year',
                'term',
                'curriculum_level'
            ).order_by('assessment_type__name')

            # Search filter
            search = request.query_params.get('search', '').strip()
            if search:
                available = available.filter(
                    Q(assessment_type__name__icontains=search) |
                    Q(academic_year__name__icontains=search) |
                    Q(term__name__icontains=search)
                )

            assessments_data = [{
                'id': a.id,
                'name': f"{a.academic_year.name} {a.curriculum_level.name} {a.term.name} {a.assessment_type.name}",
                'assessment_type_name': a.assessment_type.name,
                'status': a.status,
            } for a in available]

            return Response({
                'assessments': assessments_data
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Combined assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)


class AssessmentCombineView(APIView):
    """
    Combine all source assessments into the combined assessment.
    Creates papers, enrolls students, and calculates weighted results.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, assessment_id):
        branch = getattr(request, 'active_branch', None)

        if not branch:
            return Response({
                'error': 'No active branch found'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Get the combined assessment
            combined_assessment = Assessment.objects.get(
                id=assessment_id,
                grading_preset__curriculum__branch=branch,
                is_combined=True
            )

            # Verify total percentage is 100%
            total_percentage = AssessmentCombination.get_total_percentage(combined_assessment)
            if total_percentage != 100:
                return Response({
                    'error': f'Combined assessments must total 100%. Current total: {total_percentage}%'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Get all combination items
            combinations = AssessmentCombination.objects.filter(
                combined_assessment=combined_assessment
            ).select_related('source_assessment')

            if not combinations.exists():
                return Response({
                    'error': 'No assessments added to this combination'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Clear existing papers, students, results for this combined assessment
            AssessmentResult.objects.filter(
                assessment_student__assessment=combined_assessment
            ).delete()
            AssessmentStudent.objects.filter(assessment=combined_assessment).delete()
            AssessmentPaper.objects.filter(assessment=combined_assessment).delete()

            # Collect all unique subjects from source assessments
            subjects_data = {}  # subject_id -> {subject, total_max_score, papers}

            for combo in combinations:
                source = combo.source_assessment
                source_papers = AssessmentPaper.objects.filter(assessment=source)

                for paper in source_papers:
                    subject_id = paper.subject_id
                    if subject_id not in subjects_data:
                        subjects_data[subject_id] = {
                            'subject': paper.subject,
                            'total_max_score': 0,
                            'contributions': []
                        }

                    # Calculate weighted max score
                    weighted_max = float(paper.max_score) * (float(combo.percentage_contribution) / 100)
                    subjects_data[subject_id]['total_max_score'] += weighted_max
                    subjects_data[subject_id]['contributions'].append({
                        'source_assessment': source,
                        'paper': paper,
                        'percentage': float(combo.percentage_contribution)
                    })

            # Create papers for combined assessment (one per subject)
            created_papers = {}
            for subject_id, data in subjects_data.items():
                paper = AssessmentPaper.objects.create(
                    assessment=combined_assessment,
                    subject=data['subject'],
                    paper_name=f"{data['subject'].name}",
                    paper_number=1,
                    abbreviation=data['subject'].abbreviation or data['subject'].code[:4].upper(),
                    max_score=round(data['total_max_score']),
                    percentage_score=100 / len(subjects_data) if subjects_data else 100,
                )
                created_papers[subject_id] = {
                    'paper': paper,
                    'contributions': data['contributions']
                }

            # Collect all unique students and classrooms from source assessments
            all_students = set()
            student_classrooms = {}  # student_id -> classroom
            all_classrooms = set()  # unique classroom ids

            for combo in combinations:
                source_students = AssessmentStudent.objects.filter(
                    assessment=combo.source_assessment
                ).select_related('student', 'classroom')

                for enrollment in source_students:
                    all_students.add(enrollment.student_id)
                    if enrollment.student_id not in student_classrooms:
                        student_classrooms[enrollment.student_id] = enrollment.classroom
                    if enrollment.classroom:
                        all_classrooms.add(enrollment.classroom_id)

            # Clear existing classrooms for this combined assessment
            AssessmentClassroom.objects.filter(assessment=combined_assessment).delete()

            # Create classroom records for combined assessment
            for classroom_id in all_classrooms:
                AssessmentClassroom.objects.create(
                    assessment=combined_assessment,
                    classroom_id=classroom_id
                )

            # Enroll students in combined assessment
            enrolled_students = {}
            for student_id in all_students:
                enrollment = AssessmentStudent.objects.create(
                    assessment=combined_assessment,
                    student_id=student_id,
                    classroom=student_classrooms.get(student_id)
                )
                enrolled_students[student_id] = enrollment

            # Calculate weighted results for each student-subject
            for subject_id, paper_data in created_papers.items():
                combined_paper = paper_data['paper']
                contributions = paper_data['contributions']

                for student_id, combined_enrollment in enrolled_students.items():
                    total_weighted_score = 0
                    has_any_score = False
                    status = 'present'

                    for contribution in contributions:
                        source_assessment = contribution['source_assessment']
                        source_paper = contribution['paper']
                        percentage = contribution['percentage']

                        # Get student's enrollment in source assessment
                        try:
                            source_enrollment = AssessmentStudent.objects.get(
                                assessment=source_assessment,
                                student_id=student_id
                            )

                            # Get result for this paper
                            result = AssessmentResult.objects.filter(
                                assessment_student=source_enrollment,
                                assessment_paper=source_paper
                            ).first()

                            if result and result.score is not None:
                                # Weight the score by percentage
                                weighted_score = float(result.score) * (percentage / 100)
                                total_weighted_score += weighted_score
                                has_any_score = True

                                # Track worst status
                                if result.status in ['absent', 'irregularity']:
                                    if status == 'present':
                                        status = result.status

                        except AssessmentStudent.DoesNotExist:
                            # Student not enrolled in this source assessment
                            pass

                    # Create result for combined assessment
                    if has_any_score or status != 'present':
                        AssessmentResult.objects.create(
                            assessment_student=combined_enrollment,
                            assessment_paper=combined_paper,
                            score=round(total_weighted_score, 2) if has_any_score else None,
                            status=status,
                        )

            # Update combined assessment status
            combined_assessment.status = 'complete'
            combined_assessment.save()

            return Response({
                'message': 'Assessments combined successfully',
                'papers_created': len(created_papers),
                'students_enrolled': len(enrolled_students),
            })

        except Assessment.DoesNotExist:
            return Response({
                'error': 'Combined assessment not found'
            }, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error combining assessments: {e}")
            return Response({
                'error': f'Failed to combine assessments: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
