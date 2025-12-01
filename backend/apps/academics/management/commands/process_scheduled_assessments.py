"""
Management command to process scheduled assessment closures/openings.

This command should be run via cron for precise timing of scheduled operations.
Example cron entry (run every minute):
    * * * * * cd /path/to/project && python manage.py process_scheduled_assessments

Or run every 5 minutes:
    */5 * * * * cd /path/to/project && python manage.py process_scheduled_assessments
"""
from django.core.management.base import BaseCommand
from apps.academics.models import Assessment


class Command(BaseCommand):
    help = 'Process scheduled assessment closures and openings'

    def handle(self, *args, **options):
        updated_count = Assessment.process_all_scheduled()

        if updated_count > 0:
            self.stdout.write(
                self.style.SUCCESS(f'Successfully processed {updated_count} scheduled assessment(s)')
            )
        else:
            self.stdout.write(
                self.style.NOTICE('No scheduled assessments to process')
            )
