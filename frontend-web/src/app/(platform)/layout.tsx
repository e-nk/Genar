'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { TopNav } from '@/components/layout/TopNav';
import { getAppContext } from '@/lib/context';

export const dynamic = 'force-dynamic';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const context = getAppContext();
  
  useEffect(() => {
    setMounted(true);
  }, []);
  
  useEffect(() => {
    if (!mounted) return;
    
    // Ensure we're on a platform domain
    if (context === 'school') {
      router.push('/portal'); // Redirect school subdomains to school login
      return;
    }
    
    // Check authentication
    const token = sessionStorage.getItem('auth_token');
    if (!token) {
      router.push('/login');
    }
  }, [mounted, router, context]);
  
  if (!mounted) {
    return null;
  }
  
  return (
    <div className="min-h-screen bg-school-primary-brandtint100">
      <TopNav />
      <main className="max-w-[1600px] mx-auto pt-8 px-8 pb-12">
        {children}
      </main>
    </div>
  );
}