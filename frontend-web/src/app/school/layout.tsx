'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { api } from '@/lib/api';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getAppContext, getSchoolSubdomain } from '@/lib/context';

export default function SchoolLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(null);
  const subdomain = getSchoolSubdomain();
  const context = getAppContext();
  
  useEffect(() => {
    setMounted(true);
  }, []);
  
  useEffect(() => {
    if (!mounted) return;
    
    // Ensure we're on a school subdomain
    if (context !== 'school') {
      router.push('/login'); // Redirect to platform login
      return;
    }
    
    // Check authentication
    const token = sessionStorage.getItem('auth_token');
    if (!token && pathname !== '/portal') {
      router.push('/portal'); // Redirect to school login
      return;
    }
    
    // Load user data if logged in
    if (token) {
      const userData = sessionStorage.getItem('user');
      if (userData) {
        setUser(JSON.parse(userData));
      }
    }
  }, [mounted, router, context, pathname]);
  
  const handleLogout = async () => {
    try {
      await api.post('/api/school/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      sessionStorage.clear();
      router.push('/portal');
    }
  };
  
  if (!mounted) return null;
  
  // Don't show nav on login page
  if (pathname === '/portal') {
    return <>{children}</>;
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      {/* School Nav */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-school-primary-violet">
                {subdomain?.toUpperCase() || 'SCHOOL'}
              </h1>
              {user && (
                <p className="text-sm text-gray-600">
                  {user.first_name} {user.last_name} • {user.role}
                </p>
              )}
            </div>
            
            <Button
              onClick={handleLogout}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </nav>
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}