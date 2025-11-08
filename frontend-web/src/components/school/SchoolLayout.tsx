'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import SchoolTopNav from './SchoolTopNav';
import SchoolSidebar from './SchoolSidebar';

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
    // Check authentication
    const token = sessionStorage.getItem('auth_token');
    const context = sessionStorage.getItem('school_context');
    const userStr = sessionStorage.getItem('user');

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
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
		<div className="min-h-screen bg-gray-50">
			<SchoolTopNav />
			<div className="flex">
				<SchoolSidebar />
				<main className="flex-1 p-8 max-w-[1600px] mx-auto">  {/* ADD max-w and mx-auto */}
					{children}
				</main>
			</div>
		</div>
	);
}