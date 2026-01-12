import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Landing page hostnames (main domain - shows marketing/landing page)
const LANDING_HOSTNAMES = [
  'genar.app',
  'www.genar.app',
];

// Platform admin hostnames (admin subdomain - shows admin dashboard)
const ADMIN_HOSTNAMES = [
  'admin.genar.app',
];

export function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || '';
  const { pathname } = request.nextUrl;

  // --- DOMAIN TYPE DETECTION ---

  // Check for localhost environments
  const isLocalhost = hostname.includes('localhost');
  const isLocalPlatform = hostname === 'localhost' || hostname.startsWith('localhost:');
  const isLocalAdmin = hostname === 'admin.localhost' || hostname.startsWith('admin.localhost:');

  // Determine domain type
  const isLandingPage = LANDING_HOSTNAMES.includes(hostname) || isLocalPlatform;
  const isPlatformAdmin = ADMIN_HOSTNAMES.includes(hostname) || isLocalAdmin;
  const isSchool = !isLandingPage && !isPlatformAdmin;

  // --- LANDING PAGE RULES (genar.app, www.genar.app) ---
  if (isLandingPage) {
    // Allow landing page and public routes
    if (pathname === '/' || pathname === '/about' || pathname === '/pricing' || pathname === '/contact') {
      return NextResponse.next();
    }

    // Block admin and school routes - redirect to landing page
    if (pathname.startsWith('/dashboard') ||
        pathname.startsWith('/schools') ||
        pathname === '/settings' ||
        pathname.startsWith('/school/')) {
      return NextResponse.redirect(new URL('/', request.url));
    }

    // Redirect /login to admin subdomain
    if (pathname === '/login') {
      return NextResponse.redirect(new URL('https://admin.genar.app/login'));
    }

    return NextResponse.next();
  }

  // --- PLATFORM ADMIN RULES (admin.genar.app) ---
  if (isPlatformAdmin) {
    // Block school routes on admin subdomain
    if (pathname.startsWith('/school/')) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    // Redirect old /portal to /login
    if (pathname === '/portal') {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    // Redirect root to login or dashboard
    if (pathname === '/') {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    // Allow platform admin routes
    return NextResponse.next();
  }

  // --- SCHOOL SUBDOMAIN RULES ({school}.genar.app) ---
  if (isSchool) {
    // Redirect root to school portal
    if (pathname === '/') {
      return NextResponse.redirect(new URL('/school/portal', request.url));
    }

    // Redirect old /portal to new /school/portal
    if (pathname === '/portal') {
      return NextResponse.redirect(new URL('/school/portal', request.url));
    }

    // Redirect old /home to new /school/home
    if (pathname === '/home' || pathname.startsWith('/home/')) {
      const newPath = pathname.replace('/home', '/school/home');
      return NextResponse.redirect(new URL(newPath, request.url));
    }

    // Block access to platform admin routes on school subdomain
    if (pathname.startsWith('/dashboard') ||
        pathname.startsWith('/schools') ||
        pathname === '/settings' ||
        pathname === '/login') {
      return NextResponse.redirect(new URL('/school/portal', request.url));
    }

    // Allow all /school/* routes
    if (pathname.startsWith('/school/')) {
      return NextResponse.next();
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|logo.png).*)',
  ],
};