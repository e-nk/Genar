'use client';

import { usePathname } from 'next/navigation';
import SchoolLayout from '@/components/school/SchoolLayout';

export default function SchoolRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  
  // Don't show layout on login page
  if (pathname === '/school/portal') {
    return <>{children}</>;
  }
  
  // Show layout for all other school pages
  return <SchoolLayout>{children}</SchoolLayout>;
}