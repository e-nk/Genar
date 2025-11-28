from celery import shared_task
from django.utils import timezone
import logging

logger = logging.getLogger(__name__)


@shared_task
def close_scheduled_assessments():
    """
    Check for assessments that have reached their scheduled close time
    and mark them as closed.

    This task should run periodically (e.g., every minute) via Celery Beat.
    """
    from apps.academics.models import Assessment

    now = timezone.now()

    # Find all assessments that:
    # 1. Have a close_at time set
    # 2. The close_at time has passed
    # 3. Are not already closed
    assessments_to_close = Assessment.objects.filter(
        close_at__isnull=False,
        close_at__lte=now,
        is_closed=False
    )

    closed_count = 0
    for assessment in assessments_to_close:
        try:
            assessment.is_closed = True
            assessment.save(update_fields=['is_closed', 'updated_at'])
            closed_count += 1
            logger.info(
                f"Auto-closed assessment ID {assessment.id}: "
                f"{assessment.assessment_type.name} - {assessment.term.name} {assessment.academic_year.name}"
            )
        except Exception as e:
            logger.error(f"Failed to close assessment ID {assessment.id}: {str(e)}")

    if closed_count > 0:
        logger.info(f"Successfully closed {closed_count} assessment(s)")

    return closed_count
