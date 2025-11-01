'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { financeService } from '@/lib/financeService';

export default function FinanceDashboardPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    checkSetup();
  }, []);

  const checkSetup = async () => {
    try {
      const isSetup = await financeService.checkFinanceSetup();
      if (!isSetup) {
        // Redirect to setup
        router.push('/school/finance/setup');
      } else {
        setChecking(false);
      }
    } catch (error) {
      router.push('/school/finance/setup');
    }
  };

  if (checking) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-12 h-12 animate-spin text-school-primary-blue" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Finance Dashboard</h1>
      <p className="text-gray-600">Finance dashboard content coming soon...</p>
    </div>
  );
}