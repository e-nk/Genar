"""
Utility functions for student management.
"""
from django.db import transaction
from django.db.models import Max
from .models import Student


def generate_admission_number(branch):
    """
    Generate the next admission number for a student in a specific branch.
    Uses database-level locking to prevent conflicts during concurrent creation.

    Args:
        branch: Branch object

    Returns:
        str: Generated admission number (e.g., "CIA001", "CIA002")
    """
    with transaction.atomic():
        # Lock the students table for this branch to prevent race conditions
        # This ensures atomic operation even with network lag or concurrent requests
        students = Student.objects.select_for_update().filter(
            branch=branch
        ).order_by('-admission_number')

        prefix = branch.student_number_prefix or ''
        start_from = branch.serialize_students_from or 1

        # Get the last admission number for this branch
        last_student = students.first()

        if not last_student:
            # First student in this branch
            next_number = start_from
        else:
            # Extract number from last admission number
            last_admission = last_student.admission_number

            # If there's a prefix, remove it to get the number
            if prefix and last_admission.startswith(prefix):
                last_number_str = last_admission[len(prefix):]
            else:
                # No prefix or doesn't match - extract any trailing digits
                last_number_str = ''.join(filter(str.isdigit, last_admission))

            try:
                last_number = int(last_number_str) if last_number_str else (start_from - 1)
                next_number = last_number + 1
            except (ValueError, TypeError):
                # If we can't parse, start from the configured start number
                next_number = start_from

        # Format with padding (e.g., 001, 002, 003)
        # Use 3-digit padding by default, adjust if start_from is larger
        padding = max(3, len(str(start_from)))
        number_str = str(next_number).zfill(padding)

        # Combine prefix and number
        admission_number = f"{prefix}{number_str}"

        return admission_number


def get_upload_path(school_subdomain, branch_id, entity_type, filename):
    """
    Generate upload path for media files in R2.

    Structure: school/{school_subdomain}/branches/{branch_id}/{entity_type}/{filename}

    Args:
        school_subdomain: School subdomain (e.g., 'minhaj', 'cgos')
        branch_id: Branch ID
        entity_type: Type of entity ('students', 'parents', 'employees')
        filename: Original filename

    Returns:
        str: Upload path
    """
    import os
    import uuid
    from datetime import datetime

    # Get file extension
    ext = os.path.splitext(filename)[1].lower()

    # Generate unique filename to avoid conflicts
    unique_filename = f"{uuid.uuid4().hex}{ext}"

    # Build path
    path = f"school/{school_subdomain}/branches/{branch_id}/{entity_type}/{unique_filename}"

    return path
