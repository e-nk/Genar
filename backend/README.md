# Genar Backend

Django-based REST API backend for the Genar multi-tenant school management system.

## Table of Contents

1. [Technology Stack](#technology-stack)
2. [Project Structure](#project-structure)
3. [Multi-Tenancy Architecture](#multi-tenancy-architecture)
4. [Django Applications](#django-applications)
5. [Authentication & Authorization](#authentication--authorization)
6. [API Endpoints](#api-endpoints)
7. [Database Schema](#database-schema)
8. [Environment Variables](#environment-variables)
9. [Local Development](#local-development)
10. [Deployment](#deployment)
11. [Background Tasks (Celery)](#background-tasks-celery)
12. [File Storage (Cloudflare R2)](#file-storage-cloudflare-r2)
13. [Email System](#email-system)
14. [Troubleshooting](#troubleshooting)

---

## Technology Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| Python | 3.12 | Runtime |
| Django | 5.2.6 | Web Framework |
| Django REST Framework | 3.16 | REST API |
| django-tenants | 3.9.0 | Multi-tenancy |
| PostgreSQL | 15+ | Database |
| Redis | 6+ | Cache & Message Broker |
| Celery | 5.5 | Background Tasks |
| Daphne | 4.2 | ASGI Server |
| Channels | 4.3 | WebSocket Support |

## Project Structure

```
backend/
├── apps/                          # Django applications
│   ├── academics/                 # Academic management
│   │   ├── models.py             # Curriculum, Class, Subject, AcademicYear
│   │   ├── views.py              # API views
│   │   ├── serializers.py        # DRF serializers
│   │   ├── urls.py               # URL routing
│   │   └── tasks.py              # Celery tasks
│   │
│   ├── assessments/              # Exams & grading
│   │   ├── models.py             # Exam, ExamScore, GradingPreset
│   │   └── ...
│   │
│   ├── attendance/               # Attendance tracking
│   │   ├── models.py             # AttendanceRecord
│   │   └── ...
│   │
│   ├── branches/                 # Multi-branch support
│   │   ├── models.py             # Branch model
│   │   ├── middleware.py         # Branch context middleware
│   │   └── authentication.py     # TokenAuthenticationWithBranch
│   │
│   ├── communication/            # Messaging (future)
│   │
│   ├── discipline/               # Discipline records (future)
│   │
│   ├── employees/                # Staff management
│   │   ├── models.py             # Employee, EmployeeInviteToken, StaffSubject
│   │   └── ...
│   │
│   ├── finance/                  # Financial management
│   │   ├── models.py             # FeeStructure, Invoice, Payment, Receipt
│   │   └── ...
│   │
│   ├── parents/                  # Parent/guardian management
│   │   ├── models.py             # Parent model
│   │   └── ...
│   │
│   ├── roles/                    # RBAC system
│   │   ├── models.py             # Role, Permission, StaffRole
│   │   └── ...
│   │
│   ├── settings/                 # School settings
│   │   ├── models.py             # SchoolSettings (branding, config)
│   │   ├── views.py              # Auth views, password setup
│   │   └── ...
│   │
│   ├── students/                 # Student management
│   │   ├── models.py             # Student, StudentClassHistory
│   │   └── ...
│   │
│   ├── superadmin/               # Platform administration
│   │   ├── models.py             # Organization, SuperAdminUser, OTPCode
│   │   ├── services.py           # EmailService (Resend)
│   │   ├── tasks.py              # Email background tasks
│   │   └── ...
│   │
│   └── tenants/                  # Multi-tenancy
│       ├── models.py             # School (TenantMixin), Domain
│       └── middleware.py         # CustomTenantMiddleware
│
├── config/                       # Project configuration
│   ├── settings.py              # Django settings
│   ├── urls.py                  # Tenant URL routing
│   ├── public_urls.py           # Public schema URLs
│   ├── asgi.py                  # ASGI application
│   ├── wsgi.py                  # WSGI application
│   ├── celery.py                # Celery configuration
│   └── storage_backends.py      # Cloudflare R2 storage
│
├── templates/                    # HTML templates (emails, PDFs)
├── static/                       # Static files
├── requirements.txt              # Python dependencies
├── nixpacks.toml                # Railway build config
└── manage.py                    # Django management
```

---

## Multi-Tenancy Architecture

### How It Works

Genar uses **django-tenants** for schema-based multi-tenancy:

1. **Public Schema** (`public`): Contains platform-wide models
   - `Organization` - School registration data
   - `SuperAdminUser` - Platform administrators
   - `BillingTransaction` - Subscription payments
   - `School` - Tenant model (creates schemas)
   - `Domain` - Maps subdomains to tenants

2. **Tenant Schemas** (e.g., `cgos`, `minhaj`): Each school's isolated data
   - Students, Employees, Parents
   - Academic data, Assessments
   - Financial records
   - Settings, Roles

### Tenant Resolution

The `CustomTenantMiddleware` resolves tenants via:

1. **Subdomain**: `cgos.genar.app` → `cgos` schema
2. **X-Tenant Header**: For API calls from `api.genar.app`

```python
# Example: API request with X-Tenant header
fetch('https://api.genar.app/api/school/students/', {
    headers: {
        'Authorization': 'Token xxx',
        'X-Tenant': 'cgos'
    }
})
```

### Schema Configuration

In `settings.py`:

```python
SHARED_APPS = [
    'django_tenants',
    'apps.superadmin',
    'apps.tenants',
    # ... Django apps
]

TENANT_APPS = [
    'apps.branches',
    'apps.students',
    'apps.employees',
    # ... school-specific apps
]

TENANT_MODEL = "tenants.School"
TENANT_DOMAIN_MODEL = "tenants.Domain"
```

---

## Django Applications

### Shared Apps (Public Schema)

#### `apps.superadmin`
Platform administration for managing schools.

**Models:**
- `Organization` - School registration, subscription, limits
- `SuperAdminUser` - Platform admin with 2FA support
- `PlatformRevenue` - Commission tracking (2.5%)
- `BillingTransaction` - Subscription payments
- `OTPCode` - Email OTP for 2FA

#### `apps.tenants`
Multi-tenancy infrastructure.

**Models:**
- `School` - Tenant model (creates PostgreSQL schema)
- `Domain` - Maps domains to schools

### Tenant Apps (Per-School Schema)

#### `apps.branches`
Multi-branch/campus support.

**Models:**
- `Branch` - Campus/section with branding, settings

#### `apps.students`
Student lifecycle management.

**Models:**
- `Student` - Full student profile
- `StudentClassHistory` - Class progression tracking

#### `apps.employees`
Staff management.

**Models:**
- `Employee` - Staff profile
- `EmployeeStudent` - Parent-student relationships
- `EmployeeInviteToken` - Email invite system
- `StaffSubject` - Teacher subject assignments

#### `apps.parents`
Parent/guardian management.

**Models:**
- `Parent` - Parent profile (links to Employee for staff parents)

#### `apps.academics`
Academic structure.

**Models:**
- `Curriculum` - Educational curriculum (CBC, 8-4-4, etc.)
- `Class` - Classroom/grade
- `Subject` - Subjects per curriculum
- `AcademicYear` - School years
- `AcademicTerm` - Terms/semesters
- `AssessmentType` - Exam types per curriculum

#### `apps.assessments`
Examination and grading.

**Models:**
- `Exam` - Examination setup
- `ExamSubject` - Subjects in exam
- `ExamScore` - Student scores
- `GradingPreset` - Grading configuration

#### `apps.finance`
Financial management.

**Models:**
- `FeeStructure` - Fee templates
- `FeeItem` - Individual fee items
- `Invoice` - Student invoices
- `Payment` - Payment records
- `Receipt` - Payment receipts
- `PaymentMethod` - Payment channels

#### `apps.attendance`
Attendance tracking.

**Models:**
- `AttendanceRecord` - Daily attendance

#### `apps.roles`
Role-based access control.

**Models:**
- `Role` - Custom roles
- `Permission` - Granular permissions
- `StaffRole` - User-role assignments

#### `apps.settings`
School configuration.

**Models:**
- `SchoolSettings` - Branding, contact info, security settings

---

## Authentication & Authorization

### Authentication Methods

1. **Token Authentication** (School Users)
   ```
   Authorization: Token <token>
   X-Tenant: <subdomain>
   X-Branch: <branch_id>  # Optional, for multi-branch
   ```

2. **Cookie Authentication** (Platform Admin)
   - Session-based with CSRF protection

3. **2FA Support**
   - Email OTP
   - Authenticator app (TOTP)

### Authorization Flow

```
Request → Tenant Middleware → Auth Middleware → Permission Check → View
```

### Custom Authentication Classes

```python
# config/settings.py
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'apps.branches.authentication.TokenAuthenticationWithBranch',
        'apps.superadmin.authentication.CookieTokenAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ],
}
```

### Employee Invite System

1. Admin creates employee with role
2. System generates `EmployeeInviteToken`
3. Email sent via Resend API with setup link
4. Employee sets password at `/setup-password/{token}`

---

## API Endpoints

### Base URLs
- **Production**: `https://api.genar.app`
- **Local**: `http://localhost:8000`

### Platform Admin API (`/api/superadmin/`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/login/` | Admin login |
| POST | `/verify-otp/` | 2FA verification |
| GET | `/organizations/` | List schools |
| POST | `/organizations/` | Create school |
| GET | `/dashboard/stats/` | Platform statistics |

### School API (`/api/school/`)

#### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/login/` | School user login |
| POST | `/auth/logout/` | Logout |
| GET | `/auth/me/` | Current user info |
| POST | `/auth/validate-invite-token/` | Validate invite token |
| POST | `/auth/setup-password/` | Set password via invite |

#### Students (`/api/school/students/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | List students |
| POST | `/create/` | Create student |
| GET | `/{id}/` | Student details |
| PATCH | `/{id}/update/` | Update student |
| POST | `/{id}/move-classroom/` | Change class |

#### Employees (`/api/school/employees/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | List employees |
| POST | `/create/` | Create employee (sends invite) |
| GET | `/{id}/` | Employee details |
| PATCH | `/{id}/update/` | Update employee |
| POST | `/{id}/assign-role/` | Assign role |
| POST | `/{id}/resend-invite/` | Resend invite email |

#### Academics (`/api/school/academics/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/curricula/` | List curricula |
| GET | `/classrooms/` | List classes |
| GET | `/subjects/` | List subjects |
| GET | `/academic-years/` | List academic years |

#### Finance (`/api/school/finance/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/fee-structures/` | List fee structures |
| POST | `/invoices/generate/` | Generate invoices |
| GET | `/payments/` | List payments |
| POST | `/receipts/create/` | Create receipt |

#### Assessments (`/api/school/assessments/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/exams/` | List exams |
| POST | `/exams/create/` | Create exam |
| POST | `/exams/{id}/scores/` | Submit scores |

---

## Database Schema

### Public Schema Tables

```sql
-- organizations (School registration)
CREATE TABLE organizations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200),
    code VARCHAR(50) UNIQUE,
    subdomain VARCHAR(50) UNIQUE,
    plan VARCHAR(20),
    status VARCHAR(20),
    max_students INTEGER,
    created_at TIMESTAMP
);

-- schools (Tenant model - creates schemas)
CREATE TABLE schools (
    id SERIAL PRIMARY KEY,
    schema_name VARCHAR(63) UNIQUE,
    organization_id INTEGER,
    name VARCHAR(200),
    code VARCHAR(50) UNIQUE
);

-- domains (URL mapping)
CREATE TABLE tenants_domain (
    id SERIAL PRIMARY KEY,
    domain VARCHAR(253) UNIQUE,
    tenant_id INTEGER REFERENCES schools(id),
    is_primary BOOLEAN
);
```

### Tenant Schema Tables (per school)

```sql
-- students
CREATE TABLE students (
    id SERIAL PRIMARY KEY,
    branch_id INTEGER REFERENCES branches(id),
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    admission_number VARCHAR(50) UNIQUE,
    current_class_id INTEGER,
    status VARCHAR(20),
    ...
);

-- employees
CREATE TABLE employees (
    id SERIAL PRIMARY KEY,
    branch_id INTEGER REFERENCES branches(id),
    user_id INTEGER,  -- Links to auth_user
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    email VARCHAR(254),
    ...
);

-- (See models.py files for complete schemas)
```

---

## Environment Variables

Create a `.env` file in the backend directory:

```bash
# Django
SECRET_KEY=your-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1,api.genar.app

# Database (Railway PostgreSQL)
DATABASE_URL=postgresql://user:password@host:port/database

# Redis (Railway)
REDIS_URL=redis://default:password@host:port

# Email (Resend)
RESEND_API_KEY=re_xxxxxxxxxxxx
DEFAULT_FROM_EMAIL=noreply@genar.app

# Frontend Domain (for email links)
FRONTEND_BASE_DOMAIN=genar.app

# Cloudflare R2 Storage
R2_ACCESS_KEY_ID=your-access-key
R2_SECRET_ACCESS_KEY=your-secret-key
R2_BUCKET_NAME=genar-media
R2_ENDPOINT_URL=https://xxxxx.r2.cloudflarestorage.com
R2_PUBLIC_URL=https://storage.genar.app
```

### Railway Environment Variables

Set these in Railway dashboard for each service:

**Backend Service:**
- All variables from `.env` above
- `PORT` (auto-set by Railway)

**Worker Service:**
- Same as backend
- `CELERY_WORKER=true` (optional, for detection)

---

## Local Development

### Prerequisites

- Python 3.12+
- PostgreSQL 15+
- Redis 6+

### Setup

1. **Create virtual environment**
   ```bash
   cd backend
   python -m venv env
   source env/bin/activate  # Linux/Mac
   # or: env\Scripts\activate  # Windows
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your settings
   ```

4. **Create database**
   ```bash
   createdb genar_dev
   ```

5. **Run migrations**
   ```bash
   # Migrate shared apps (public schema)
   python manage.py migrate_schemas --shared

   # Migrations are auto-applied to tenant schemas
   ```

6. **Create super admin**
   ```bash
   python manage.py shell
   ```
   ```python
   from django.contrib.auth.models import User
   from apps.superadmin.models import SuperAdminUser

   user = User.objects.create_user(
       username='admin@example.com',
       email='admin@example.com',
       password='your-password',
       first_name='Admin',
       last_name='User'
   )
   user.is_staff = True
   user.is_superuser = True
   user.save()

   SuperAdminUser.objects.create(
       user=user,
       is_super_admin=True
   )
   ```

7. **Run development server**
   ```bash
   python manage.py runserver
   ```

### Local Tenant Testing

Add to `/etc/hosts`:
```
127.0.0.1 localhost
127.0.0.1 cgos.localhost
127.0.0.1 minhaj.localhost
```

Access schools at:
- `http://cgos.localhost:8000`
- `http://minhaj.localhost:8000`

---

## Deployment

### Railway Configuration

**Build Configuration** (`nixpacks.toml`):
```toml
[phases.setup]
nixPkgs = ['python312', 'postgresql', 'wkhtmltopdf']

[phases.install]
cmds = ['pip install -r requirements.txt']

[phases.build]
cmds = [
    'mkdir -p /app/staticfiles',
    'python manage.py collectstatic --noinput',
    'python manage.py migrate_schemas --shared --noinput'
]

[start]
cmd = 'daphne -b 0.0.0.0 -p $PORT config.asgi:application'
```

### Services on Railway

1. **genar-backend**
   - Start command: `daphne -b 0.0.0.0 -p $PORT config.asgi:application`
   - Custom domain: `api.genar.app`

2. **genar-worker** (Celery)
   - Start command: `celery -A config worker -l info`

3. **genar-beat** (Celery Beat - optional)
   - Start command: `celery -A config beat -l info`

4. **genar-email-worker**
   - Dedicated worker for email tasks

### Database Migrations

For tenant schema migrations:
```bash
# Create migration
python manage.py makemigrations app_name

# Apply to all schemas
python manage.py migrate_schemas

# Apply to specific tenant
python manage.py tenant_command migrate --schema=cgos
```

---

## Background Tasks (Celery)

### Configuration

```python
# config/celery.py
import os
from celery import Celery

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

app = Celery('genar')
app.config_from_object('django.conf:settings', namespace='CELERY')
app.autodiscover_tasks()
```

### Task Examples

```python
# apps/academics/tasks.py
from celery import shared_task
from django_tenants.utils import schema_context

@shared_task
def process_scheduled_assessments():
    """Process scheduled assessments across all tenants."""
    from apps.tenants.models import School

    for tenant in School.objects.exclude(schema_name='public'):
        with schema_context(tenant.schema_name):
            # Process assessments for this school
            pass
```

### Running Workers

```bash
# Start worker
celery -A config worker -l info

# Start beat scheduler
celery -A config beat -l info

# Combined (development)
celery -A config worker -B -l info
```

### Scheduled Tasks

```python
# config/settings.py
CELERY_BEAT_SCHEDULE = {
    'process-scheduled-assessments': {
        'task': 'apps.academics.tasks.process_scheduled_assessments',
        'schedule': 60.0,  # Every minute
    },
}
```

---

## File Storage (Cloudflare R2)

### Configuration

```python
# config/storage_backends.py
from storages.backends.s3boto3 import S3Boto3Storage

class CloudflareR2Storage(S3Boto3Storage):
    bucket_name = settings.R2_BUCKET_NAME
    endpoint_url = settings.R2_ENDPOINT_URL
    access_key = settings.R2_ACCESS_KEY_ID
    secret_key = settings.R2_SECRET_ACCESS_KEY
    custom_domain = 'storage.genar.app'
    querystring_auth = False
```

### Usage in Models

```python
from config.storage_backends import CloudflareR2Storage

class Branch(models.Model):
    logo = models.ImageField(
        storage=CloudflareR2Storage(),
        upload_to='school/branches/',
        null=True,
        blank=True
    )
```

### Public Access

Files are publicly accessible at:
```
https://storage.genar.app/{path}
```

---

## Email System

### Resend API Integration

```python
# apps/superadmin/services.py
import resend
from django.conf import settings

resend.api_key = settings.RESEND_API_KEY

class EmailService:
    @staticmethod
    def send_employee_invite_email(to_email, employee_name, setup_url, school_name):
        params = {
            "from": settings.DEFAULT_FROM_EMAIL,
            "to": [to_email],
            "subject": f"You're Invited to {school_name}",
            "html": f"<html>...</html>",
        }
        resend.Emails.send(params)
```

### Email Types

- **Employee Invite**: Setup password link
- **Password Reset**: Reset link with OTP
- **School Welcome**: New school onboarding

---

## Troubleshooting

### Common Issues

#### 1. Tenant Not Found
```
TenantNotFoundError: No tenant found for hostname
```
**Solution**: Ensure domain exists in `tenants_domain` table or use `X-Tenant` header.

#### 2. Schema Does Not Exist
```
ProgrammingError: schema "xyz" does not exist
```
**Solution**: Create tenant via admin or API, which auto-creates schema.

#### 3. Celery Tasks Not Running
**Solution**:
- Check Redis connection
- Ensure worker is running
- Use `schema_context` for tenant-specific tasks

#### 4. R2 Upload Failing
**Solution**:
- Verify R2 credentials
- Check bucket permissions
- Ensure public access is configured in Cloudflare

### Debug Commands

```bash
# Django shell with tenant context
python manage.py tenant_command shell --schema=cgos

# List all tenants
python manage.py shell
>>> from apps.tenants.models import School
>>> School.objects.all()

# Check migrations status
python manage.py showmigrations --schema=cgos
```

### Logs

On Railway, view logs via:
- Railway dashboard → Service → Logs
- `railway logs` CLI command

---

## Contributing

1. Create feature branch
2. Make changes
3. Run tests (when available)
4. Submit pull request

## License

Proprietary - Genar




python manage.py shell

  Then run this Python code:

from django.contrib.auth.models import User
  from apps.superadmin.models import SuperAdminUser

  user = User.objects.create_user(
      username='gatenlabs@gmail.com',
      email='gatenlabs@gmail.com',
      password='3GAGHa!',
      first_name='Gaten',
      last_name='Labs'
  )
  user.is_staff = True
  user.is_superuser = True
  user.save()

  SuperAdminUser.objects.create(
      user=user,
      is_super_admin=True
  )

  print(f"Super admin created: {user.email}")