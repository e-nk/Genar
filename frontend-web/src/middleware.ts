import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Define all primary platform hostnames (including the new .app)
const PLATFORM_HOSTNAMES = [
  'eskolhub.com',
  'www.eskolhub.com',
  'eskolhub.app', // New primary domain
  'www.eskolhub.app', // New primary domain
];

export function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || '';
  const { pathname } = request.nextUrl;
  
  // --- UPDATED LOGIC FOR DUAL DOMAIN SUPPORT ---
  
  // 1. Determine if it's the root platform domain (production or local)
  const isLocalhost = hostname.includes('localhost');
  const isLocalPlatform = hostname === 'localhost' || hostname.startsWith('localhost:');
  
  const isPlatformRoot = PLATFORM_HOSTNAMES.includes(hostname) || isLocalPlatform;

  // 2. Determine if it's a school subdomain. 
  // Any host that is not explicitly a platform root is considered a school subdomain 
  // (e.g., school.eskolhub.com, school.eskolhub.app, or school.localhost)
  const isSchool = !isPlatformRoot;
  
  // --- END UPDATED LOGIC ---
  
  // SCHOOL SUBDOMAIN RULES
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
    
    // Block access to platform routes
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
  
  // PLATFORM DOMAIN RULES (www.eskolhub.com, eskolhub.app, etc.)
  if (!isSchool) {
    // Block access to school routes on platform domain
    if (pathname.startsWith('/school/')) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    
    // Redirect old /portal to /login on platform
    if (pathname === '/portal') {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    
    // Allow platform routes
    return NextResponse.next();
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|logo.png).*)',
  ],
};