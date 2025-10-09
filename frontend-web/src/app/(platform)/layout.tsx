'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { TopNav } from '@/components/layout/TopNav';

// Force dynamic rendering
export const dynamic = 'force-dynamic';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    
    const token = sessionStorage.getItem('auth_token');
    if (!token) {
      router.push('/login');
    }
  }, [mounted, router]);

  // Don't render until mounted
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