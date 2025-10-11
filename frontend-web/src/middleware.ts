import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const hostname = request.headers.get('host') || '';
  const { pathname } = request.nextUrl;
  
  // Determine if it's a school subdomain
  const isSchoolDomain = 
    hostname.includes('.eskolhub.com') && 
    hostname !== 'eskolhub.com' && 
    hostname !== 'www.eskolhub.com';
  
  const isLocalSchool = hostname.includes('.localhost') && hostname !== 'localhost';
  
  const isSchool = isSchoolDomain || isLocalSchool;
  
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
  
  // PLATFORM DOMAIN RULES (www.eskolhub.com or eskolhub.com)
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