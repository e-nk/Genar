"""
Management command to populate AssessmentClassroom records from existing AssessmentStudent data.
Run this after deploying the AssessmentClassroom model.
"""
from django.core.management.base import BaseCommand
from apps.academics.models import AssessmentStudent, AssessmentClassroom


class Command(BaseCommand):
    help = 'Populate AssessmentClassroom records from existing AssessmentStudent enrollments'

    def handle(self, *args, **options):
        self.stdout.write('Populating AssessmentClassroom records...')

        # Get all enrolled students
        enrolled = AssessmentStudent.objects.all().select_related('assessment', 'classroom')
        total_students = enrolled.count()
        self.stdout.write(f'Found {total_students} enrolled students')

        # Group by assessment and classroom
        assessment_classrooms = {}
        for enrollment in enrolled:
            if enrollment.classroom:
                key = (enrollment.assessment.id, enrollment.classroom.id)
                if key not in assessment_classrooms:
                    assessment_classrooms[key] = {
                        'assessment': enrollment.assessment,
                        'classroom': enrollment.classroom
                    }

        unique_combinations = len(assessment_classrooms)
        self.stdout.write(f'Found {unique_combinations} unique assessment-classroom combinations')

        # Create AssessmentClassroom records
        created_count = 0
        updated_count = 0

        for key, data in assessment_classrooms.items():
            ac, created = AssessmentClassroom.objects.get_or_create(
                assessment=data['assessment'],
                classroom=data['classroom']
            )

            # Update statistics
            ac.update_statistics()

            if created:
                created_count += 1
                self.stdout.write(
                    self.style.SUCCESS(
                        f"✓ Created: {ac.classroom.name} - {ac.assessment} "
                        f"({ac.total_enrolled} students, {ac.completed_count} complete)"
                    )
                )
            else:
                updated_count += 1
                self.stdout.write(
                    self.style.WARNING(
                        f"↻ Updated: {ac.classroom.name} - {ac.assessment} "
                        f"({ac.total_enrolled} students, {ac.completed_count} complete)"
                    )
                )

        self.stdout.write(self.style.SUCCESS(f'\n✅ Done!'))
        self.stdout.write(f'  Created: {created_count}')
        self.stdout.write(f'  Updated: {updated_count}')
        self.stdout.write(f'  Total: {AssessmentClassroom.objects.count()}')
