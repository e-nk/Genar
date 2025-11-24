'use client';

import ComingSoon from '@/components/ComingSoon';

export default function SchoolNotFound() {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50 flex">
      <ComingSoon
        title="Coming Soon"
        description="This page is under construction. We're working hard to bring you something amazing!"
      />
    </div>
  );
}
