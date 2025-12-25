# E-Skolhub Frontend

Next.js-based frontend for the E-Skolhub multi-tenant school management system.

## Table of Contents

1. [Technology Stack](#technology-stack)
2. [Project Structure](#project-structure)
3. [Routing & Multi-Tenancy](#routing--multi-tenancy)
4. [Authentication](#authentication)
5. [API Integration](#api-integration)
6. [Components](#components)
7. [State Management](#state-management)
8. [Styling](#styling)
9. [Environment Variables](#environment-variables)
10. [Local Development](#local-development)
11. [Deployment](#deployment)
12. [Key Pages & Features](#key-pages--features)
13. [Troubleshooting](#troubleshooting)

---

## Technology Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| Next.js | 15.5.7 | React Framework |
| React | 19.1.0 | UI Library |
| TypeScript | 5.x | Type Safety |
| Tailwind CSS | 4.x | Styling |
| Radix UI | Latest | Accessible Components |
| Lucide React | Latest | Icons |
| Sonner | 2.x | Toast Notifications |
| Recharts | 2.x | Charts/Graphs |
| date-fns | 4.x | Date Utilities |

---

## Project Structure

```
frontend-web/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── layout.tsx               # Root layout
│   │   ├── page.tsx                 # Landing page
│   │   ├── globals.css              # Global styles
│   │   │
│   │   ├── login/                   # Platform admin login
│   │   │   └── page.tsx
│   │   │
│   │   ├── (platform)/              # Platform admin routes (grouped)
│   │   │   ├── layout.tsx           # Platform layout
│   │   │   ├── dashboard/           # Admin dashboard
│   │   │   ├── schools/             # School management
│   │   │   └── settings/            # Platform settings
│   │   │
│   │   ├── school/                  # School-specific routes
│   │   │   ├── layout.tsx           # School layout (sidebar)
│   │   │   ├── portal/              # Login page
│   │   │   ├── home/                # School dashboard
│   │   │   ├── students/            # Student management
│   │   │   ├── people/              # Staff & parents
│   │   │   │   ├── employees/
│   │   │   │   └── parents/
│   │   │   ├── academics/           # Academic management
│   │   │   │   ├── curricula/
│   │   │   │   ├── classrooms/
│   │   │   │   ├── subjects/
│   │   │   │   └── assessments/
│   │   │   ├── finance/             # Financial management
│   │   │   │   ├── fee-structures/
│   │   │   │   ├── invoices/
│   │   │   │   └── payments/
│   │   │   ├── branches/            # Branch management
│   │   │   ├── settings/            # School settings
│   │   │   └── profile/             # User profile
│   │   │
│   │   └── setup-password/          # Employee invite setup
│   │       └── [token]/
│   │           └── page.tsx
│   │
│   ├── components/                   # React components
│   │   ├── ui/                      # shadcn/ui components
│   │   │   ├── button.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── input.tsx
│   │   │   ├── table.tsx
│   │   │   └── ...
│   │   │
│   │   ├── school/                  # School-specific components
│   │   │   ├── SchoolLayout.tsx     # Main layout wrapper
│   │   │   ├── SchoolSidebar.tsx    # Navigation sidebar
│   │   │   ├── SchoolTopNav.tsx     # Top navigation bar
│   │   │   ├── AddStudentModal.tsx  # Student creation
│   │   │   ├── AddStaffModal.tsx    # Staff creation
│   │   │   ├── EditStaffModal.tsx   # Staff editing
│   │   │   └── ...
│   │   │
│   │   └── layout/                  # Layout components
│   │       └── TopNav.tsx
│   │
│   ├── contexts/                     # React contexts
│   │   └── ThemeContext.tsx         # Branding/theme context
│   │
│   ├── hooks/                        # Custom React hooks
│   │   └── useFinanceWebSocket.ts   # WebSocket for finance
│   │
│   ├── lib/                          # Utilities & services
│   │   ├── api.ts                   # API client
│   │   ├── context.ts               # Context utilities
│   │   ├── navigation-config.ts     # Sidebar navigation
│   │   ├── permissions.ts           # Permission helpers
│   │   ├── schoolService.ts         # School API service
│   │   ├── financeService.ts        # Finance API service
│   │   ├── pdf.ts                   # PDF generation
│   │   └── utils.ts                 # General utilities
│   │
│   ├── types/                        # TypeScript types
│   │   └── branding.ts              # Branding types
│   │
│   └── middleware.ts                # Next.js middleware (routing)
│
├── public/                           # Static assets
│   ├── logo.png
│   └── ...
│
├── package.json                      # Dependencies
├── tailwind.config.ts               # Tailwind configuration
├── next.config.ts                   # Next.js configuration
└── tsconfig.json                    # TypeScript configuration
```

---

## Routing & Multi-Tenancy

### URL Structure

E-Skolhub uses subdomain-based multi-tenancy:

| URL | Purpose |
|-----|---------|
| `eskolhub.com` | Platform landing page |
| `eskolhub.com/login` | Platform admin login |
| `eskolhub.com/dashboard` | Platform admin dashboard |
| `{school}.eskolhub.com` | School portal |
| `{school}.eskolhub.com/school/home` | School dashboard |
| `{school}.eskolhub.com/school/students` | Student management |

### Middleware Logic

The `middleware.ts` handles routing based on hostname:

```typescript
// src/middleware.ts
export function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || '';
  const { pathname } = request.nextUrl;

  // Platform routes (eskolhub.com, www.eskolhub.com)
  const isPlatformRoot = PLATFORM_HOSTNAMES.includes(hostname);

  // School subdomain routes (anything else)
  const isSchool = !isPlatformRoot;

  if (isSchool) {
    // Redirect root to school portal
    if (pathname === '/') {
      return NextResponse.redirect(new URL('/school/portal', request.url));
    }
    // Block platform routes on school subdomains
    if (pathname.startsWith('/dashboard')) {
      return NextResponse.redirect(new URL('/school/portal', request.url));
    }
  }

  if (!isSchool) {
    // Block school routes on platform domain
    if (pathname.startsWith('/school/')) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}
```

### Route Groups

- `(platform)/` - Platform admin routes (grouped, no URL prefix)
- `school/` - School-specific routes

---

## Authentication

### Token-Based Authentication

School users authenticate with tokens stored in `localStorage`:

```typescript
// Login flow
const response = await api.post('/api/school/auth/login/', {
  email,
  password
});

// Store token and user data
localStorage.setItem('auth_token', response.token);
localStorage.setItem('user', JSON.stringify(response.user));
localStorage.setItem('active_branch', JSON.stringify(response.branch));
localStorage.setItem('school_subdomain', subdomain);
```

### Auth Headers

The API client automatically includes auth headers:

```typescript
// src/lib/api.ts
const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Token ${localStorage.getItem('auth_token')}`,
  'X-Tenant': subdomain,
  'X-Branch': activeBranchId,
};
```

### Protected Routes

Pages check authentication on mount:

```typescript
useEffect(() => {
  const token = localStorage.getItem('auth_token');
  if (!token) {
    router.push('/school/portal');
    return;
  }
  fetchData();
}, []);
```

### Employee Invite Flow

1. Employee receives email with setup link
2. Navigate to `/setup-password/{token}`
3. Token validated via API
4. User sets password
5. Redirected to login

---

## API Integration

### API Client (`src/lib/api.ts`)

Centralized API client with automatic tenant handling:

```typescript
const API_BASE_URL = 'https://api.eskolhub.com';

export const api = {
  async get<T>(endpoint: string): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: getHeaders(),
    });

    if (response.status === 401) {
      handleUnauthorized();
    }

    return response.json();
  },

  async post<T>(endpoint: string, data?: unknown): Promise<T> {
    // Similar implementation
  },

  async patch<T>(endpoint: string, data?: unknown): Promise<T> {
    // Similar implementation
  },

  async delete<T>(endpoint: string): Promise<T> {
    // Similar implementation
  },

  async upload<T>(endpoint: string, formData: FormData): Promise<T> {
    // For file uploads (no Content-Type header)
  },
};
```

### Service Modules

Domain-specific API wrappers:

```typescript
// src/lib/schoolService.ts
export const schoolService = {
  async getStudents(params) {
    return api.get(`/api/school/students/?${queryString}`);
  },

  async createStudent(data) {
    return api.post('/api/school/students/create/', data);
  },

  async updateStudent(id, data) {
    return api.patch(`/api/school/students/${id}/update/`, data);
  },
};
```

### Error Handling

The API client extracts error messages from DRF responses:

```typescript
const extractErrorMessage = (errorData: unknown): string => {
  // Handle various DRF error formats:
  // { "error": "message" }
  // { "detail": "message" }
  // { "field_name": ["error1", "error2"] }
  // { "non_field_errors": ["error"] }
};
```

---

## Components

### UI Components (shadcn/ui)

Pre-built accessible components in `src/components/ui/`:

- `button.tsx` - Button variants
- `dialog.tsx` - Modal dialogs
- `dropdown-menu.tsx` - Dropdown menus
- `input.tsx` - Form inputs
- `table.tsx` - Data tables
- `select.tsx` - Select dropdowns
- `card.tsx` - Card containers
- `badge.tsx` - Status badges

### School Components

Custom components for school features:

#### `SchoolLayout.tsx`
Main layout wrapper with sidebar and top nav.

#### `SchoolSidebar.tsx`
Navigation sidebar with dynamic menu based on permissions.

#### `AddStudentModal.tsx`
Modal for creating new students with form validation.

#### `AddStaffModal.tsx`
Modal for creating employees with role selection (triggers invite email).

#### `EditStaffModal.tsx`
Modal for editing employee details.

### Component Patterns

```tsx
// Modal pattern with form
export default function AddStudentModal({ isOpen, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState(initialState);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/api/school/students/create/', formData);
      toast.success('Student created');
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          {/* Form fields */}
        </form>
      </DialogContent>
    </Dialog>
  );
}
```

---

## State Management

### Local State

Most components use React's built-in state:

```tsx
const [students, setStudents] = useState<Student[]>([]);
const [loading, setLoading] = useState(true);
const [selectedClass, setSelectedClass] = useState<string>('');
```

### Context API

Used for global state like theming:

```tsx
// src/contexts/ThemeContext.tsx
export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }) {
  const [branding, setBranding] = useState<SchoolBranding | null>(null);

  const refreshBranding = async () => {
    const data = await api.get('/api/school/settings/');
    setBranding(data);
    applyBrandingToCSS(data);
  };

  return (
    <ThemeContext.Provider value={{ branding, refreshBranding }}>
      {children}
    </ThemeContext.Provider>
  );
}
```

### localStorage Persistence

Auth and context stored in localStorage:

```typescript
// Stored keys
localStorage.getItem('auth_token');      // Auth token
localStorage.getItem('user');            // User object (JSON)
localStorage.getItem('active_branch');   // Active branch (JSON)
localStorage.getItem('school_subdomain'); // Current subdomain
localStorage.getItem('school_context');  // Context type
```

### Context Cleanup

On tenant mismatch, context is cleared:

```typescript
// src/lib/context.ts
export function validateAndCleanContext() {
  const storedSubdomain = localStorage.getItem('school_subdomain');
  const currentSubdomain = getCurrentSubdomain();

  if (storedSubdomain && storedSubdomain !== currentSubdomain) {
    // Clear all stored data
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    localStorage.removeItem('active_branch');
    localStorage.removeItem('school_subdomain');
  }
}
```

---

## Styling

### Tailwind CSS

Primary styling with Tailwind CSS 4.x:

```tsx
<button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
  Click me
</button>
```

### Dynamic School Branding

Schools can customize colors via settings:

```tsx
// Apply branding to CSS variables
const applyBranding = (settings: SchoolSettings) => {
  document.documentElement.style.setProperty('--primary-color', settings.primary_color);
  document.documentElement.style.setProperty('--secondary-color', settings.secondary_color);
  document.documentElement.style.setProperty('--accent-color', settings.accent_color);
};

// Usage in components
<div className="bg-[var(--primary-color)]">
  Branded content
</div>
```

### CSS Variables

Custom properties in `globals.css`:

```css
:root {
  --school-primary-purple: #623CA7;
  --school-accent-green: #D0E76A;
  /* ... */
}
```

### Component Variants

Using `class-variance-authority`:

```tsx
const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md text-sm font-medium",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        outline: "border border-input hover:bg-accent",
        ghost: "hover:bg-accent hover:text-accent-foreground",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 px-3",
        lg: "h-11 px-8",
      },
    },
  }
);
```

---

## Environment Variables

Create `.env.local` in the frontend-web directory:

```bash
# API URL
NEXT_PUBLIC_API_URL=https://api.eskolhub.com

# Optional: Analytics, etc.
NEXT_PUBLIC_GA_ID=
```

### Variable Access

```typescript
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.eskolhub.com';
```

---

## Local Development

### Prerequisites

- Node.js 20+
- npm or yarn

### Setup

1. **Install dependencies**
   ```bash
   cd frontend-web
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your settings
   ```

3. **Run development server**
   ```bash
   npm run dev
   ```

4. **Open browser**
   - Platform: http://localhost:3000
   - School: http://cgos.localhost:3000

### Local Subdomain Testing

Add to `/etc/hosts`:
```
127.0.0.1 localhost
127.0.0.1 cgos.localhost
127.0.0.1 minhaj.localhost
```

### Available Scripts

```bash
npm run dev      # Start development server (with Turbopack)
npm run build    # Production build
npm run start    # Start production server
npm run lint     # Run ESLint
```

---

## Deployment

### Railway Deployment

The frontend is deployed on Railway with auto-deploy from Git.

**Build Settings:**
- Build Command: `npm run build`
- Start Command: `npm run start`
- Node Version: 20

**Environment Variables:**
- `NEXT_PUBLIC_API_URL=https://api.eskolhub.com`
- `PORT` (auto-set by Railway)

### Custom Domain Setup

1. In Railway, add custom domain: `eskolhub.com`
2. Add wildcard domain: `*.eskolhub.com`
3. Configure DNS in Cloudflare:
   - `eskolhub.com` → Railway (CNAME)
   - `*.eskolhub.com` → Railway (CNAME)

### Production Build

```bash
npm run build
```

Output in `.next/` directory.

---

## Key Pages & Features

### Platform Admin Pages

#### `/login`
Platform administrator login with 2FA support.

#### `/dashboard`
Platform statistics:
- Total schools
- Active subscriptions
- Revenue metrics

#### `/schools`
School management:
- List all schools
- Create new schools
- View school details
- Manage subscriptions

### School Pages

#### `/school/portal`
School user login:
- Email/password login
- Branch selection (multi-branch)
- Forgot password flow

#### `/school/home`
School dashboard:
- Quick stats
- Recent activities
- Quick actions

#### `/school/students`
Student management:
- Student list with filters
- Add/edit students
- View student profiles
- Class assignments

#### `/school/people/employees`
Staff management:
- Employee list
- Add staff (sends invite)
- Edit staff details
- Role assignments

#### `/school/people/parents`
Parent management:
- Parent list
- Link parents to students
- Parent contact info

#### `/school/academics/*`
Academic management:
- Curricula setup
- Class creation
- Subject management
- Academic years/terms

#### `/school/finance/*`
Financial management:
- Fee structures
- Invoice generation
- Payment recording
- Receipt printing

#### `/school/settings`
School configuration:
- Branding (colors, logos)
- School information
- Security settings

#### `/setup-password/[token]`
Employee password setup:
- Token validation
- Password creation
- Redirect to login

---

## Troubleshooting

### Common Issues

#### 1. "Unauthorized" Redirect Loop
**Cause**: Token expired or invalid
**Solution**: Clear localStorage and re-login

```javascript
// In browser console
localStorage.clear();
location.reload();
```

#### 2. API CORS Errors
**Cause**: Backend CORS not configured
**Solution**: Ensure backend allows frontend origin

#### 3. Subdomain Not Working Locally
**Solution**: Update `/etc/hosts`:
```
127.0.0.1 cgos.localhost
```

#### 4. Build Failures
**Common causes**:
- TypeScript errors
- Missing dependencies
- Environment variables not set

```bash
# Check for type errors
npm run lint
npx tsc --noEmit
```

#### 5. Styling Not Applied
**Cause**: Tailwind CSS not processing
**Solution**: Restart dev server, check `tailwind.config.ts`

### Debug Tips

```typescript
// Log API requests
console.log('Request:', { endpoint, headers, body });

// Check localStorage
console.log('Token:', localStorage.getItem('auth_token'));
console.log('User:', localStorage.getItem('user'));
console.log('Branch:', localStorage.getItem('active_branch'));

// Check current tenant
console.log('Subdomain:', window.location.hostname.split('.')[0]);
```

### Browser DevTools

1. **Network Tab**: Check API requests/responses
2. **Application Tab**: View localStorage
3. **Console**: Check for JavaScript errors

---

## Code Conventions

### File Naming
- Components: `PascalCase.tsx`
- Utilities: `camelCase.ts`
- Pages: `page.tsx` (Next.js convention)

### Component Structure
```tsx
// Imports
import { useState, useEffect } from 'react';

// Types
interface Props {
  id: number;
}

// Component
export default function ComponentName({ id }: Props) {
  // State
  const [data, setData] = useState(null);

  // Effects
  useEffect(() => {}, []);

  // Handlers
  const handleClick = () => {};

  // Render
  return <div></div>;
}
```

### API Calls
```tsx
// Always use try-catch
try {
  const data = await api.get('/endpoint/');
  setData(data);
} catch (error) {
  toast.error(error.message);
} finally {
  setLoading(false);
}
```

---

## Contributing

1. Create feature branch
2. Make changes
3. Test locally
4. Run linter: `npm run lint`
5. Submit pull request

## License

Proprietary - E-Skolhub
