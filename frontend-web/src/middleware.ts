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
    // Block access to platform routes
    if (pathname.startsWith('/dashboard') || 
        pathname.startsWith('/schools') || 
        pathname.startsWith('/settings')) {
      return NextResponse.redirect(new URL('/portal', request.url));
    }
    
    // Redirect /login to /portal on school subdomains
    if (pathname === '/login') {
      return NextResponse.redirect(new URL('/portal', request.url));
    }
    
    // Allow school routes
    if (pathname === '/portal' || 
        pathname === '/home' || 
        pathname.startsWith('/home/') ||
        pathname === '/') {
      return NextResponse.next();
    }
  }
  
  // PLATFORM DOMAIN RULES
  if (!isSchool) {
    // Block access to school routes
    if (pathname === '/portal' || pathname === '/home' || pathname.startsWith('/home/')) {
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