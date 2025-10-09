'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAppContext } from '@/lib/context';

export default function HomePage() {
  const router = useRouter();
  
  useEffect(() => {
    const context = getAppContext();
    const token = sessionStorage.getItem('auth_token');
    const schoolContext = sessionStorage.getItem('school_context');
    
    if (context === 'school') {
      // School subdomain
      if (token && schoolContext === 'school') {
        router.replace('/home');
      } else {
        router.replace('/portal');
      }
    } else {
      // Platform domain
      if (token && schoolContext !== 'school') {
        router.replace('/dashboard');
      } else {
        router.replace('/login');
      }
    }
  }, [router]);
  
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-600">Redirecting...</p>
      </div>
    </div>
  );
}