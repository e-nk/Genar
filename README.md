# E-Skolhub - Multi-Tenant School Management System

E-Skolhub is a comprehensive, multi-tenant SaaS platform for school management. It enables schools to manage students, employees, academics, finance, attendance, and more through a modern web interface.

## Project Overview

| Component | Technology | Hosting |
|-----------|------------|---------|
| Backend API | Django 5.2 + Django REST Framework | Railway |
| Frontend | Next.js 15 + React 19 + TypeScript | Railway |
| Database | PostgreSQL (with django-tenants) | Railway |
| Cache/Queue | Redis | Railway |
| File Storage | Cloudflare R2 | Cloudflare |
| Email Service | Resend API | - |
| Domain/DNS | Cloudflare | Cloudflare |

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLOUDFLARE                               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │  DNS/Proxy  │  │  R2 Storage │  │  Domain: eskolhub.com   │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                          RAILWAY                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────────────┐  │
│  │   Frontend   │  │   Backend    │  │   Worker Services     │  │
│  │   (Next.js)  │  │   (Django)   │  │   (Celery + Beat)     │  │
│  └──────────────┘  └──────────────┘  └───────────────────────┘  │
│                              │                                   │
│         ┌────────────────────┼────────────────────┐             │
│         ▼                    ▼                    ▼             │
│  ┌──────────────┐     ┌──────────────┐     ┌──────────────┐    │
│  │  PostgreSQL  │     │    Redis     │     │ Email Worker │    │
│  │  (Tenants)   │     │ (Cache/Queue)│     │   (Resend)   │    │
│  └──────────────┘     └──────────────┘     └──────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```

## Multi-Tenant Architecture

E-Skolhub uses **schema-based multi-tenancy** via `django-tenants`:

- **Public Schema**: Stores platform-wide data (Organizations, SuperAdminUsers, Billing)
- **Tenant Schemas**: Each school gets its own PostgreSQL schema with isolated data

### URL Structure

| URL Pattern | Purpose |
|-------------|---------|
| `eskolhub.com` | Platform landing/admin |
| `{school}.eskolhub.com` | School-specific portal |
| `api.eskolhub.com` | Backend API (uses X-Tenant header) |
| `storage.eskolhub.com` | R2 storage public URL |

## Directory Structure

```
E-Skolhub-dev/
├── backend/                 # Django Backend API
│   ├── apps/               # Django applications
│   │   ├── academics/      # Curricula, classes, subjects
│   │   ├── assessments/    # Exams, grades, report cards
│   │   ├── attendance/     # Student/staff attendance
│   │   ├── branches/       # Multi-branch support
│   │   ├── employees/      # Staff management
│   │   ├── finance/        # Invoicing, payments, fees
│   │   ├── parents/        # Parent/guardian management
│   │   ├── roles/          # RBAC permissions
│   │   ├── settings/       # School settings, branding
│   │   ├── students/       # Student management
│   │   ├── superadmin/     # Platform administration
│   │   └── tenants/        # Multi-tenancy models
│   ├── config/             # Django settings, URLs, ASGI
│   └── requirements.txt    # Python dependencies
│
├── frontend-web/           # Next.js Frontend
│   ├── src/
│   │   ├── app/           # Next.js App Router pages
│   │   ├── components/    # React components
│   │   ├── contexts/      # React contexts
│   │   ├── hooks/         # Custom React hooks
│   │   ├── lib/           # Utilities, API client
│   │   └── types/         # TypeScript types
│   └── package.json       # Node dependencies
│
├── eskolhub-types/         # Shared TypeScript types
└── claude-ai_instructions/ # Development guidelines
```

## Quick Links

- **Backend Documentation**: [/backend/README.md](./backend/README.md)
- **Frontend Documentation**: [/frontend-web/README.md](./frontend-web/README.md)

## Key Features

### Platform Level (Super Admin)
- Organization/School management
- Subscription & billing management
- Platform revenue tracking (2.5% commission)
- Super admin 2FA authentication

### School Level
- **Student Management**: Enrollment, profiles, class assignments
- **Employee Management**: Staff profiles, role assignments, invite system
- **Academic Management**: Curricula, classes, subjects, timetables
- **Assessment System**: Exams, grading presets, report cards
- **Finance Module**: Fee structures, invoicing, payments, receipts
- **Attendance Tracking**: Student and staff attendance
- **Parent Portal**: Parent accounts linked to students
- **Role-Based Access Control**: Custom roles and permissions
- **Multi-Branch Support**: Manage multiple campuses/branches

## Account Credentials

### Platform Admin
- **Email**: eskolhub@gmail.com
- **Services**: Railway, Cloudflare

### Production URLs
- **Frontend**: https://eskolhub.com
- **API**: https://api.eskolhub.com
- **Storage**: https://storage.eskolhub.com

## Getting Started

### Prerequisites
- Python 3.12+
- Node.js 20+
- PostgreSQL 15+
- Redis

### Development Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd E-Skolhub-dev
   ```

2. **Backend Setup** (see [backend/README.md](./backend/README.md))
   ```bash
   cd backend
   python -m venv env
   source env/bin/activate
   pip install -r requirements.txt
   # Configure .env file
   python manage.py migrate_schemas --shared
   python manage.py runserver
   ```

3. **Frontend Setup** (see [frontend-web/README.md](./frontend-web/README.md))
   ```bash
   cd frontend-web
   npm install
   # Configure .env.local file
   npm run dev
   ```

## Environment Variables

See detailed documentation in each component's README:
- Backend: [backend/README.md](./backend/README.md#environment-variables)
- Frontend: [frontend-web/README.md](./frontend-web/README.md#environment-variables)

## Deployment

The application is deployed on **Railway** with the following services:

1. **eskolhub-backend** - Django API server (Daphne/ASGI)
2. **eskolhub-frontend** - Next.js application
3. **eskolhub-worker** - Celery worker for background tasks
4. **eskolhub-email-worker** - Email processing worker
5. **PostgreSQL** - Database service
6. **Redis** - Cache and message broker

See component-specific READMEs for detailed deployment instructions.

## Support & Contact

For questions or support, contact the development team at eskolhub@gmail.com.

---

**Note**: This documentation is intended for developers taking over the project. Please read the component-specific documentation for detailed information.
