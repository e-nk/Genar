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

## Seamless PDF Download (Like Stripe)

**Context**: Currently using browser's print-to-PDF dialog which requires user to select "Save as PDF" destination.

**Goal**: One-click download that instantly generates and downloads a pixel-perfect PDF (like Stripe invoices).

**Options to Research:**

1. **PDF Microservice (Recommended)**
   - Deploy a separate lightweight service with Puppeteer/Playwright
   - API call triggers headless browser to render page and return PDF
   - Services: Render, Railway, AWS Lambda with containers, or dedicated VPS
   - Pros: Full control, pixel-perfect, works with any page
   - Cons: Additional infrastructure cost

2. **Third-party PDF APIs**
   - [PDFShift](https://pdfshift.io/) - HTML to PDF API (has free tier)
   - [DocRaptor](https://docraptor.com/) - Uses Prince XML engine
   - [Browserless](https://browserless.io/) - Headless Chrome as a service
   - Pros: No infrastructure management
   - Cons: Per-request cost, potential privacy concerns

3. **React-PDF (@react-pdf/renderer)**
   - Generate PDFs directly in React/browser
   - Requires rebuilding report layout in React-PDF components
   - Pros: No server dependency, runs in browser
   - Cons: Significant effort to recreate layouts, limited CSS support

4. **WeasyPrint with matching HTML templates**
   - Create server-side HTML templates that match frontend exactly
   - Pros: Good PDF quality, open source
   - Cons: Requires maintaining duplicate templates, CSS limitations

**How Stripe Does It:**
- Pre-generates PDFs on invoice creation and stores them
- Or uses server-side rendering with headless Chrome
- PDFs are ready instantly when user clicks download

**Action Items:**
- [ ] Evaluate cost vs complexity of each option
- [ ] Test PDFShift API (free tier available)
- [ ] Consider deploying Puppeteer microservice on Render/Railway
- [ ] Implement chosen solution for student reports
- [ ] Extend to other reports (class reports, fee statements, etc.)

**Priority**: Medium-High (improves user experience significantly)

---

### Open in New Tab - Login Redirect Issue

When right-clicking and selecting "Open in new tab", user gets redirected to login page in the new tab.












 I've completed a comprehensive audit and
   fixed 21 serializers across 4 files to
  prevent the is_active field from being
  accidentally set to false via API PATCH
  requests.
