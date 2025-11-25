'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import SchoolTopNav from './SchoolTopNav';
import SchoolSidebar from './SchoolSidebar';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { validateTenantIsolation } from '@/lib/context';
import { ConfirmProvider } from '@/components/ui/confirm-dialog';

interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
}

export default function SchoolLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // IMPORTANT: Validate tenant isolation first to prevent cross-subdomain auth issues
    validateTenantIsolation();

    // Check authentication
    const token = localStorage.getItem('auth_token');
    const context = localStorage.getItem('school_context');
    const userStr = localStorage.getItem('user');

    if (!token || context !== 'school') {
      router.push('/school/portal');
      return;
    }

    if (userStr) {
      try {
        setUser(JSON.parse(userStr));
      } catch (e) {
        console.error('Failed to parse user data:', e);
        router.push('/school/portal');
        return;
      }
    }

    setLoading(false);
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <ThemeProvider>
      <ConfirmProvider>
        <div className="min-h-screen bg-gray-50">
          {/* Top Navigation */}
          <SchoolTopNav />

          {/* Main Layout Container */}
          <div className="flex h-[calc(100vh-64px)]">
            {/* Sidebar - Fixed to viewport, No Scroll */}
            <SchoolSidebar />

            {/* Main Content Area - Only this scrolls */}
            <main className="flex-1 overflow-y-auto bg-gray-50">
              <div className="w-full max-w-[1600px] mx-auto px-6 lg:px-8 py-6 lg:py-8">
                {children}
              </div>
            </main>
          </div>
        </div>
      </ConfirmProvider>
    </ThemeProvider>
  );
}