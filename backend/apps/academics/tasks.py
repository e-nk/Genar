from celery import shared_task
from django.utils import timezone
import logging

logger = logging.getLogger(__name__)


@shared_task
def process_scheduled_assessments():
    """
    Check for assessments that have reached their scheduled close/open time
    and update their status accordingly.

    This task should run periodically (e.g., every minute) via Celery Beat.
    """
    from apps.academics.models import Assessment

    now = timezone.now()
    closed_count = 0
    opened_count = 0

    # Find all assessments that need to be CLOSED:
    # 1. Have a close_at time set
    # 2. The close_at time has passed
    # 3. Are not already closed
    assessments_to_close = Assessment.objects.filter(
        close_at__isnull=False,
        close_at__lte=now,
        is_closed=False
    )

    for assessment in assessments_to_close:
        try:
            assessment.is_closed = True
            assessment.close_at = None  # Clear the schedule after executing
            assessment.save(update_fields=['is_closed', 'close_at', 'updated_at'])
            closed_count += 1
            logger.info(
                f"Auto-closed assessment ID {assessment.id}: "
                f"{assessment.assessment_type.name} - {assessment.term.name} {assessment.academic_year.name}"
            )
        except Exception as e:
            logger.error(f"Failed to close assessment ID {assessment.id}: {str(e)}")

    # Find all assessments that need to be OPENED:
    # 1. Have an open_at time set
    # 2. The open_at time has passed
    # 3. Are currently closed
    assessments_to_open = Assessment.objects.filter(
        open_at__isnull=False,
        open_at__lte=now,
        is_closed=True
    )

    for assessment in assessments_to_open:
        try:
            assessment.is_closed = False
            assessment.open_at = None  # Clear the schedule after executing
            assessment.save(update_fields=['is_closed', 'open_at', 'updated_at'])
            opened_count += 1
            logger.info(
                f"Auto-opened assessment ID {assessment.id}: "
                f"{assessment.assessment_type.name} - {assessment.term.name} {assessment.academic_year.name}"
            )
        except Exception as e:
            logger.error(f"Failed to open assessment ID {assessment.id}: {str(e)}")

    if closed_count > 0:
        logger.info(f"Successfully closed {closed_count} assessment(s)")
    if opened_count > 0:
        logger.info(f"Successfully opened {opened_count} assessment(s)")

    return {'closed': closed_count, 'opened': opened_count}
