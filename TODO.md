# E-SkolHub TODO List

## Student Classroom Assignment - Subject Change Notification

**Context**: When moving a student to a new classroom within the SAME academic level (e.g., Form 2 A → Form 2 B), the system keeps their existing subject selections.

**Task**: Implement an admin notification system that:
1. Detects when a student is moved to a new classroom in the same academic level
2. Sends a notification/prompt to the admin who made the change
3. Asks: "Student X was moved from Classroom A to Classroom B (same level). Do you want to update their subject selections?"
4. Provides options:
   - Keep current subjects
   - Clear and reassign subjects
   - Review and modify subjects

**Priority**: Medium

**Related Files**:
- `backend/apps/academics/views.py` - `ClassroomAllocateStudentsView` (line ~2534)
- Future: Notification system/UI

**Notes**:
- Currently, subjects are only cleared when moving between different academic levels
- Same-level moves preserve subjects but admin may want to adjust them
- This should be a non-blocking notification (doesn't prevent the move)

---

### when i right click and set open in new tab, i get taken back to login  page in new tab to login

