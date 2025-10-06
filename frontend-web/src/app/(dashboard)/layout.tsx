'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { TopNav } from '@/components/layout/TopNav';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const token = sessionStorage.getItem('auth_token');
    if (!token) {
      router.push('/login');
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-school-primary-brandtint100">
      <TopNav />
      <main className="max-w-[1600px] mx-auto pt-8 px-8 pb-12">
        {children}
      </main>
    </div>
  );
}